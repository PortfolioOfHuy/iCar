import { Palette, PenTool, SquareArrowOutUpRight, TreePine } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { FINISH_PRESETS } from '../../domain/paints';
import type { PaintZone, SignaturePlacement, SignatureState } from '../../domain/types';
import { PaintControls } from './PaintControls';
import { SignatureControls } from './SignatureControls';
import { ChristmasDecorControls } from './ChristmasDecorControls';

interface ControlPanelProps {
  onSelectZone: (zone: PaintZone, moveCamera: boolean) => void;
  onFocusPaint: () => void;
  onFocusPlacementCamera: () => void;
  onSelectSignaturePlacement: (placement: SignaturePlacement) => void;
  onFocusCurrentDecorCamera: () => void;
  onSelectDecorFocus: (focus: 'roof' | SignaturePlacement) => void;
  onFocusSignature: () => void;
  onFocusDecor: () => void;
  onLiveSignatureChange: (sig: SignatureState) => void;
  onOpenExport: () => void;
}

export function ControlPanel({
  onSelectZone,
  onFocusPaint,
  onFocusPlacementCamera,
  onSelectSignaturePlacement,
  onFocusCurrentDecorCamera,
  onSelectDecorFocus,
  onFocusSignature,
  onFocusDecor,
  onLiveSignatureChange,
  onOpenExport,
}: ControlPanelProps) {
  const model = useStudioStore((s) => s.model);
  const activeTab = useStudioStore((s) => s.activeTab);
  const finish = useStudioStore((s) => s.finish);
  const carPaint = useStudioStore((s) => s.cars[s.model]);
  const sig = useStudioStore((s) => s.sig);

  const totalDecorCount =
    Object.values(sig.zones || {}).reduce((sum, z) => sum + (z?.stickers?.length || 0), 0) +
    (sig.roofProps?.length || 0);

  return (
    <aside className="w-full lg:w-[448px] xl:w-[480px] shrink-0 bg-[#120f0e] border-t lg:border-t-0 lg:border-l border-[#e4d6cd]/18 lg:min-h-[calc(100vh-60px)] flex flex-col justify-between">
      {/* Flush Champagne Gold Underline 3-Tab Bar */}
      <div className="grid grid-cols-3 border-b border-[#e4d6cd]/18" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'paint'}
          onClick={onFocusPaint}
          className={`relative h-[54px] px-1.5 text-[12.5px] sm:text-[13.5px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
            activeTab === 'paint'
              ? 'font-semibold text-[#c49f70]'
              : 'font-medium text-[#e4d6cd]/75 hover:text-white'
          }`}
        >
          <Palette className="w-4 h-4 shrink-0" strokeWidth={1.8} />
          <span>Màu sơn</span>
          {activeTab === 'paint' && (
            <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#c49f70]" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'sign'}
          onClick={onFocusSignature}
          className={`relative h-[54px] px-1.5 text-[12.5px] sm:text-[13.5px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
            activeTab === 'sign'
              ? 'font-semibold text-[#c49f70]'
              : 'font-medium text-[#e4d6cd]/75 hover:text-white'
          }`}
        >
          <PenTool className="w-4 h-4 shrink-0" strokeWidth={1.8} />
          <span>Ký tên</span>
          {activeTab === 'sign' && (
            <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#c49f70]" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'decor'}
          onClick={onFocusDecor}
          className={`relative h-[54px] px-1.5 text-[12.5px] sm:text-[13.5px] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
            activeTab === 'decor'
              ? 'font-semibold text-[#c49f70]'
              : 'font-medium text-[#e4d6cd]/75 hover:text-white'
          }`}
        >
          <TreePine className="w-4 h-4 shrink-0" strokeWidth={1.8} />
          <span>Giáng sinh</span>
          {totalDecorCount > 0 && (
            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#f37021] text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
              {totalDecorCount}
            </span>
          )}
          {activeTab === 'decor' && (
            <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#c49f70]" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Natural-Flow Configurator Controls */}
      <div className="flex-1">
        {activeTab === 'paint' ? (
          <PaintControls
            onSelectZone={onSelectZone}
            onFocusSignature={onFocusSignature}
            onFocusDecor={onFocusDecor}
          />
        ) : activeTab === 'sign' ? (
          <SignatureControls
            onFocusPlacementCamera={onFocusPlacementCamera}
            onSelectPlacement={onSelectSignaturePlacement}
            onLiveSignatureChange={onLiveSignatureChange}
          />
        ) : (
          <ChristmasDecorControls
            onFocusCurrentDecorCamera={onFocusCurrentDecorCamera}
            onSelectDecorFocus={onSelectDecorFocus}
          />
        )}
      </div>

      {/* Bottom Summary + Signature Orange Export Action */}
      <div className="sticky bottom-0 z-20 lg:static px-3.5 sm:px-7 lg:px-8 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] lg:py-5 bg-[#120f0e] border-t border-[#e4d6cd]/18 shadow-[0_-8px_24px_rgba(0,0,0,0.45)] lg:shadow-none space-y-2.5 sm:space-y-3">
        <div className="flex items-center justify-between text-[12.5px] sm:text-[13px] text-[#e4d6cd]/85 gap-2">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <span className="font-semibold text-white">iCAUR {model}</span>
            <span aria-hidden="true" className="text-[#c49f70]">·</span>
            <span className="text-[#c49f70] font-medium">{FINISH_PRESETS[finish].label.split(' ').slice(-1)[0]}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0" title="Capo · Cửa · Thân">
            <span
              className="w-4 h-4 rounded-sm border border-white/40"
              style={{ backgroundColor: carPaint.hood.hex }}
            />
            <span
              className="w-4 h-4 rounded-sm border border-white/40"
              style={{ backgroundColor: carPaint.doors.hex }}
            />
            <span
              className="w-4 h-4 rounded-sm border border-white/40"
              style={{ backgroundColor: carPaint.body.hex }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenExport}
          className="w-full cta-primary min-h-[46px] sm:h-[50px] px-3 sm:px-5 py-2.5 rounded-xl text-[12px] sm:text-[13.5px] inline-flex items-center justify-center gap-2 text-center leading-tight"
        >
          <SquareArrowOutUpRight className="w-4 h-4 shrink-0" strokeWidth={2.1} />
          <span>XUẤT ẢNH TRONG SUỐT &amp; CHIA SẺ</span>
        </button>
      </div>
    </aside>
  );
}
