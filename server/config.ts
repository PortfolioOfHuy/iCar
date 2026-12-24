import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

// Load .env first, then optional .env.local (without overwriting real VPS system env vars)
const rootDir = process.cwd();
const envPath = path.join(rootDir, '.env');
const envLocalPath = path.join(rootDir, '.env.local');
if (fs.existsSync(envPath)) dotenv.config({ path: envPath });
if (fs.existsSync(envLocalPath)) dotenv.config({ path: envLocalPath, override: false });

const rawSecret = (process.env.SESSION_SECRET || process.env.JWT_SECRET || '').trim();
const ephemeralSecret = rawSecret || crypto.randomBytes(32).toString('hex');

export const serverConfig = {
  port: Math.max(1, Number(process.env.PORT || 3001)),
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: (process.env.DATABASE_URL || '').trim(),
  dbSsl: process.env.PGSSL === 'true' || process.env.DATABASE_SSL === 'true',
  dbPoolMax: Math.max(5, Math.min(100, Number(process.env.PG_POOL_MAX || 30))),
  adminUsername: (process.env.ADMIN_USERNAME || '').trim(),
  adminPassword: process.env.ADMIN_PASSWORD || '',
  sessionSecret: ephemeralSecret,
  hasConfiguredSecret: Boolean(rawSecret),
  sessionTtlMs: Math.max(1, Number(process.env.ADMIN_SESSION_HOURS || 12)) * 60 * 60 * 1000,
  uploadDir: path.resolve(rootDir, process.env.UPLOAD_DIR || 'uploads'),
  distDir: path.resolve(rootDir, 'dist'),
  publicBaseUrl: (process.env.PUBLIC_BASE_URL || '').trim().replace(/\/$/, ''),
  trustProxy: process.env.TRUST_PROXY !== 'false',
  cookieSecureOverride: process.env.COOKIE_SECURE === 'true',
  appTimezone: (process.env.APP_TIMEZONE || 'Asia/Ho_Chi_Minh').trim(),
} as const;
