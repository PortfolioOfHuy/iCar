import { Share2, SlidersHorizontal } from 'lucide-react';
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
    <header className="icaur-header fixed top-0 left-0 right-0 z-50 h-[56px] sm:h-[60px]">
      <div className="w-full h-full px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Compact crisp Wordmark on 360px mobile */}
        <a
          href="#chon-xe"
          className="icaur-logo-link flex items-center gap-2 py-1 shrink-0"
          aria-label="iCAUR Studio 3D"
        >
          <IcaurWordmark header className="!h-[13.5px] !w-[76px] sm:!h-[19px] sm:!w-[106px]" />
          <span className="hidden md:inline-block h-4 w-px bg-white/25" aria-hidden="true" />
          <span className="hidden md:inline-block text-[13.5px] font-medium text-[#c49f70] tracking-wide">
            Studio 3D
          </span>
        </a>

        {/* Center: Clean Gold Underline Model Switcher */}
        <nav className="flex items-stretch h-full gap-0.5 sm:gap-7 shrink-0" aria-label="Chọn dòng xe">
          {(['V23', 'V27'] as ModelId[]).map((id) => {
            const active = model === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectModel(id, false)}
                className={`relative px-2 sm:px-2 h-full inline-flex items-center gap-1 sm:gap-1.5 text-[13px] sm:text-[14px] transition-colors whitespace-nowrap ${
                  active ? 'font-semibold text-[#c49f70]' : 'font-medium text-[#e4d6cd]/85 hover:text-white'
                }`}
              >
                <span className="hidden sm:inline">iCAUR</span>
                <span>{id}</span>
                <span className={`hidden md:inline text-[12px] ${active ? 'text-[#c49f70]' : 'text-[#e4d6cd]/65'}`}>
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
        <div className="flex items-center gap-2 sm:gap-5 shrink-0 min-w-0">
          <a
            href="#s-spec"
            className="hidden lg:inline-flex items-center gap-1.5 text-[14px] font-medium text-[#e4d6cd]/90 hover:text-[#c49f70] transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#c49f70]" strokeWidth={1.8} />
            <span>Thông số</span>
          </a>

          <button
            type="button"
            onClick={onOpenExport}
            className="cta-primary h-[36px] sm:h-[42px] px-2.5 sm:px-5 rounded-lg text-[11px] sm:text-[13px] inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0"
          >
            <Share2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" strokeWidth={2.1} />
            <span className="hidden sm:inline">XUẤT &amp; CHIA SẺ BẢN CUSTOM</span>
            <span className="sm:hidden">XUẤT ẢNH</span>
          </button>
        </div>
      </div>
    </header>
  );
}
