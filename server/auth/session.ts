import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { serverConfig } from '../config.js';
import { query } from '../db/pool.js';
import { passwordFingerprint } from './password.js';

export const ADMIN_COOKIE_NAME = 'icaur_admin_session';

export interface AdminSessionUser {
  id: string;
  username: string;
  role: string;
}

interface SessionPayload {
  uid: string;
  usr: string;
  role: string;
  fp: string;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  adminUser?: AdminSessionUser;
}

function sign(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', serverConfig.sessionSecret)
    .update(encodedPayload)
    .digest('base64url');
}

export function createSessionToken(user: AdminSessionUser, passwordHash: string): string {
  const payload: SessionPayload = {
    uid: user.id,
    usr: user.username,
    role: user.role,
    fp: passwordFingerprint(passwordHash),
    exp: Date.now() + serverConfig.sessionTtlMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = sign(encoded);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;

  const encoded = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  if (!encoded || !providedSig) return null;

  const expectedSig = sign(encoded);
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.uid || !parsed.usr || !parsed.fp || !parsed.exp) return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function isRequestHttps(req: Request): boolean {
  if (serverConfig.cookieSecureOverride) return true;
  if (req.secure) return true;
  const xfProto = req.headers['x-forwarded-proto'];
  if (typeof xfProto === 'string' && xfProto.split(',')[0].trim().toLowerCase() === 'https') {
    return true;
  }
  return false;
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  res.cookie(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isRequestHttps(req),
    maxAge: serverConfig.sessionTtlMs,
    path: '/',
  });
}

export function clearSessionCookie(req: Request, res: Response): void {
  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isRequestHttps(req),
    path: '/',
  });
}

// Short 10s cache for admin user verification so frequent dashboard polling stays fast
const adminCache = new Map<string, { user: AdminSessionUser; fp: string; expiresAt: number }>();

export function invalidateAdminCache(userId?: string): void {
  if (userId) adminCache.delete(userId);
  else adminCache.clear();
}

export async function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = req.cookies?.[ADMIN_COOKIE_NAME] as string | undefined;
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn hoặc chưa đăng nhập.' });
    return;
  }

  const cached = adminCache.get(payload.uid);
  if (cached && cached.expiresAt > Date.now()) {
    if (cached.fp !== payload.fp) {
      clearSessionCookie(req, res);
      res.status(401).json({ error: 'Mật khẩu quản trị đã thay đổi. Vui lòng đăng nhập lại.' });
      return;
    }
    req.adminUser = cached.user;
    next();
    return;
  }

  try {
    const dbRes = await query<{ id: string; username: string; role: string; password_hash: string }>(
      'SELECT id, username, role, password_hash FROM admin_users WHERE id = $1 LIMIT 1',
      [payload.uid]
    );
    const row = dbRes.rows[0];
    if (!row || passwordFingerprint(row.password_hash) !== payload.fp) {
      clearSessionCookie(req, res);
      res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.' });
      return;
    }

    const user: AdminSessionUser = { id: row.id, username: row.username, role: row.role };
    adminCache.set(row.id, {
      user,
      fp: passwordFingerprint(row.password_hash),
      expiresAt: Date.now() + 10_000,
    });
    req.adminUser = user;
    next();
  } catch (err) {
    const status = (err as { statusCode?: number })?.statusCode || 500;
    const message = err instanceof Error ? err.message : 'Lỗi xác thực máy chủ.';
    res.status(status).json({ error: message });
  }
}
