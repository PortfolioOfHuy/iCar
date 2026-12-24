import { Client } from 'pg';
import { serverConfig } from '../config.js';
import { closePool, initDatabase } from '../db/pool.js';

async function ensureDatabaseExists(): Promise<void> {
  if (!serverConfig.databaseUrl) return;

  let parsed: URL;
  try {
    parsed = new URL(serverConfig.databaseUrl);
  } catch {
    throw new Error('DATABASE_URL trong .env không đúng định dạng URL (postgresql://user:pass@host:5432/dbname).');
  }

  const targetDb = decodeURIComponent(parsed.pathname.replace(/^\//, '')).trim();
  if (!targetDb) {
    throw new Error('Thiếu tên database trong DATABASE_URL (VD: .../icaur_studio).');
  }

  // First test direct connection to target DB
  const probe = new Client({
    connectionString: serverConfig.databaseUrl,
    ssl: serverConfig.dbSsl ? { rejectUnauthorized: false } : undefined,
    connectionTimeoutMillis: 5000,
  });

  try {
    await probe.connect();
    await probe.end();
    console.log(`[db:init] Database "${targetDb}" đã tồn tại.`);
    return;
  } catch (err) {
    await probe.end().catch(() => {});
    const pgCode = (err as { code?: string })?.code;
    if (pgCode !== '3D000') {
      // Not "database does not exist" — let main init report connection/auth error cleanly
      throw err;
    }
  }

  if (!/^[a-zA-Z0-9_-]+$/.test(targetDb)) {
    throw new Error(`Tên database "${targetDb}" chứa ký tự không hợp lệ.`);
  }

  // Connect to default "postgres" maintenance database to create targetDb
  const adminUrl = new URL(serverConfig.databaseUrl);
  adminUrl.pathname = '/postgres';

  const adminClient = new Client({
    connectionString: adminUrl.toString(),
    ssl: serverConfig.dbSsl ? { rejectUnauthorized: false } : undefined,
    connectionTimeoutMillis: 5000,
  });

  try {
    await adminClient.connect();
    const quotedIdent = `"${targetDb.replace(/"/g, '""')}"`;
    await adminClient.query(`CREATE DATABASE ${quotedIdent}`);
    console.log(`[db:init] Đã tạo mới database "${targetDb}" trong PostgreSQL.`);
  } finally {
    await adminClient.end().catch(() => {});
  }
}

async function main() {
  console.log('[db:init] Đang kiểm tra & khởi tạo database PostgreSQL từ .env...');

  if (!serverConfig.databaseUrl) {
    console.error('[db:init] THẤT BẠI: Chưa cấu hình DATABASE_URL trong tệp .env.');
    process.exit(1);
  }

  await ensureDatabaseExists();
  const res = await initDatabase();
  await closePool();

  if (!res.connected) {
    console.error(`[db:init] THẤT BẠI: ${res.error || 'Không thể kết nối PostgreSQL.'}`);
    process.exit(1);
  }

  if (!res.adminReady) {
    console.warn(
      '[db:init] Đã tạo bảng PostgreSQL nhưng chưa có tài khoản Admin. Hãy thiết lập ADMIN_USERNAME & ADMIN_PASSWORD trong .env rồi chạy lại.'
    );
    process.exit(0);
  }

  console.log(
    `[db:init] HOÀN TẤT! PostgreSQL & tài khoản Admin ("${res.adminUsername || 'existing'}") đã sẵn sàng.`
  );
}

main().catch(async (err) => {
  const msg = err instanceof Error ? err.message : String(err);
  console.error('[db:init] Lỗi:', msg);
  await closePool();
  process.exit(1);
});
