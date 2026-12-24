import { QrCode, SlidersHorizontal } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import type { ModelId } from '../../domain/types';
import { IcaurWordmark } from '../common/IcaurWordmark';

interface HeaderProps {
  onSelectModel: (model: ModelId, shouldScroll: boolean) => void;
  onOpenExport: () => void;
}

export function Header({ onSelectModel, onOpenExport }: HeaderProps) {
  const model = useStudioStore((s) => s.model);

  return (
    <header className="icaur-header fixed top-0 left-0 right-0 z-50 h-[56px]">
      <div className="w-full h-full px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Official White iCAUR Wordmark on Ver 23 Dark Rock Header */}
        <a
          href="#chon-xe"
          className="icaur-logo-link flex items-center gap-2.5 py-1 shrink-0"
          aria-label="iCAUR Studio 3D"
        >
          <IcaurWordmark header className="!h-[15px] sm:!h-[18px]" />
          <span className="hidden md:inline-block h-3.5 w-px bg-white/20" aria-hidden="true" />
          <span className="hidden md:inline-block text-[12px] font-medium text-[#c49f70] tracking-wide">
            Studio 3D
          </span>
        </a>

        {/* Center: Clean Gold Underline Model Switcher */}
        <nav className="flex items-stretch h-full gap-1 sm:gap-6" aria-label="Chọn dòng xe">
          {(['V23', 'V27'] as ModelId[]).map((id) => {
            const active = model === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectModel(id, false)}
                className={`relative px-2.5 sm:px-2 h-full inline-flex items-center gap-1.5 text-[13px] transition-colors whitespace-nowrap ${
                  active ? 'font-semibold text-[#c49f70]' : 'font-normal text-[#e4d6cd]/70 hover:text-white'
                }`}
              >
                <span className="hidden sm:inline">iCAUR</span>
                <span>{id}</span>
                <span className={`hidden md:inline text-[11px] ${active ? 'text-[#c49f70]/80' : 'text-[#e4d6cd]/45'}`}>
                  {id === 'V23' ? 'BEV' : 'REEV'}
                </span>
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#c49f70]" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Quiet Specs Anchor + Signature Orange Primary CTA */}
        <div className="flex items-center gap-2 sm:gap-5 shrink-0">
          <a
            href="#s-spec"
            className="hidden lg:inline-flex items-center gap-1.5 text-[13px] font-medium text-[#e4d6cd]/80 hover:text-[#c49f70] transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#c49f70]" strokeWidth={1.75} />
            <span>Thông số</span>
          </a>

          <button
            type="button"
            onClick={onOpenExport}
            className="cta-primary h-[36px] sm:h-[38px] px-3 sm:px-4 rounded-md text-[12px] sm:text-[12.5px] inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap"
          >
            <QrCode className="w-4 h-4 shrink-0" strokeWidth={1.8} />
            <span className="hidden sm:inline">Xuất ảnh &amp; QR</span>
            <span className="sm:hidden">Xuất QR</span>
          </button>
        </div>
      </div>
    </header>
  );
}
