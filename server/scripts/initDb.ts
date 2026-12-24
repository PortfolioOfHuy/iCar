import { closePool, initDatabase } from '../db/pool.js';

async function main() {
  console.log('[db:init] Đang khởi tạo bảng PostgreSQL và đồng bộ tài khoản Admin từ .env...');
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
    `[db:init] HOÀN TẤT! PostgreSQL & tài khoản Admin (${res.adminUsername || 'existing'}) đã sẵn sàng.`
  );
}

main().catch(async (err) => {
  console.error('[db:init] Lỗi:', err);
  await closePool();
  process.exit(1);
});
