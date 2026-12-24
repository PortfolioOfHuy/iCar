import crypto from 'node:crypto';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { Router, type Request } from 'express';
import multer from 'multer';
import { serverConfig } from '../config.js';
import { query, withTransaction } from '../db/pool.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { invalidateAdminStatsCache } from './admin.js';

export const publicRouter = Router();

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const VN_PHONE_REGEX = /^(\+84|84|0)[0-9]{8,10}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// Separate per-endpoint rate limiters with generous venue Wi-Fi NAT headroom (200–500+ guests on 1 shared IP)
const visitLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 2000,
  message: 'Lưu lượng truy cập đang rất cao, vui lòng thử lại sau giây lát.',
});
const uploadLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 600,
  message: 'Hệ thống đang xử lý nhiều ảnh cùng lúc, vui lòng thử lại sau vài giây.',
});
const leadLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 1500,
  message: 'Hệ thống đang tiếp nhận nhiều đăng ký cùng lúc, vui lòng thử lại sau vài giây.',
});

const ensuredDirs = new Set<string>();

function hashClientIp(ip: string | undefined): string {
  const raw = (ip || 'unknown').trim();
  return crypto
    .createHash('sha256')
    .update(`${raw}:${serverConfig.sessionSecret.slice(0, 16)}`)
    .digest('hex')
    .slice(0, 16);
}

function resolveCurrentOrigin(req: Request): string {
  if (serverConfig.publicBaseUrl) return serverConfig.publicBaseUrl;
  const xfProto = req.headers['x-forwarded-proto'];
  const proto =
    typeof xfProto === 'string' && xfProto.trim()
      ? xfProto.split(',')[0].trim()
      : req.protocol || 'http';
  const xfHost = req.headers['x-forwarded-host'];
  const host =
    typeof xfHost === 'string' && xfHost.trim()
      ? xfHost.split(',')[0].trim()
      : req.get('host') || `localhost:${serverConfig.port}`;
  return `${proto}://${host}`;
}

function getYearMonthFolder(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

async function isValidPngFile(filePath: string): Promise<boolean> {
  let handle: fsp.FileHandle | null = null;
  try {
    handle = await fsp.open(filePath, 'r');
    const buf = Buffer.alloc(8);
    const { bytesRead } = await handle.read(buf, 0, 8, 0);
    return bytesRead === 8 && buf.equals(PNG_MAGIC);
  } catch {
    return false;
  } finally {
    await handle?.close();
  }
}

const uploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = path.join(serverConfig.uploadDir, 'exports', getYearMonthFolder());
    if (ensuredDirs.has(dir)) {
      cb(null, dir);
      return;
    }
    fsp
      .mkdir(dir, { recursive: true })
      .then(() => {
        ensuredDirs.add(dir);
        cb(null, dir);
      })
      .catch((err) => cb(err as Error, dir));
  },
  filename: (req, file, cb) => {
    const rawModel =
      typeof req.body?.model === 'string'
        ? req.body.model.toUpperCase()
        : typeof req.query?.model === 'string'
          ? req.query.model.toUpperCase()
          : (file.originalname || '').toUpperCase().includes('V27')
            ? 'V27'
            : 'V23';
    const modelCode = rawModel === 'V27' ? 'V27' : 'V23';
    const stamp = Date.now().toString(36);
    const rand = crypto.randomBytes(4).toString('hex');
    cb(null, `iCAUR-${modelCode}-3D-Custom-${stamp}-${rand}.png`);
  },
});

const uploadMiddleware = multer({
  storage: uploadStorage,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB max per transparent Full HD PNG
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const mimeOk = file.mimetype === 'image/png' || file.mimetype === 'application/octet-stream';
    const extOk = !file.originalname || file.originalname.toLowerCase().endsWith('.png');
    if (mimeOk || extOk) {
      cb(null, true);
    } else {
      cb(new Error('Chỉ chấp nhận tệp ảnh định dạng PNG.'));
    }
  },
});

// ============================================================================
// 1. POST /api/visits — Ghi nhận lượt truy cập vào PostgreSQL
// ============================================================================
publicRouter.post('/visits', visitLimiter, async (req, res) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const sessionId = String(body.sessionId || '').trim().slice(0, 80);
    const visitorId = String(body.visitorId || '').trim().slice(0, 80);
    const pagePath = String(body.pagePath || '/').trim().slice(0, 200) || '/';
    const rawDevice = String(body.deviceType || 'desktop').toLowerCase();
    const deviceType = rawDevice === 'mobile' || rawDevice === 'tablet' ? rawDevice : 'desktop';
    const userAgent = String(req.headers['user-agent'] || '').slice(0, 240);

    if (!sessionId || !visitorId) {
      res.status(400).json({ error: 'Thiếu sessionId hoặc visitorId.' });
      return;
    }

    const result = await query<{ id: string }>(
      `INSERT INTO site_visits (session_id, visitor_id, page_path, device_type, user_agent, ip_hash)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [sessionId, visitorId, pagePath, deviceType, userAgent, hashClientIp(req.ip)]
    );

    res.status(201).json({ ok: true, id: result.rows[0]?.id });
  } catch (err) {
    const status = (err as { statusCode?: number })?.statusCode || 500;
    const message = err instanceof Error ? err.message : 'Không thể ghi nhận lượt truy cập.';
    res.status(status).json({ error: message });
  }
});

// ============================================================================
// 2. POST /api/upload — Upload ảnh PNG nền trong suốt lên VPS để tạo QR tải về
// ============================================================================
publicRouter.post('/upload', uploadLimiter, (req, res) => {
  uploadMiddleware.single('file')(req, res, async (multerErr) => {
    if (multerErr) {
      const msg =
        multerErr instanceof multer.MulterError && multerErr.code === 'LIMIT_FILE_SIZE'
          ? 'Tệp ảnh vượt quá giới hạn 15MB.'
          : multerErr instanceof Error
            ? multerErr.message
            : 'Lỗi tải ảnh lên máy chủ.';
      res.status(400).json({ error: msg });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Không tìm thấy tệp ảnh PNG gửi lên.' });
      return;
    }

    const validPng = await isValidPngFile(file.path);
    if (!validPng) {
      await fsp.unlink(file.path).catch(() => {});
      res.status(400).json({ error: 'Tệp tải lên không phải ảnh PNG hợp lệ.' });
      return;
    }

    const relFromUploads = path
      .relative(serverConfig.uploadDir, file.path)
      .split(path.sep)
      .join('/');
    const relativeUrl = `/uploads/${relFromUploads}`;
    const absoluteUrl = `${resolveCurrentOrigin(req)}${relativeUrl}`;

    res.status(201).json({
      ok: true,
      url: absoluteUrl,
      relativeUrl,
      fileName: file.filename,
      sizeBytes: file.size,
    });
  });
});

// ============================================================================
// 3. POST /api/leads — Lưu thông tin khách hàng & lịch sử xuất ảnh vào PostgreSQL
// ============================================================================
publicRouter.post('/leads', leadLimiter, async (req, res) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawLeadId = typeof body.leadId === 'string' ? body.leadId.trim() : '';
    const sessionId = String(body.sessionId || 'unknown').trim().slice(0, 80);
    const fullName = String(body.fullName || '').trim().slice(0, 120);
    const phone = String(body.phone || '').trim().slice(0, 30);
    const phoneClean = phone.replace(/[\s.-]/g, '');
    const email = String(body.email || '').trim().slice(0, 180);
    const selectedModel = body.selectedModel === 'V27' ? 'V27' : 'V23';
    const rawFinish = String(body.finish || 'metallic');
    const finish = rawFinish === 'satin' || rawFinish === 'matte' ? rawFinish : 'metallic';
    const signatureText = String(body.signatureText || 'Không có').trim().slice(0, 280);
    const imageUrl = String(body.imageUrl || '').trim().slice(0, 1000);
    const fileName = String(body.fileName || `iCAUR-${selectedModel}-3D-Custom.png`).trim().slice(0, 180);
    const fileSizeBytes = Math.max(0, Math.min(50_000_000, Number(body.fileSizeBytes || 0) || 0));
    const paintConfig =
      body.paintConfig && typeof body.paintConfig === 'object' ? body.paintConfig : {};

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Họ và tên không hợp lệ (tối thiểu 2 ký tự).' });
      return;
    }
    if (!VN_PHONE_REGEX.test(phoneClean)) {
      res.status(400).json({ error: 'Số điện thoại không đúng định dạng Việt Nam.' });
      return;
    }
    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ error: 'Địa chỉ email không hợp lệ.' });
      return;
    }

    const savedLeadId = await withTransaction(async (client) => {
      let leadId: string | null = null;

      if (rawLeadId && UUID_REGEX.test(rawLeadId)) {
        const upd = await client.query<{ id: string }>(
          `UPDATE customer_leads
           SET full_name = $1,
               phone = $2,
               email = $3,
               selected_model = $4,
               paint_config = $5::jsonb,
               finish = $6,
               signature_text = $7,
               latest_image_url = CASE WHEN $8 <> '' THEN $8 ELSE latest_image_url END,
               download_count = download_count + 1,
               updated_at = NOW()
           WHERE id = $9
           RETURNING id`,
          [
            fullName,
            phone,
            email,
            selectedModel,
            JSON.stringify(paintConfig),
            finish,
            signatureText,
            imageUrl,
            rawLeadId,
          ]
        );
        leadId = upd.rows[0]?.id || null;
      }

      if (!leadId) {
        const ins = await client.query<{ id: string }>(
          `INSERT INTO customer_leads (
             session_id, full_name, phone, email, selected_model,
             paint_config, finish, signature_text, latest_image_url, download_count
           )
           VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, 1)
           RETURNING id`,
          [
            sessionId,
            fullName,
            phone,
            email,
            selectedModel,
            JSON.stringify(paintConfig),
            finish,
            signatureText,
            imageUrl,
          ]
        );
        leadId = ins.rows[0].id;
      }

      if (imageUrl) {
        await client.query(
          `INSERT INTO custom_exports (
             lead_id, session_id, model_code, paint_config, finish,
             signature_summary, image_url, file_name, file_size_bytes
           )
           VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8, $9)`,
          [
            leadId,
            sessionId,
            selectedModel,
            JSON.stringify(paintConfig),
            finish,
            signatureText,
            imageUrl,
            fileName,
            fileSizeBytes,
          ]
        );
      }

      return leadId;
    });

    invalidateAdminStatsCache();
    res.status(201).json({ ok: true, id: savedLeadId });
  } catch (err) {
    const status = (err as { statusCode?: number })?.statusCode || 500;
    const message = err instanceof Error ? err.message : 'Không thể lưu thông tin khách hàng.';
    res.status(status).json({ error: message });
  }
});
