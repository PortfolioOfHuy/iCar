# Hướng Dẫn Triển Khai iCAUR Studio 3D (Frontend + Backend Node.js + PostgreSQL) Lên VPS

Kiến trúc Full-Stack mới chạy gọn trong **1 tiến trình Node.js duy nhất** (`dist-server/index.js`) phục vụ đồng thời:
- Giao diện 3D Showroom React + Vite (`dist/`)
- Backend API (`/api/visits`, `/api/upload`, `/api/leads`, `/api/admin/*`)
- Cơ sở dữ liệu **PostgreSQL** lưu tài khoản Admin (mã hóa `scrypt`, không hardcode ở frontend), lượt truy cập, danh sách khách hàng và lịch sử xuất ảnh
- Kho ảnh PNG nền trong suốt lưu ngay trên ổ đĩa VPS (`/uploads/exports/YYYY-MM/*.png`) để khách quét mã QR tải về đúng theo domain hiện tại.

---

## Cách 1: Triển khai trực tiếp trên VPS Ubuntu/Debian (PostgreSQL + PM2 + Nginx)

### Bước 1: Tạo Database PostgreSQL trên VPS
```bash
sudo -u postgres psql
```
Trong dấu nhắc `postgres=#`, chạy:
```sql
CREATE USER icaur WITH PASSWORD 'MatKhauPostgreSQLManh2026!';
CREATE DATABASE icaur_studio OWNER icaur;
\q
```

### Bước 2: Clone code & cấu hình file `.env`
```bash
mkdir -p /var/www/icaur-studio
cd /var/www/icaur-studio
git clone https://github.com/PortfolioOfHuy/iCar.git .
cp .env.example .env
nano .env
```

Điền đầy đủ các thông số thật trong `.env`:
```env
NODE_ENV=production
PORT=3001
TRUST_PROXY=true
APP_TIMEZONE=Asia/Ho_Chi_Minh

DATABASE_URL=postgresql://icaur:MatKhauPostgreSQLManh2026!@127.0.0.1:5432/icaur_studio
PG_POOL_MAX=30

ADMIN_USERNAME=admin
ADMIN_PASSWORD=MatKhauAdminBaoMat2026!
SESSION_SECRET=thay_bang_chuoi_64_ky_tu_tu_lenh_openssl_rand_-hex_32
ADMIN_SESSION_HOURS=12
COOKIE_SECURE=false

UPLOAD_DIR=./uploads
PUBLIC_BASE_URL=
```
*(Tạo chuỗi `SESSION_SECRET` bảo mật bằng lệnh: `openssl rand -hex 32`)*

### Bước 3: Cài thư viện, khởi tạo bảng PostgreSQL & Build
```bash
npm ci
npm run db:init
npm run build
```
> Lệnh `npm run db:init` (và server khi khởi động) sẽ tự động chạy `server/db/schema.sql` tạo đủ 4 bảng (`admin_users`, `site_visits`, `customer_leads`, `custom_exports`) và băm mật khẩu `ADMIN_PASSWORD` lưu vào `admin_users`.

### Bước 4: Khởi chạy bằng PM2
```bash
npm install -g pm2
pm2 start deploy/ecosystem.config.cjs
pm2 save
pm2 startup
```

Kiểm tra trạng thái kết nối PostgreSQL:
```bash
curl http://127.0.0.1:3001/api/health
```
Kết quả chuẩn: `{"ok":true,"service":"icaur-studio-3d-api","database":"connected",...}`

### Bước 5: Cấu hình Nginx & HTTPS (SSL miễn phí Let's Encrypt)
```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/icaur-studio
sudo nano /etc/nginx/sites-available/icaur-studio   # Đổi server_name thành domain của bạn
sudo ln -s /etc/nginx/sites-available/icaur-studio /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# Cài SSL tự động
sudo certbot --nginx -d studio.ten-mien-cua-ban.vn
```
Sau khi có HTTPS, mở lại `.env` đặt `COOKIE_SECURE=true` rồi chạy `pm2 restart icaur-studio-3d`.

---

## Cách 2: Triển khai 1 lệnh bằng Docker Compose (Tự kèm PostgreSQL 16)

```bash
cp .env.example .env
# Bổ sung thêm 3 dòng sau vào .env:
# POSTGRES_DB=icaur_studio
# POSTGRES_USER=icaur
# POSTGRES_PASSWORD=MatKhauPostgreSQLManh2026!
docker compose up -d --build
```
Mở `http://<IP_VPS>:3001/` và `http://<IP_VPS>:3001/admin` để kiểm tra.

---

## Chạy thử trên máy Local (Windows / macOS)

1. Tạo file `.env` từ `.env.example` và điền `DATABASE_URL` PostgreSQL cục bộ + `ADMIN_USERNAME` + `ADMIN_PASSWORD` + `SESSION_SECRET`.
2. Chạy tạo bảng & seed tài khoản Admin:
   ```bash
   npm run db:init
   ```
3. Chạy chế độ phát triển (Frontend + Backend cùng lúc):
   ```bash
   npm run dev:all
   ```
   Hoặc chạy bản Production giống hệt VPS trên 1 cổng duy nhất (`http://localhost:3001`):
   ```bash
   npm run build
   npm start
   ```
