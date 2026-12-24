# Technical Architecture & High-Concurrency Plan — iCAUR Studio 3D (v3.0)

> **Spec Reference**: [spec.md](file:///d:/iCar/specs/001-icaur-studio-3d/spec.md)  
> **Design System**: [MASTER.md](file:///d:/iCar/design-system/icaur-studio-3d/MASTER.md)  
> **Constitution**: [constitution.md](file:///d:/iCar/.specify/memory/constitution.md)  
> **Stack**: React 19 + Vite 6 + TypeScript + Tailwind CSS v4 + Three.js (`0.170`) + Zustand + **`lucide-react`**

---

## 1. Kiến Trúc Tối Ưu Cho 200+ Người Truy Cập Đồng Thời

1. **Tách Chunk Thông Minh (`vite.config.ts`)**:
   - `index` (`~8.2 kB` gzip): Shell khởi tạo & định tuyến (`/`, `/download`, `/admin`).
   - `StudioPage` (`~29 kB` gzip) + `vendor-three` (`~151 kB` gzip): chỉ tải khi mở Studio `/`. Trang quét QR `/download` tải **0 KB Three.js và 0 MB `.glb`**.
   - `vendor-icons` (`~4.1 kB` gzip): toàn bộ icon `lucide-react` dùng chung, tree-shaken tối đa.
   - `vendor-share` (`~10.1 kB` gzip): lazy-load `qrcode` chỉ khi mở Modal Xuất ảnh.
   - `AdminDashboard` (`~6.2 kB` gzip) + `AdminLogin` (`~1.7 kB` gzip): chỉ tải khi vào `/admin`.

2. **Immutable CDN Caching + Browser Cache Storage cho `.glb` & Draco**:
   - `public/models/manifest.json` (`version: "20261224-r1"`) kết hợp `public/_headers` & `vercel.json` (`Cache-Control: public, max-age=31536000, immutable`).
   - `modelRepository.ts` lưu đệm nhị phân `.glb` vào `Cache Storage` (`icaur-glb-cache-v1`) và gộp các yêu cầu trùng lặp (`inFlightLoads`).
   - Draco WASM (`public/draco/draco_decoder.wasm`, `draco_wasm_wrapper.js`) chạy trên Web Worker nội bộ, đã loại bỏ `draco_encoder.js` thừa.

3. **Engine 3D Chống Khựng & Chuẩn Màu Showroom (`src/engine/`)**:
   - `Studio3DEngine.ts`: Zero-allocation `rAF` loop, camera lerp theo `deltaTime`, exact velocity settle (`1e-9`), `renderer.compile()` pre-warm, `THREE.NeutralToneMapping` (`exposure = 0.94`), `requestIdleCallback` prefetch mẫu xe thứ 2.
   - `StudioLighting.ts`: `createUniformShowroomEnvironmentTexture()` tán sáng đều 360° + 4 `DirectionalLight` đối xứng giúp Capo/Cửa/Thân đồng màu, không cháy sáng trên nền trắng.
   - `PaintMaterialManager.ts`: `CALIBRATED_FINISH_PBR` tối ưu cho `NeutralToneMapping`.
   - `BadgeProcessor.ts`: AABB early-reject trước khi duyệt tam giác + hỗ trợ `Car_Base` đa primitive.
   - `HoodSignatureDecal.ts`: Dual-resolution `1024×1024` realtime (60 FPS) → `2048×2048` sắc nét khi dừng/xuất ảnh + làm mượt nét cong Bézier.

4. **Host Lưu Ảnh QR & Quản Trị Khách Hàng (`src/services/`)**:
   - `dataHostService.ts`: Hỗ trợ **Supabase** (Postgres + Storage CDN), tùy chọn **Cloudinary** / **ImgBB** / **Custom REST API**, kèm **Local Preview Fallback**.
   - `adminAuthService.ts`: Đọc `VITE_ADMIN_USERNAME` & `VITE_ADMIN_PASSWORD` từ `.env`.
   - `qrService.ts` & `csvExportService.ts`: Sinh QR cục bộ `208×208` và xuất Excel/CSV tiếng Việt UTF-8 BOM.
