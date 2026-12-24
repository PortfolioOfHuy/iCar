import { useState, type RefObject } from 'react';
import {
  AlertTriangle,
  Box,
  Car,
  Compass,
  Focus,
  Grid2x2,
  Hand,
  Loader2,
  Maximize2,
  Minimize2,
  Move,
  Move3d,
  MoveHorizontal,
  PanelLeft,
  PanelRight,
  PenTool,
  RefreshCw,
  Rotate3d,
  RotateCcw,
  X,
} from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { CAMERA_PRESET_OPTIONS, SIGNATURE_PLACEMENT_LABELS } from '../../domain/cameras';
import { VEHICLE_CATALOG } from '../../domain/vehicles';
import type { CameraPresetId, SignaturePlacement } from '../../domain/types';

const CAMERA_ICONS: Record<CameraPresetId, typeof Compass> = {
  front34: Compass,
  front: Focus,
  side: MoveHorizontal,
  hood: PenTool,
  roof: Box,
  rear34: Rotate3d,
  doorLeft: PanelLeft,
  doorRight: PanelRight,
  rear: Car,
};

interface Viewport3DProps {
  stageContainerRef: RefObject<HTMLDivElement | null>;
  onCameraPreset: (view: CameraPresetId) => void;
  draggingSig?: boolean;
  draggingPlacement?: SignaturePlacement;
  panMode?: boolean;
  onTogglePanMode?: () => void;
}

export function Viewport3D({
  stageContainerRef,
  onCameraPreset,
  draggingSig = false,
  draggingPlacement,
  panMode = false,
  onTogglePanMode,
}: Viewport3DProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const model = useStudioStore((s) => s.model);
  const activeTab = useStudioStore((s) => s.activeTab);
  const decorFocus = useStudioStore((s) => s.decorFocus);
  const sig = useStudioStore((s) => s.sig);
  const dragSignatureLock = useStudioStore((s) => s.dragSignatureLock);
  const showAlphaGrid = useStudioStore((s) => s.showAlphaGrid);
  const autoRotate = useStudioStore((s) => s.autoRotate);
  const activeCameraPreset = useStudioStore((s) => s.activeCameraPreset);
  const loadingModel = useStudioStore((s) => s.loadingModel);
  const loadingText = useStudioStore((s) => s.loadingText);
  const loadingProgress = useStudioStore((s) => s.loadingProgress);
  const webglContextLost = useStudioStore((s) => s.webglContextLost);
  const toggleAlphaGrid = useStudioStore((s) => s.toggleAlphaGrid);
  const toggleAutoRotate = useStudioStore((s) => s.toggleAutoRotate);
  const resetCarToFactory = useStudioStore((s) => s.resetCarToFactory);

  const vehicleMeta = VEHICLE_CATALOG[model];
  const otherModel = model === 'V23' ? 'V27' : 'V23';
  const hasAnySignature = Object.values(sig.zones || {}).some(
    (l) => Boolean(l && ((l.mode === 'type' && l.text.trim()) || (l.mode === 'draw' && l.strokes.length > 0)))
  );
  const hasAnyStickers = Object.values(sig.zones || {}).some((l) => Boolean(l?.stickers?.length));
  const hasAnyRoofProps = (sig.roofProps?.length || 0) > 0;
  const showDragHint =
    (activeTab === 'sign' && hasAnySignature) ||
    (activeTab === 'decor' && (hasAnyStickers || hasAnyRoofProps));
  const isRoofHint = activeTab === 'decor' && decorFocus === 'roof' && !draggingPlacement;
  const dragTargetWord = isRoofHint ? 'phụ kiện 3D' : activeTab === 'decor' ? 'họa tiết' : 'chữ';
  const activeHintPlacement = draggingPlacement || sig.placement || 'hood';
  const placementLabel = isRoofHint ? 'Nóc xe' : SIGNATURE_PLACEMENT_LABELS[activeHintPlacement].label;

  const handleConfirmReset = () => {
    resetCarToFactory();
    setConfirmResetOpen(false);
  };

  return (
    <div className="sticky top-[56px] sm:top-[60px] z-30 lg:self-start lg:flex-1 min-w-0 flex flex-col bg-[#0a0807] border-b border-[#e4d6cd]/15 lg:border-b-0">
      {/* Sticky Stage on BOTH Mobile & Desktop (so right panel scrolls cleanly with the whole page!) */}
      <div
        id="transparentStageWrapper"
        className={`showroom-stage-bg relative w-full transition-[height] duration-300 ease-out ${
          mobileExpanded
            ? 'h-[62svh] min-h-[380px] sm:h-[64svh]'
            : 'h-[37svh] min-h-[260px] max-h-[340px] sm:h-[46svh] sm:max-h-[440px]'
        } lg:h-[calc(100vh-60px)] lg:min-h-[620px] lg:max-h-none flex flex-col justify-between overflow-hidden select-none ${
          showAlphaGrid ? 'alpha-checkerboard' : ''
        }`}
      >
        {/* Top Minimal Showroom Overlay */}
        <div className="relative z-20 px-3 sm:px-7 pt-2.5 sm:pt-5 flex items-start justify-between gap-2 pointer-events-none">
          <div className="min-w-0">
            <h1 className="text-[15px] sm:text-xl font-semibold text-white tracking-tight leading-tight drop-shadow-xs truncate">
              iCAUR {model}
            </h1>
            <p className="text-[11.5px] sm:text-[13.5px] text-[#e4d6cd]/90 mt-0.5 truncate">
              {vehicleMeta.trim}
              <span className="hidden sm:inline text-[#c49f70] font-medium">
                {' '}
                · {model === 'V23' ? 'Thuần điện BEV' : 'Điện mở rộng REEV'}
              </span>
            </p>
          </div>

          {/* Utility Icon Buttons (compact 34px on 360px phones so all 5 icons fit without crowding!) */}
          <div className="pointer-events-auto flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onTogglePanMode}
              title={panMode ? 'Đang kéo dịch khung hình (nhấn để quay lại xoay 360°)' : 'Kéo dịch khung hình (hoặc giữ chuột phải / 2 ngón tay)'}
              aria-label="Kéo dịch khung hình"
              className={`h-[34px] sm:h-[38px] min-w-[34px] sm:min-w-[38px] px-0 sm:px-3.5 rounded-lg border text-[13px] font-medium transition-colors inline-flex items-center justify-center gap-1.5 backdrop-blur-md ${
                panMode
                  ? 'bg-[#c49f70] text-[#231815] border-[#c49f70] font-semibold'
                  : 'bg-[#120f0e]/88 text-[#e4d6cd] border-[#e4d6cd]/25 hover:border-[#c49f70] hover:text-white'
              }`}
            >
              <Hand className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${panMode ? '' : 'text-[#c49f70]'}`} strokeWidth={1.8} />
              <span className="hidden sm:inline">{panMode ? 'Đang dịch khung' : 'Dịch khung'}</span>
            </button>

            <button
              type="button"
              onClick={toggleAutoRotate}
              title={autoRotate ? 'Dừng tự xoay' : 'Tự xoay 360°'}
              aria-label="Tự xoay 360 độ"
              className={`h-[34px] sm:h-[38px] min-w-[34px] sm:min-w-[38px] px-0 sm:px-3.5 rounded-lg border text-[13px] font-medium transition-colors inline-flex items-center justify-center gap-1.5 backdrop-blur-md ${
                autoRotate
                  ? 'bg-[#c49f70] text-[#231815] border-[#c49f70] font-semibold'
                  : 'bg-[#120f0e]/88 text-[#e4d6cd] border-[#e4d6cd]/25 hover:border-[#c49f70] hover:text-white'
              }`}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${autoRotate ? 'animate-spin' : 'text-[#c49f70]'}`}
                strokeWidth={1.8}
              />
              <span className="hidden sm:inline">Xoay 360°</span>
            </button>

            <button
              type="button"
              onClick={toggleAlphaGrid}
              title="Bật / tắt lưới kiểm tra nền trong suốt"
              aria-label="Lưới nền trong suốt"
              className={`w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-lg border transition-colors inline-flex items-center justify-center backdrop-blur-md ${
                showAlphaGrid
                  ? 'bg-[#c49f70] text-[#231815] border-[#c49f70]'
                  : 'bg-[#120f0e]/88 text-[#c49f70] border-[#e4d6cd]/25 hover:border-[#c49f70] hover:text-white'
              }`}
            >
              <Grid2x2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              title={`Khôi phục mặc định cho iCAUR ${model}`}
              aria-label={`Khôi phục mặc định cho iCAUR ${model}`}
              className="w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-lg bg-[#120f0e]/88 backdrop-blur-md text-[#e4d6cd]/90 border border-[#e4d6cd]/25 hover:border-[#c49f70] hover:text-[#c49f70] transition-colors inline-flex items-center justify-center"
            >
              <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.8} />
            </button>

            {/* Mobile-only Stage Expand/Collapse Toggle */}
            <button
              type="button"
              onClick={() => setMobileExpanded((v) => !v)}
              title={mobileExpanded ? 'Thu gọn sân khấu 3D' : 'Phóng to sân khấu 3D'}
              aria-label={mobileExpanded ? 'Thu gọn sân khấu 3D' : 'Phóng to sân khấu 3D'}
              className="lg:hidden w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-lg bg-[#120f0e]/88 backdrop-blur-md text-[#e4d6cd]/90 border border-[#e4d6cd]/25 hover:border-[#c49f70] hover:text-[#c49f70] transition-colors inline-flex items-center justify-center"
            >
              {mobileExpanded ? (
                <Minimize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.8} />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.8} />
              )}
            </button>
          </div>
        </div>

        {/* Ver 23 Dark Loading Bar */}
        {loadingModel && (
          <div
            id="glbLoadingOverlay"
            className="absolute inset-0 z-30 flex items-center justify-center bg-[#0a0807]/70 backdrop-blur-xs pointer-events-none p-4"
          >
            <div className="px-4 py-3.5 rounded-xl bg-[#1a1411] border border-[#c49f70]/45 shadow-2xl w-full max-w-[280px] space-y-2.5">
              <div className="flex items-center gap-2.5">
                <Loader2 className="w-4 h-4 text-[#c49f70] animate-spin shrink-0" strokeWidth={2} />
                <span className="text-[13px] font-medium text-white truncate">{loadingText}</span>
              </div>
              <div className="h-[3px] w-full bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#c49f70] transition-all duration-200"
                  style={{ width: `${Math.max(12, loadingProgress)}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* WebGL Context Lost Recovery */}
        {webglContextLost && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0a0807]/90 p-5">
            <div className="max-w-xs bg-[#1a1411] border border-[#c49f70]/40 rounded-xl p-5 text-center shadow-2xl space-y-3">
              <AlertTriangle className="w-7 h-7 text-[#f37021] mx-auto" strokeWidth={1.8} />
              <h4 className="text-[15px] font-semibold text-white">Đang khôi phục sân khấu 3D</h4>
              <p className="text-[13px] text-[#e4d6cd]/80">
                Trình duyệt vừa tạm giải phóng bộ nhớ GPU. Nhấn tải lại để tiếp tục.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="cta-primary px-4 py-2.5 rounded-lg text-[13px]"
              >
                Khôi phục ngay
              </button>
            </div>
          </div>
        )}

        {/* Three.js Transparent Canvas Host + Grounded Soft Studio Shadow */}
        <div ref={stageContainerRef} id="threeStageContainer" className="car3d-stage absolute inset-0 w-full h-full">
          {!showAlphaGrid && <div id="htmlContactShadow" className="car3d-contact-shadow" />}
        </div>

        {/* Bottom Clean Camera Strip — Ver 23 Dark Espresso Glass Pill Bar */}
        <div className="relative z-20 px-2.5 sm:px-7 pb-2.5 sm:pb-5 flex flex-col items-center gap-2 pointer-events-none">
          {showDragHint && (
            <div
              className={`max-w-[92vw] px-3 py-1 rounded-full text-[11px] sm:text-[12px] font-medium inline-flex items-center gap-1.5 backdrop-blur-md border transition-colors ${
                draggingSig || dragSignatureLock
                  ? 'bg-[#c49f70]/95 text-[#231815] border-[#c49f70] font-semibold shadow-md'
                  : 'bg-[#120f0e]/85 text-[#e4d6cd] border-[#e4d6cd]/25'
              }`}
            >
              <Move className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
              <span className="truncate">
                {draggingSig
                  ? `Đang kéo vị trí trên ${placementLabel}...`
                  : dragSignatureLock
                    ? `Kéo trên ${placementLabel} để di chuyển ${dragTargetWord}`
                    : `Chạm & kéo trực tiếp ${dragTargetWord} trên ${placementLabel}`}
              </span>
            </div>
          )}

          <div
            className="pointer-events-auto flex items-center gap-1 bg-[#120f0e]/92 backdrop-blur-md p-1 rounded-xl border border-[#e4d6cd]/20 overflow-x-auto overflow-y-hidden no-scrollbar max-w-full"
            role="group"
            aria-label="Chọn góc nhìn xe"
          >
            {CAMERA_PRESET_OPTIONS.map((opt) => {
              const isActive = activeCameraPreset === opt.id;
              const Icon = CAMERA_ICONS[opt.id];
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onCameraPreset(opt.id)}
                  className={`py-2 px-3 sm:px-3.5 rounded-lg text-[12.5px] sm:text-[13px] whitespace-nowrap transition-colors inline-flex items-center gap-1.5 shrink-0 ${
                    isActive
                      ? 'bg-[#c49f70] text-[#231815] font-semibold'
                      : 'text-[#e4d6cd]/90 hover:text-white hover:bg-white/5 font-normal'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.8} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
          <p className="hidden lg:inline-flex items-center gap-1.5 text-[12.5px] text-[#e4d6cd]/75">
            <Move3d className="w-3.5 h-3.5 text-[#c49f70]" strokeWidth={1.8} />
            <span>
              {panMode
                ? 'Đang ở chế độ Dịch khung hình · Kéo chuột trái để trượt góc nhìn lên/xuống/trái/phải'
                : showDragHint
                  ? 'Chạm vào chữ để kéo đặt vị trí · Kéo vùng trống để xoay 360° · Chuột phải kéo để dịch khung hình'
                  : 'Chuột trái xoay 360° · Chuột phải (hoặc Shift+kéo) dịch khung hình · Cuộn để thu phóng'}
            </span>
          </p>
        </div>
      </div>

      {/* Confirm Reset Dialog (Scoped ONLY to active car model!) */}
      {confirmResetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="resetConfirmTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmResetOpen(false);
          }}
          className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-[#0a0807]/80 backdrop-blur-sm"
        >
          <div className="bg-[#120f0e] border border-[#c49f70]/35 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="px-5 py-4 bg-[#231815]/80 border-b border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <RotateCcw className="w-4 h-4 text-[#f37021]" strokeWidth={2} />
                <h3 id="resetConfirmTitle" className="text-[15px] font-semibold text-white">
                  Khôi phục mặc định iCAUR {model}?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                aria-label="Đóng"
                className="w-8 h-8 rounded-lg hover:bg-white/10 text-[#e4d6cd]/75 hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <p className="text-[13.5px] text-[#e4d6cd]/90 leading-relaxed">
                Toàn bộ màu sơn, chất liệu bề mặt và chữ ký hiện tại của{' '}
                <strong className="text-white">iCAUR {model}</strong> sẽ được đưa về mặc định. Thiết kế của{' '}
                <strong className="text-[#c49f70]">iCAUR {otherModel}</strong> vẫn được giữ nguyên.
              </p>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(false)}
                  className="h-[42px] px-4 rounded-lg border border-[#e4d6cd]/25 bg-[#1a1411] hover:border-[#c49f70] text-[13px] font-medium text-[#e4d6cd] hover:text-white transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="cta-primary h-[44px] px-4 rounded-xl text-[12.5px] inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>Xác nhận khôi phục</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
