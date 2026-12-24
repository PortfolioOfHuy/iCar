import { IcaurWordmark } from '../common/IcaurWordmark';
import type { ModelId } from '../../domain/types';

interface FooterProps {
  onSelectModel: (model: ModelId, shouldScroll: boolean) => void;
}

export function Footer({ onSelectModel }: FooterProps) {
  return (
    <footer className="bg-white border-t border-[#e7e7e7] py-10 px-4 sm:px-6 lg:px-8 text-[12.5px] text-[#666666]">
      <div className="max-w-[1320px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="space-y-2">
          <IcaurWordmark header className="!h-[16px]" />
          <p>© 2026 iCAUR Việt Nam — Công ty TNHH Thương mại GEL-O&amp;J.</p>
        </div>

        <div className="flex items-center gap-6 font-medium">
          <button
            type="button"
            onClick={() => onSelectModel('V23', true)}
            className="hover:text-[#111111] transition-colors"
          >
            iCAUR V23
          </button>
          <button
            type="button"
            onClick={() => onSelectModel('V27', true)}
            className="hover:text-[#111111] transition-colors"
          >
            iCAUR V27
          </button>
          <a href="#s-spec" className="hover:text-[#111111] transition-colors">
            Thông số kỹ thuật
          </a>
        </div>
      </div>
    </footer>
  );
}
