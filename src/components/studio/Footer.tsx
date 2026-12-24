import { IcaurWordmark } from '../common/IcaurWordmark';
import type { ModelId } from '../../domain/types';

interface FooterProps {
  onSelectModel: (model: ModelId, shouldScroll: boolean) => void;
}

export function Footer({ onSelectModel }: FooterProps) {
  return (
    <footer className="bg-[#120f0e] border-t border-[#e4d6cd]/18 py-10 px-4 sm:px-6 lg:px-8 text-[13.5px] text-[#e4d6cd]/80">
      <div className="max-w-[1320px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="space-y-2">
          <IcaurWordmark header className="!h-[17px]" />
          <p>© 2026 iCAUR Việt Nam — Công ty TNHH Thương mại GEL-O&amp;J.</p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-medium">
          <button
            type="button"
            onClick={() => onSelectModel('V23', true)}
            className="hover:text-[#c49f70] transition-colors"
          >
            iCAUR V23
          </button>
          <button
            type="button"
            onClick={() => onSelectModel('V27', true)}
            className="hover:text-[#c49f70] transition-colors"
          >
            iCAUR V27
          </button>
          <a href="#s-spec" className="hover:text-[#c49f70] transition-colors">
            Thông số kỹ thuật
          </a>
        </div>
      </div>
    </footer>
  );
}
