import fs from 'node:fs';
import path from 'node:path';
import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from 'pg';
import { serverConfig } from '../config.js';
import { hashPassword, verifyPassword } from '../auth/password.js';

export class DatabaseUnavailableError extends Error {
  readonly statusCode = 503;
  constructor(message = 'Chưa kết nối được cơ sở dữ liệu PostgreSQL. Vui lòng kiểm tra DATABASE_URL trong .env.') {
    super(message);
    this.name = 'DatabaseUnavailableError';
  }
}

let pool: Pool | null = null;
let dbConnected = false;
let lastDbError: string | null = null;

function createPoolIfConfigured(): Pool | null {
  if (!serverConfig.databaseUrl) {
    lastDbError = 'Thiếu biến môi trường DATABASE_URL trong file .env';
    return null;
  }

  const nextPool = new Pool({
    connectionString: serverConfig.databaseUrl,
    max: serverConfig.dbPoolMax,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10_000,
    statement_timeout: 8_000,
    query_timeout: 8_000,
    ssl: serverConfig.dbSsl ? { rejectUnauthorized: false } : undefined,
  });

  nextPool.on('error', (err) => {
    dbConnected = false;
    lastDbError = err.message;
    console.error('[PostgreSQL] Unexpected idle client error:', err.message);
  });

  return nextPool;
}

export function getPool(): Pool {
  if (!pool) {
    pool = createPoolIfConfigured();
  }
  if (!pool) {
    throw new DatabaseUnavailableError();
  }
  return pool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  const p = getPool();
  try {
    const res = await p.query<T>(text, params);
    dbConnected = true;
    lastDbError = null;
    return res;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // Connection-level failure vs SQL constraint error
    if (msg.includes('ECONNREFUSED') || msg.includes('ENOTFOUND') || msg.includes('password authentication')) {
      dbConnected = false;
      lastDbError = msg;
      throw new DatabaseUnavailableError(`Không thể kết nối PostgreSQL: ${msg}`);
    }
    throw err;
  }
}

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const p = getPool();
  const client = await p.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    dbConnected = true;
    lastDbError = null;
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // ignore rollback errors
    }
    throw err;
  } finally {
    client.release();
  }
}

function resolveSchemaSqlPath(): string {
  const candidates = [
    path.resolve(process.cwd(), 'server', 'db', 'schema.sql'),
    path.resolve(process.cwd(), 'dist-server', 'db', 'schema.sql'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Không tìm thấy tệp server/db/schema.sql');
}

export async function initDatabase(): Promise<{
  connected: boolean;
  adminReady: boolean;
  adminUsername?: string;
  error?: string;
}> {
  if (!serverConfig.databaseUrl) {
    dbConnected = false;
    lastDbError = 'Chưa cấu hình DATABASE_URL trong tệp .env';
    console.warn('[PostgreSQL] Chưa cấu hình DATABASE_URL — API lưu trữ & đăng nhập Admin tạm chưa sẵn sàng.');
    return { connected: false, adminReady: false, error: lastDbError };
  }

  try {
    const p = getPool();
    await p.query('SELECT 1');
    dbConnected = true;
    lastDbError = null;

    const schemaSql = fs.readFileSync(resolveSchemaSqlPath(), 'utf8');
    await p.query(schemaSql);
    console.log('[PostgreSQL] Kết nối thành công & đã đồng bộ cấu trúc bảng.');

    // Sync Admin credentials strictly from server .env (NO hardcoded fallback!)
    if (serverConfig.adminUsername && serverConfig.adminPassword) {
      const existing = await p.query<{ id: string; password_hash: string }>(
        'SELECT id, password_hash FROM admin_users WHERE username = $1 LIMIT 1',
        [serverConfig.adminUsername]
      );

      if (existing.rows.length === 0) {
        const hashed = await hashPassword(serverConfig.adminPassword);
        await p.query(
          'INSERT INTO admin_users (username, password_hash, role) VALUES ($1, $2, $3)',
          [serverConfig.adminUsername, hashed, 'admin']
        );
        console.log(`[Admin] Đã khởi tạo tài khoản quản trị "${serverConfig.adminUsername}" trong PostgreSQL.`);
      } else {
        const matches = await verifyPassword(serverConfig.adminPassword, existing.rows[0].password_hash);
        if (!matches) {
          const hashed = await hashPassword(serverConfig.adminPassword);
          await p.query(
            'UPDATE admin_users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
            [hashed, existing.rows[0].id]
          );
          console.log(`[Admin] Đã cập nhật mật khẩu tài khoản "${serverConfig.adminUsername}" theo .env.`);
        } else {
          console.log(`[Admin] Tài khoản quản trị "${serverConfig.adminUsername}" đã sẵn sàng.`);
        }
      }
      return { connected: true, adminReady: true, adminUsername: serverConfig.adminUsername };
    }

    const countRes = await p.query<{ cnt: string }>('SELECT COUNT(*)::text AS cnt FROM admin_users');
    const adminCount = Number(countRes.rows[0]?.cnt || 0);
    if (adminCount === 0) {
      console.warn(
        '[Admin] Chưa có tài khoản quản trị nào trong PostgreSQL. Hãy thiết lập ADMIN_USERNAME & ADMIN_PASSWORD trong .env rồi khởi động lại.'
      );
      return { connected: true, adminReady: false };
    }

    return { connected: true, adminReady: true };
  } catch (err) {
    dbConnected = false;
    lastDbError = err instanceof Error ? err.message : String(err);
    console.error('[PostgreSQL] Lỗi khởi tạo cơ sở dữ liệu:', lastDbError);
    return { connected: false, adminReady: false, error: lastDbError };
  }
}

export async function checkDbHealth(): Promise<{ connected: boolean; error: string | null }> {
  if (!serverConfig.databaseUrl) {
    return { connected: false, error: 'Thiếu DATABASE_URL trong .env' };
  }
  try {
    const p = getPool();
    await p.query('SELECT 1');
    dbConnected = true;
    lastDbError = null;
    return { connected: true, error: null };
  } catch (err) {
    dbConnected = false;
    lastDbError = err instanceof Error ? err.message : String(err);
    return { connected: false, error: lastDbError };
  }
}

export function getDbStatusSnapshot(): { connected: boolean; lastError: string | null } {
  return { connected: dbConnected, lastError: lastDbError };
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
    dbConnected = false;
  }
}
