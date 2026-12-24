import { Palette, PenTool, QrCode } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { FINISH_PRESETS } from '../../domain/paints';
import type { PaintZone, SignatureState } from '../../domain/types';
import { PaintControls } from './PaintControls';
import { SignatureControls } from './SignatureControls';

interface ControlPanelProps {
  onSelectZone: (zone: PaintZone, moveCamera: boolean) => void;
  onFocusPaint: () => void;
  onFocusHoodCamera: () => void;
  onFocusSignature: () => void;
  onLiveSignatureChange: (sig: SignatureState) => void;
  onOpenExport: () => void;
}

export function ControlPanel({
  onSelectZone,
  onFocusPaint,
  onFocusHoodCamera,
  onFocusSignature,
  onLiveSignatureChange,
  onOpenExport,
}: ControlPanelProps) {
  const model = useStudioStore((s) => s.model);
  const activeTab = useStudioStore((s) => s.activeTab);
  const finish = useStudioStore((s) => s.finish);
  const carPaint = useStudioStore((s) => s.cars[s.model]);
  const setActiveTab = useStudioStore((s) => s.setActiveTab);

  return (
    <aside className="w-full lg:w-[390px] xl:w-[416px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-[#e7e7e7] flex flex-col justify-between lg:h-[calc(100vh-56px)] lg:min-h-[600px]">
      {/* Flush Architectural Underline Tab Bar */}
      <div className="grid grid-cols-2 border-b border-[#e7e7e7]" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'paint'}
          onClick={onFocusPaint}
          className={`relative h-[48px] sm:h-[50px] text-[13px] transition-colors inline-flex items-center justify-center gap-2 ${
            activeTab === 'paint'
              ? 'font-semibold text-[#111111]'
              : 'font-normal text-[#777777] hover:text-[#111111]'
          }`}
        >
          <Palette className="w-4 h-4" strokeWidth={1.75} />
          <span>Màu sơn</span>
          {activeTab === 'paint' && (
            <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#111111]" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'sign'}
          onClick={() => {
            setActiveTab('sign');
            onFocusHoodCamera();
          }}
          className={`relative h-[48px] sm:h-[50px] text-[13px] transition-colors inline-flex items-center justify-center gap-2 ${
            activeTab === 'sign'
              ? 'font-semibold text-[#111111]'
              : 'font-normal text-[#777777] hover:text-[#111111]'
          }`}
        >
          <PenTool className="w-4 h-4" strokeWidth={1.75} />
          <span>Vẽ &amp; Ký tên</span>
          {activeTab === 'sign' && (
            <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#111111]" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Scrollable Inner Configurator Controls */}
      <div className="flex-1 lg:overflow-y-auto">
        {activeTab === 'paint' ? (
          <PaintControls onSelectZone={onSelectZone} onFocusSignature={onFocusSignature} />
        ) : (
          <SignatureControls
            onFocusHoodCamera={onFocusHoodCamera}
            onLiveSignatureChange={onLiveSignatureChange}
          />
        )}
      </div>

      {/* Clean Sticky Summary + Export Action (sticks to bottom thumb zone on mobile with safe-area padding) */}
      <div className="sticky bottom-0 z-20 lg:static p-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:p-5 bg-white border-t border-[#e7e7e7] shadow-[0_-4px_16px_rgba(0,0,0,0.04)] lg:shadow-none space-y-2.5 sm:space-y-3">
        <div className="flex items-center justify-between text-[11.5px] text-[#555555]">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#111111]">iCAUR {model}</span>
            <span aria-hidden="true">·</span>
            <span>{FINISH_PRESETS[finish].label.split(' ').slice(-1)[0]}</span>
          </div>
          <div className="flex items-center gap-1.5" title="Capo · Cửa · Thân">
            <span
              className="w-3.5 h-3.5 rounded-sm border border-black/20"
              style={{ backgroundColor: carPaint.hood.hex }}
            />
            <span
              className="w-3.5 h-3.5 rounded-sm border border-black/20"
              style={{ backgroundColor: carPaint.doors.hex }}
            />
            <span
              className="w-3.5 h-3.5 rounded-sm border border-black/20"
              style={{ backgroundColor: carPaint.body.hex }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenExport}
          className="w-full cta-primary h-[46px] px-4 rounded-md text-[13px] inline-flex items-center justify-center gap-2"
        >
          <QrCode className="w-4 h-4" strokeWidth={1.9} />
          <span>Xuất Ảnh PNG &amp; Quét Mã QR</span>
        </button>
      </div>
    </aside>
  );
}
