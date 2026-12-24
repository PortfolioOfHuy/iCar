# Functional & Non-Functional Specification — iCAUR Showroom Studio 3D (v3.0)

> **Spec ID**: `001-icaur-studio-3d`  
> **Status**: **Implemented & Verified** (v3.0 — White Showroom Configurator + Lucide Icons + Neutral PBR + Zero-Jank 3D)  
> **Models Folder**: `d:\iCar\public\models\` (`iCAUR_V23_Ready_v17.glb`, `iCAUR_V27_Ready_v17.glb`)

---

## 1. Luồng Nghiệp Vụ Chuẩn

```mermaid
flowchart TD
    V["Khách truy cập Website (/)"] --> T["Ghi nhận lượt truy cập bất đồng bộ (site_visits)"]
    V --> S["Vào thẳng Showroom 3D nền trắng tràn viền (Tự nạp .glb từ /public/models/)"]
    S --> C["Chọn V23/V27 -> Phối màu 3 vùng & PBR -> Vẽ tự do (có Hoàn tác) / Nhập chữ lên Nắp Capo"]
    C --> E["Bấm Xuất Ảnh PNG & Quét Mã QR"]
    E --> G{"Khách đã điền thông tin trong phiên?"}
    G -->|"Chưa"| F["Form 3 trường bắt buộc: Họ và tên, Số điện thoại, Email"]
    F --> U["Lưu Lead (customer_leads) + Upload PNG nền trong suốt lên Host"]
    G -->|"Rồi"| U
    U --> Q["Hiện Modal: Preview PNG + Tải trực tiếp + Mã QR 208x208 trỏ ảnh trên Host"]
    Q --> D["Quét QR mở trang /download siêu nhẹ (0MB 3D) -> Tải ảnh từ Host"]

    A["Admin mở /admin"] --> L["Đăng nhập bằng VITE_ADMIN_USERNAME & VITE_ADMIN_PASSWORD (.env)"]
    L --> DB["Dashboard: Lượt truy cập, Khách duy nhất, Leads, Ảnh xuất, Tỷ lệ V23/V27, Trạng thái .glb"]
    DB --> TB["Bảng khách hàng (Họ tên, SĐT, Email, Xe, 3 màu sơn, Ảnh Host) + Tìm/Lọc + Xuất Excel/CSV"]
```

---

## 2. Đặc Tả Các Phân Hệ (F01 – F09)

### F01. Chọn Dòng Xe, Giao Diện Showroom Tràn Viền & So Sánh Thông Số
- **Header `56px` cố định**: Logo Wordmark `iCAUR` + tab gạch chân chuyển nhanh `iCAUR V23 BEV` / `iCAUR V27 REEV` + link `Thông số` (icon Lucide `SlidersHorizontal`) + nút `Xuất ảnh & QR` (icon Lucide `QrCode`).
- **Sân khấu ưu tiên màn hình đầu tiên**: Vào trang thấy ngay xe 3D trên nền trắng sáng tràn khung (`calc(100vh - 56px)` trên desktop) gắn liền bảng tùy biến bên phải.
- **Phần giới thiệu 2 mẫu xe (`#chon-xe`) & Bảng so sánh 5 nhóm thông số (`#s-spec`)** giữ chính xác số liệu iCAUR V23 Supreme iAWD (BEV) & iCAUR V27 Heritage iAWD (REEV).

### F02. Sân Khấu 3D Nền Trắng Sáng & Điều Khiển Chống Khựng
- **Nền trưng bày trắng showroom (`showroom-stage-bg`)**: Dải trắng sáng mịn `#f6f6f7 → #ffffff → #e8eaee` có bóng đổ tiếp xúc mềm tách riêng ngoài canvas WebGL để ảnh xuất PNG vẫn **trong suốt 100%**.
- **Điều khiển góc nhìn & tiện ích (100% icon `lucide-react`)**:
  - 3 nút gọn trên-phải: `Xoay 360°` (`RefreshCw`), `Nền Alpha` (`Grid2x2`), `Đặt lại mặc định` (`RotateCcw`).
  - Thanh gạch chân 5 góc camera dưới sàn: `Góc 3/4 Trước`, `Chính Diện`, `Ngang Hông`, `Cận Nắp Capo` (`PenTool`), `Góc 3/4 Sau` — chuyển động camera làm mượt theo `deltaTime`.
  - Raycasting chạm trực tiếp lên thân xe (`≤ 5px`) chọn đúng vùng sơn (`Nắp Capo` / `Cửa Xe` / `Thân Xe`).
- **Tối ưu tải cao 200+ người dùng**: Nạp `.glb` theo `manifest.json` version tĩnh + `Cache Storage` + Draco Web Worker cục bộ `/draco/` + tự prefetch ngầm mẫu xe thứ 2 khi trình duyệt rảnh.

### F03. Tiền Xử Lý CAD, Ánh Sáng Showroom Đồng Đều & Chuẩn Màu Không Cháy
- Giữ trọn xử lý 3 cấu trúc CAD (A: Blender v18/v19, B: CAD gốc `V27.glb`, C: CAD gốc `V23.glb` với Union-Find) + `stripUnwantedBadgesInWrapperSpace` (tối ưu AABB bỏ qua sớm, hỗ trợ cả `Car_Base` tách nhiều primitive) + gắn tem logo `iCAUR` & biển số `"V23"`.
- **Chuẩn màu trung thực không cháy sáng**:
  - `THREE.NeutralToneMapping` (`toneMappingExposure = 0.94`, `outputColorSpace = THREE.SRGBColorSpace`).
  - Môi trường hộp sáng tán đều 360° (`#8d929b → #b6bbc4`) + `HemisphereLight(0.88)` + 4 `DirectionalLight` cân bằng 4 góc (`0.92 / 0.82 / 0.68 / 0.68`) → Nắp Capo, Cửa Xe và Thân Xe hiển thị **đồng màu 100%, không chói lóa, không tối cửa**.

### F04. Phối Màu Sơn 3 Vùng & 3 Chất Liệu Bề Mặt
- 3 vùng sơn độc lập (`Nắp Capo`, `Cửa Xe`, `Thân Xe`), 10 màu tiêu chuẩn hãng chính xác (`#E06A1B`, `#C8AB7E`, `#3D4A3B`, `#2E6F40`, `#60644F`, `#C81D25`, `#9C6B30`, `#E6E7E8`, `#B8BEC4`, `#1D1F22`) trình bày dạng ô mẫu màu showroom phẳng sắc nét (`paint-chip`) có dấu chọn `Check` (Lucide).
- Chọn màu tùy do (`Pipette`), nút `Sơn đồng bộ toàn xe` (`PaintBucket`), 3 chất liệu PBR (`Metallic`, `Satin`, `Matte` — icon `Layers`) đã hiệu chỉnh chuẩn cho `NeutralToneMapping`.

### F05. Vẽ Tự Do & Ký Tên Nghệ Thuật Trên Nắp Capo 3D
- **2 chế độ** với icon Lucide (`PenTool` Vẽ tự do / `Type` Nhập chữ):
  - **Vẽ tự do**: Bảng vẽ mượt `480×165` nét cong Bézier, tự đổi nền tối/sáng theo độ sáng màu mực, vẽ trực tiếp không gây lag React re-render, có nút **Hoàn tác 1 nét (`Undo2`)**, **Xóa tất cả (`Trash2`)**, và 3 cỡ bút nhanh (`Mảnh` / `Vừa` / `Đậm`) + thanh trượt `2–12px`.
  - **Nhập chữ**: Tối đa `26 ký tự` + 3 font nghệ thuật (`Great Vibes`, `Alex Brush`, `Allura`).
- **Căn chỉnh**: 5 màu mực nhanh + Color Picker, 4 thanh trượt `X`, `Y`, `Scale`, `Xoay`, nút `Cận Capo` (`Eye`), `Xoay 180°` (`FlipHorizontal2`), `Về giữa` (`RotateCcw`).
- **Decal 3D chống khựng**: Trích `faceN.y >= 0.45`, đẩy nổi `+1.5 mm`; render 2 độ phân giải (`1024px` 60 FPS khi đang vẽ/kéo → `2048px` sắc nét khi dừng & xuất ảnh).

### F06. Thu Thập 3 Thông Tin Khi Tải Ảnh + Upload Host + Mã QR
- Nhấn `Xuất Ảnh PNG & Quét Mã QR` → chụp PNG nền trong suốt (`maxWidth 1440px`) → hỏi 3 thông tin bắt buộc (**Họ và tên**, **Số điện thoại**, **Email**) kèm icon Lucide (`User`, `Phone`, `Mail`) và kiểm tra định dạng tiếng Việt.
- Lưu khách hàng vào Host (`customer_leads`), upload PNG lên Host (`Supabase Storage` / `Cloudinary` / `ImgBB` / `Custom API` + fallback Local Preview) và tạo **mã QR `208×208`** dẫn tới trang `/download` siêu nhẹ (không tải Three.js / `.glb` trên điện thoại khách).
- Có nút `Khách mới` (`UserPlus`) cho nhân viên showroom đổi khách trên iPad/Kiosk, cùng các nút `Tải Ảnh` (`Download`), `Copy Ảnh` (`Copy`, fallback tự tải), `Chia sẻ` (`Share2`).

### F07. Tiêu Chuẩn Biểu Tượng `lucide-react` & Typography Tiếng Việt
- **100% icon dự án dùng `lucide-react`** (kiểm toán không còn Font Awesome, emoji hay `<svg>` tự vẽ).
- **100% chữ giao diện dùng `Be Vietnam Pro`** (`400 / 500 / 600 / 700`, `font-synthesis: none`, thẳng nét chuẩn tiếng Việt).
- Toast thông báo góc dưới phải tự ẩn sau `3.4s` dùng icon Lucide (`Check`, `Info`, `TriangleAlert`, `AlertCircle`).

### F08. Ghi Nhận Lượt Truy Cập Không Chặn UI
- Tự động ghi nhận lượt truy cập (`site_visits`: `session_id`, `visitor_id`, `device_type`) bất đồng bộ chống trùng theo phiên.

### F09. Trang Quản Trị Admin (`/admin`)
- Đăng nhập bằng `VITE_ADMIN_USERNAME` và `VITE_ADMIN_PASSWORD` từ `.env`.
- Hiển thị KPI (Tổng lượt truy cập, Hôm nay, Khách duy nhất, Mobile/Desktop, Tổng khách hàng, Ảnh đã xuất, Tỷ lệ V23/V27), biểu đồ truy cập 24h, kiểm tra trạng thái tệp `.glb`, bảng thông tin khách hàng (tìm kiếm, lọc xe/ngày, phóng to ảnh, xóa, auto-refresh 15s) và **Xuất Excel/CSV UTF-8 BOM** (`FileSpreadsheet`).
