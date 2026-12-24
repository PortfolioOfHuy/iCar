# Hướng Dẫn Triển Khai Nhanh Cho Sự Kiện Tối Nay (Chịu Tải 200+ Người Truy Cập Đồng Thời)

## 1. Kiểm tra mô hình 3D (.glb)
Thư mục `d:\iCar\public\models\` đã sẵn sàng với 2 tệp:
- `iCAUR_V23_Ready_v17.glb`
- `iCAUR_V27_Ready_v17.glb`

Nếu sau này thay tệp `.glb` mới, chỉ cần chép đè vào `public/models/` và đổi `"version"` trong `public/models/manifest.json` (VD: `"20261224-r2"`).

---

## 2. Cấu hình tài khoản Admin & Cloud Host Lưu Ảnh QR (2 phút)

Tạo tệp `.env.local` (khi chạy máy cục bộ) hoặc nhập biến môi trường trực tiếp trên **Vercel / Cloudflare Pages** dựa trên `.env.example`:

```env
# Tài khoản đăng nhập trang quản trị /admin
VITE_ADMIN_USERNAME=admin
VITE_ADMIN_PASSWORD=MatKhauManhCuaBan2026

# Supabase (Miễn phí, chịu tải cao — lưu ảnh PNG trên Host + đếm lượt truy cập + lưu danh sách khách hàng)
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
VITE_SUPABASE_BUCKET=car-exports
```

### Khởi tạo Supabase trong 30 giây
1. Đăng nhập [supabase.com](https://supabase.com) → **New Project**.
2. Vào **SQL Editor** → copy toàn bộ nội dung tệp `supabase/schema.sql` → bấm **Run** (tự động tạo bảng `site_visits`, `customer_leads`, `custom_exports`, bật RLS và tạo Storage Bucket công khai `car-exports`).
3. Vào **Project Settings → API** → copy **Project URL** và **anon public key** dán vào biến môi trường ở trên.

*(Tùy chọn: nếu muốn up ảnh PNG qua **Cloudinary** hoặc **ImgBB**, chỉ cần điền thêm `VITE_CLOUDINARY_CLOUD_NAME` + `VITE_CLOUDINARY_UPLOAD_PRESET` hoặc `VITE_IMGBB_API_KEY`.)*

---

## 3. Deploy Static Edge CDN (Khuyên dùng cho 200+ người cùng lúc)

Chạy lệnh kiểm tra build:
```bash
npm run build
```

Deploy thư mục dự án lên **Vercel** hoặc **Cloudflare Pages** (đã có sẵn `vercel.json`, `public/_headers` và `public/_redirects`):
- **Cache CDN ≥ 99%**: Tệp `.glb`, Draco WASM, font và JS/CSS được gắn `Cache-Control: public, max-age=31536000, immutable` kết hợp Browser Cache Storage → 200 hay 2.000 người mở cùng lúc không gây nghẽn băng thông.
- **Đường dẫn sử dụng**:
  - Khách hàng: `https://<domain-cua-ban>/`
  - Trang tải ảnh QR trên điện thoại: tự động mở `https://<domain-cua-ban>/download?img=...` (không tải 3D, cực nhanh trên 4G)
  - Quản trị viên theo dõi lượt truy cập & xuất Excel khách hàng: `https://<domain-cua-ban>/admin`
