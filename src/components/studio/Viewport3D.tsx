import { useState, type RefObject } from 'react';
import {
  AlertTriangle,
  Compass,
  Focus,
  Grid2x2,
  Loader2,
  Maximize2,
  Minimize2,
  Move3d,
  MoveHorizontal,
  PenTool,
  RefreshCw,
  Rotate3d,
  RotateCcw,
} from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { CAMERA_PRESET_OPTIONS } from '../../domain/cameras';
import { VEHICLE_CATALOG } from '../../domain/vehicles';
import type { CameraPresetId } from '../../domain/types';

const CAMERA_ICONS: Record<CameraPresetId, typeof Compass> = {
  front34: Compass,
  front: Focus,
  side: MoveHorizontal,
  hood: PenTool,
  rear34: Rotate3d,
};

interface Viewport3DProps {
  stageContainerRef: RefObject<HTMLDivElement | null>;
  onCameraPreset: (view: CameraPresetId) => void;
}

export function Viewport3D({ stageContainerRef, onCameraPreset }: Viewport3DProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const model = useStudioStore((s) => s.model);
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

  return (
    <div className="sticky top-[56px] z-30 lg:static lg:z-auto lg:flex-1 min-w-0 flex flex-col bg-[#0a0807] border-b border-[#e4d6cd]/15 lg:border-b-0">
      {/* Sticky Mobile Stage (stable svh prevents Safari URL-bar resize jump!) + Full-Height Desktop Stage */}
      <div
        id="transparentStageWrapper"
        className={`showroom-stage-bg relative w-full transition-[height] duration-300 ease-out ${
          mobileExpanded
            ? 'h-[62svh] min-h-[380px] sm:h-[64svh]'
            : 'h-[37svh] min-h-[260px] max-h-[340px] sm:h-[46svh] sm:max-h-[440px]'
        } lg:h-[calc(100vh-56px)] lg:min-h-[600px] lg:max-h-none flex flex-col justify-between overflow-hidden select-none ${
          showAlphaGrid ? 'alpha-checkerboard' : ''
        }`}
      >
        {/* Top Minimal Showroom Overlay */}
        <div className="relative z-20 px-3.5 sm:px-7 pt-3 sm:pt-5 flex items-start justify-between gap-2 pointer-events-none">
          <div>
            <h1 className="text-[14px] sm:text-lg font-semibold text-white tracking-tight leading-tight drop-shadow-xs">
              iCAUR {model}
            </h1>
            <p className="text-[11px] sm:text-[12px] text-[#e4d6cd]/80 mt-0.5">
              {vehicleMeta.trim}
              <span className="hidden sm:inline text-[#c49f70]">
                {' '}
                · {model === 'V23' ? 'Thuần điện BEV' : 'Điện mở rộng REEV'}
              </span>
            </p>
          </div>

          {/* Utility Icon Buttons (Ver 23 Dark Glass + Champagne Gold) */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleAutoRotate}
              title={autoRotate ? 'Dừng tự xoay' : 'Tự xoay 360°'}
              aria-label="Tự xoay 360 độ"
              className={`h-[36px] min-w-[36px] px-2 sm:px-3 rounded-md border text-[12px] font-medium transition-colors inline-flex items-center justify-center gap-1.5 backdrop-blur-md ${
                autoRotate
                  ? 'bg-[#c49f70] text-[#231815] border-[#c49f70] font-semibold'
                  : 'bg-[#120f0e]/85 text-[#e4d6cd] border-[#e4d6cd]/20 hover:border-[#c49f70] hover:text-white'
              }`}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${autoRotate ? 'animate-spin' : 'text-[#c49f70]'}`}
                strokeWidth={1.8}
              />
              <span className="hidden sm:inline">Xoay 360°</span>
            </button>

            <button
              type="button"
              onClick={toggleAlphaGrid}
              title="Bật / tắt lưới kiểm tra nền trong suốt"
              aria-label="Lưới nền trong suốt"
              className={`w-[36px] h-[36px] rounded-md border transition-colors inline-flex items-center justify-center backdrop-blur-md ${
                showAlphaGrid
                  ? 'bg-[#c49f70] text-[#231815] border-[#c49f70]'
                  : 'bg-[#120f0e]/85 text-[#c49f70] border-[#e4d6cd]/20 hover:border-[#c49f70] hover:text-white'
              }`}
            >
              <Grid2x2 className="w-4 h-4" strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={resetCarToFactory}
              title="Đặt lại màu mặc định & xóa chữ ký"
              aria-label="Khôi phục mặc định"
              className="w-[36px] h-[36px] rounded-md bg-[#120f0e]/85 backdrop-blur-md text-[#e4d6cd]/80 border border-[#e4d6cd]/20 hover:border-[#c49f70] hover:text-[#c49f70] transition-colors inline-flex items-center justify-center"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={1.8} />
            </button>

            {/* Mobile-only Stage Expand/Collapse Toggle */}
            <button
              type="button"
              onClick={() => setMobileExpanded((v) => !v)}
              title={mobileExpanded ? 'Thu gọn sân khấu 3D' : 'Phóng to sân khấu 3D'}
              aria-label={mobileExpanded ? 'Thu gọn sân khấu 3D' : 'Phóng to sân khấu 3D'}
              className="lg:hidden w-[36px] h-[36px] rounded-md bg-[#120f0e]/85 backdrop-blur-md text-[#e4d6cd]/85 border border-[#e4d6cd]/20 hover:border-[#c49f70] hover:text-[#c49f70] transition-colors inline-flex items-center justify-center"
            >
              {mobileExpanded ? (
                <Minimize2 className="w-4 h-4" strokeWidth={1.8} />
              ) : (
                <Maximize2 className="w-4 h-4" strokeWidth={1.8} />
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
            <div className="px-4 py-3.5 rounded-xl bg-[#1a1411] border border-[#c49f70]/45 shadow-2xl w-full max-w-[268px] space-y-2">
              <div className="flex items-center gap-2.5">
                <Loader2 className="w-4 h-4 text-[#c49f70] animate-spin shrink-0" strokeWidth={2} />
                <span className="text-[12px] font-medium text-white truncate">{loadingText}</span>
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
              <h4 className="text-sm font-semibold text-white">Đang khôi phục sân khấu 3D</h4>
              <p className="text-xs text-[#e4d6cd]/75">
                Trình duyệt vừa tạm giải phóng bộ nhớ GPU. Nhấn tải lại để tiếp tục.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="cta-primary px-4 py-2 rounded-md text-xs"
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
        <div className="relative z-20 px-2 sm:px-7 pb-2.5 sm:pb-5 flex flex-col items-center gap-2 pointer-events-none">
          <div
            className="pointer-events-auto flex items-center gap-1 bg-[#120f0e]/90 backdrop-blur-md p-1 rounded-xl border border-[#e4d6cd]/18 overflow-x-auto overflow-y-hidden no-scrollbar max-w-full"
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
                  className={`py-1.5 sm:py-2 px-2.5 sm:px-3 rounded-lg text-[11.5px] sm:text-[12px] whitespace-nowrap transition-colors inline-flex items-center gap-1.5 shrink-0 ${
                    isActive
                      ? 'bg-[#c49f70] text-[#231815] font-semibold'
                      : 'text-[#e4d6cd]/85 hover:text-white hover:bg-white/5 font-normal'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
          <p className="hidden lg:inline-flex items-center gap-1.5 text-[11px] text-[#e4d6cd]/55">
            <Move3d className="w-3.5 h-3.5 text-[#c49f70]/80" strokeWidth={1.75} />
            <span>Kéo để xoay 360° · Cuộn để thu phóng · Chạm trực tiếp lên xe để chọn vùng sơn</span>
          </p>
        </div>
      </div>
    </div>
  );
}
