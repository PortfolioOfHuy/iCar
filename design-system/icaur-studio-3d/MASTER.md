# Master Design System — iCAUR Showroom Studio 3D (v3.1)

> **Aesthetic Direction**: **Architectural White Automotive Showroom** (Porsche / Polestar Studio Paradigm — sạch, sắc nét, tràn viền, không rườm rà kiểu template AI)  
> **Typography**: 100% **`Be Vietnam Pro`** (`400 / 500 / 600 / 700`, `font-synthesis: none`, `font-style: normal`)  
> **Iconography**: **100% `lucide-react`** (`strokeWidth={1.75}` – `2.0`, zero Font Awesome, zero emojis, zero raw SVGs)

---

## 1. Bảng Màu Hệ Thống (Showroom Tokens)

| Token | Hex | Vai trò |
| --- | :---: | --- |
| `--bg-page` | `#ffffff` | Nền trang & panel cấu hình sạch |
| `--bg-subtle` | `#f5f5f5` | Nền phụ nhẹ (bảng so sánh, input phụ) |
| `.showroom-stage-bg` | `#f6f6f7 → #ffffff → #e8eaee` | Sân khấu trắng sáng trưng bày xe 3D |
| `--ink-primary` | `#111111` | Tiêu đề, chữ chính, viền active, nút chọn |
| `--ink-secondary` | `#555555` | Mô tả, nhãn kỹ thuật |
| `--ink-muted` | `#808080` | Chú thích phụ, mốc thời gian |
| `--brand-accent` | `#e8631a` | Nút hành động chính (`Xuất Ảnh & QR`, `Xác nhận`) |
| `--line-light` | `#e7e7e7` | Đường kẻ mảnh phân chia cấu trúc |

---

## 2. Quy Chuẩn Biểu Tượng `lucide-react` Toàn Dự Án

Mọi biểu tượng trong dự án phải import trực tiếp từ `lucide-react` với độ dày nét đồng nhất (`strokeWidth={1.75}` cho UI chuẩn, `2.0` cho nút nhỏ/badge):

| Khu vực | Chức năng | Icon `lucide-react` |
| --- | --- | --- |
| **Header** | Thông số kỹ thuật · Xuất ảnh & QR | `SlidersHorizontal`, `QrCode` |
| **Sân khấu 3D** | 5 góc camera · Tự xoay · Nền Alpha · Đặt lại · Gợi ý 3D · Đang tải · Lỗi GPU | `Compass`, `Focus`, `MoveHorizontal`, `PenTool`, `Rotate3d`, `RefreshCw`, `Grid2x2`, `RotateCcw`, `Move3d`, `Loader2`, `AlertTriangle` |
| **Bảng Màu Sơn** | Tab Màu sơn · 3 vùng sơn (Capo/Cửa/Thân) · Chọn màu · Màu tùy chọn · Sơn toàn xe · Bề mặt · Chuyển sang vẽ | `Palette`, `Shield`, `DoorClosed`, `Car`, `Check`, `Pipette`, `PaintBucket`, `Layers`, `PenTool`, `ArrowRight` |
| **Bảng Vẽ & Ký Tên** | Tab Vẽ · Vẽ tự do · Nhập chữ · Cận Capo · Hoàn tác · Xóa · Xoay 180° · Về giữa | `PenTool`, `Type`, `Eye`, `Undo2`, `Trash2`, `FlipHorizontal2`, `RotateCcw` |
| **Modal & `/download`** | Họ tên · SĐT · Email · Upload · Copy · Chia sẻ · Tải xuống · Link ngoài · Khách mới · Đóng | `User`, `Phone`, `Mail`, `CloudUpload`, `Copy`, `Share2`, `Download`, `ExternalLink`, `UserPlus`, `Wifi`, `CheckCircle2`, `X`, `ArrowLeft` |
| **Admin `/admin`** | Đăng nhập · Ẩn/hiện MK · Truy cập · Khách hàng · Mobile/Desktop · Xuất CSV · File 3D · Cloud/Local · Tìm kiếm · Đăng xuất | `ShieldCheck`, `Lock`, `Eye`, `EyeOff`, `TrendingUp`, `Users`, `Smartphone`, `Monitor`, `Image`, `FileSpreadsheet`, `Box`, `Cloud`, `HardDrive`, `Search`, `LogOut` |
| **Toast & Error** | Thành công · Thông tin · Cảnh báo · Lỗi | `Check`, `Info`, `TriangleAlert`, `AlertCircle` |

---

## 3. Quy Tắc Showroom & Kiểm Định Trước Bàn Giao

- [x] **100% Lucide Icons**: Không dùng Font Awesome, emoji hay inline SVG thủ công.
- [x] **Font Tiếng Việt Chuẩn**: Dùng duy nhất `Be Vietnam Pro` đủ 4 trọng lượng thật, tắt `font-synthesis`, không nghiêng lệch chữ.
- [x] **3D Màu Thật Đồng Đều**: `NeutralToneMapping` + Light Tent 360° không cháy sáng, Capo/Cửa/Thân đồng màu.
- [x] **Sân Khấu Trắng Sạch + Xuất PNG Trong Suốt**: Bóng đổ tách HTML/CSS ngoài canvas WebGL.
- [x] **Zero-Jank Interaction**: Không `backdrop-blur` đè lên canvas WebGL, vẽ chữ ký mượt có nút Hoàn tác.
- [x] **Mobile-First Ergonomics (iOS & Android)**: Sân khấu 3D `sticky` ổn định `svh` kèm nút phóng to/thu nhỏ (`Maximize2`/`Minimize2`), thanh CTA dính đáy `env(safe-area-inset-bottom)`, Toast tránh đè nút CTA đáy, mọi ô input dùng `16px` trên mobile chống iOS auto-zoom, slider cảm ứng `20px` (`pointer: coarse`), Modal dạng Bottom Sheet và thông số kỹ thuật dạng thẻ so đôi trên `< 768px`.
