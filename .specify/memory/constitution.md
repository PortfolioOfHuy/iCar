# Project Constitution — iCAUR V23 & V27 Showroom Studio 3D (v3.0)

> **Methodology**: GitHub Spec-Kit (Spec-Driven Development) × UI/UX Pro Max  
> **Stack (Locked)**: React 19 + Vite 6 + TypeScript + Tailwind CSS v4 + Three.js (`r170`) + Zustand + **`lucide-react`**  
> **Brand**: iCAUR Việt Nam — Công ty TNHH Thương mại GEL-O&J

---

## Article I — Core Architectural Principles (Non-Negotiable)

1. **Frontend-First Static Edge App + Managed Cloud Host**
   - Ứng dụng build thành **Static SPA** triển khai trên Edge CDN (Cloudflare Pages / Vercel / Nginx) chịu tải đồng thời `200 – 10,000+` người dùng không gây quá tải CPU server.
   - Các tác vụ dùng chung giữa nhiều thiết bị (**upload ảnh PNG nền trong suốt lên Host để quét QR**, **theo dõi lượt truy cập**, **thu thập thông tin khách hàng khi tải ảnh**, và **quản trị `/admin`**) kết nối trực tiếp từ Frontend qua `DataHostService` (Supabase / Cloudinary / ImgBB / Custom REST API + Local Preview Fallback).
   - Toàn bộ tệp 3D CAD (`.glb`) đặt tại `d:\iCar\public\models\`; khách hàng mở web chỉ chọn xe, phối màu, vẽ/ký tên và xuất ảnh lấy mã QR.

2. **High-Concurrency & Zero-Jank 3D Performance Laws**
   - **Cấm `?v=${Date.now()}` trên `.glb` / `.wasm`**: Bắt buộc dùng phiên bản tĩnh qua `public/models/manifest.json` + header `Cache-Control: public, max-age=31536000, immutable` + **Browser Cache Storage (`icaur-glb-cache-v1`)** và chống tải trùng in-flight.
   - **Local Draco WASM Workers**: Đóng gói sẵn trong `public/draco/` (không dùng CDN ngoài).
   - **Zero-Stutter WebGL Loop**:
     - Duy trì **01 WebGLRenderer duy nhất**, giới hạn `devicePixelRatio` (`≤ 2` desktop, `≤ 1.5` mobile).
     - Vòng lặp `requestAnimationFrame` **0 cấp phát bộ nhớ** (tái sử dụng `Vector3` scratch), làm mượt camera theo `deltaTime` (đồng đều 60Hz/120Hz/144Hz), dừng quán tính `OrbitControls` bằng ngưỡng vận tốc chính xác, tự tạm dừng khi ẩn tab hoặc cuộn khỏi sân khấu.
     - Pre-compile WebGL shaders (`renderer.compile()`) trước khi hiển thị xe và tải sẵn ngầm mẫu xe thứ 2 bằng `requestIdleCallback`.
     - Lọc bỏ sớm theo hộp bao AABB trong `stripUnwantedBadgesInWrapperSpace` (tăng tốc ~10 lần).
     - Chữ ký Nắp Capo vẽ trực tiếp (imperative canvas, 0 React re-render khi đang kéo) và dùng kết cấu 2 độ phân giải (`1024×1024` mượt 60 FPS lúc vẽ/kéo → `2048×2048` sắc nét sau 180ms & lúc chụp PNG).
     - Không đặt `backdrop-blur` đè lên canvas WebGL đang xoay.

3. **True-Color Automotive PBR & White Showroom Stage Law**
   - Sân khấu trưng bày xe dùng **nền trắng showroom sạch (`showroom-stage-bg`)** kèm bóng đổ mềm tách ngoài canvas WebGL để ảnh PNG xuất ra luôn giữ **nền trong suốt 100%**.
   - Bắt buộc dùng **`THREE.NeutralToneMapping`** (`exposure = 0.94`) kết hợp **hộp sáng studio tán đều 360°** (`createUniformShowroomEnvironmentTexture`) và 4 đèn cân bằng xung quanh để **Nắp Capo, Cửa Xe và Thân Xe đồng màu tuyệt đối, đậm màu gốc, không bị cháy sáng**.

---

## Article II — UI/UX Pro Max, Typography & Lucide Icon Laws

4. **100% `lucide-react` Iconography Standard (Bắt buộc)**
   - **Toàn bộ icon trong toàn bộ dự án** (Header, Sân khấu 3D, Bảng phối màu, Bảng vẽ/ký tên, Modal Xuất ảnh & Form khách hàng, Trang `/download`, Trang `/admin`, Toast, ErrorBoundary) **phải sử dụng thư viện `lucide-react`**.
   - Độ dày nét đồng nhất (`strokeWidth={1.75}` – `2.0`), kích thước chuẩn lưới `14px / 16px / 20px`.
   - **Cấm tuyệt đối**: Font Awesome, emoji làm icon UI, hoặc thẻ `<svg>` chắp vá rời rạc. Chỉ giữ duy nhất Logo Wordmark hãng `iCAUR` (`976:175`).

5. **Crisp Native Vietnamese Typography Law**
   - Sử dụng duy nhất họ chữ **`Be Vietnam Pro`** (đóng gói tự chủ đầy đủ 4 nét thật `400 / 500 / 600 / 700` qua `@fontsource/be-vietnam-pro`) với `font-synthesis: none` và `font-style: normal` trên toàn giao diện để chữ tiếng Việt thẳng, sắc nét, không lỗi faux-bold hay nghiêng/lệch dấu.
   - Chỉ dùng 3 font nghệ thuật (`Great Vibes`, `Alex Brush`, `Allura`) riêng cho chế độ gõ chữ ký lên Nắp Capo 3D.

6. **Real Automotive Showroom Configurator Design (Zero "AI Template" Clutter)**
   - Bố cục tràn viền chuẩn showroom ô tô (Porsche / Polestar): vào web thấy ngay xe 3D trên nền trắng sáng (~70% trái) gắn liền thanh cấu hình phẳng sắc nét bên phải, không lạm dụng thẻ bo tròn dày cộp, nhãn đánh số thừa hay hộp nổi che xe.

---

## Article III — Customer Lead Flow & Admin Security

7. **Lead Gate at Download Moment & `.env` Admin Credentials**
   - Khách vào web trải nghiệm 3D ngay không bị form chặn; chỉ yêu cầu 3 trường gọn (**Họ và tên**, **Số điện thoại**, **Email**) khi bấm tải/xuất ảnh nhận mã QR.
   - Tài khoản quản trị `/admin` đọc từ biến môi trường `VITE_ADMIN_USERNAME` và `VITE_ADMIN_PASSWORD` trong `.env`.
