import { SlidersHorizontal } from 'lucide-react';
import { SPEC_COMPARISON_ROWS } from '../../domain/vehicles';
import { useStudioStore } from '../../store/useStudioStore';

export function SpecComparisonTable() {
  const model = useStudioStore((s) => s.model);

  return (
    <section
      id="s-spec"
      className="py-10 sm:py-16 px-3.5 sm:px-6 lg:px-8 bg-[#0a0807] border-t border-[#e4d6cd]/15 scroll-mt-[56px] sm:scroll-mt-[60px]"
    >
      <div className="max-w-[1320px] mx-auto">
        <div className="mb-6 sm:mb-8">
          <p className="eyebrow mb-1.5 sm:mb-2">ĐỐI CHIẾU THÔNG SỐ KỸ THUẬT</p>
          <h2 className="text-[20px] sm:text-3xl font-semibold text-white tracking-tight flex items-center gap-2 sm:gap-2.5 leading-snug">
            <SlidersHorizontal className="w-5 h-5 text-[#c49f70] shrink-0" strokeWidth={1.8} />
            <span>Thông số kỹ thuật iCAUR V23 &amp; iCAUR V27</span>
          </h2>
          <p className="text-[13.5px] sm:text-[15px] text-[#e4d6cd]/85 mt-1.5">
            Đối chiếu nhanh các thông số cốt lõi của hai phiên bản phân phối tại Việt Nam.
          </p>
        </div>

        {/* Mobile Stacked Comparison Cards */}
        <div className="space-y-3 md:hidden">
          {SPEC_COMPARISON_ROWS.map((row) => (
            <div
              key={row.category}
              className="bg-[#120f0e] border border-[#e4d6cd]/18 rounded-xl p-3.5 space-y-2.5"
            >
              <div className="text-[13px] font-semibold text-[#c49f70] pb-2 border-b border-white/12">
                {row.category}
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-[12.5px]">
                <div
                  className={`p-2.5 rounded-lg border min-w-0 ${
                    model === 'V23'
                      ? 'bg-[#c49f70]/16 border-[#c49f70]/65 text-white'
                      : 'bg-[#1a1411] border-white/10 text-[#e4d6cd]'
                  }`}
                >
                  <div
                    className={`text-[11px] font-semibold uppercase tracking-wide mb-1 ${
                      model === 'V23' ? 'text-[#c49f70]' : 'text-[#e4d6cd]/70'
                    }`}
                  >
                    iCAUR V23
                  </div>
                  <div className="leading-snug tabular-nums break-words">{row.v23}</div>
                </div>

                <div
                  className={`p-2.5 rounded-lg border min-w-0 ${
                    model === 'V27'
                      ? 'bg-[#c49f70]/16 border-[#c49f70]/65 text-white'
                      : 'bg-[#1a1411] border-white/10 text-[#e4d6cd]'
                  }`}
                >
                  <div
                    className={`text-[11px] font-semibold uppercase tracking-wide mb-1 ${
                      model === 'V27' ? 'text-[#c49f70]' : 'text-[#e4d6cd]/70'
                    }`}
                  >
                    iCAUR V27
                  </div>
                  <div className="leading-snug tabular-nums break-words">{row.v27}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Tablet & Desktop Clean Comparison Table */}
        <div className="hidden md:block overflow-x-auto bg-[#120f0e] border border-[#e4d6cd]/18 rounded-xl">
          <table className="w-full text-left border-collapse min-w-[680px] text-[14.5px]">
            <thead>
              <tr className="border-b border-[#e4d6cd]/18 text-[13.5px] font-semibold text-[#e4d6cd]/90 bg-[#1a1411]">
                <th className="py-4 px-6 w-[28%]">Hạng mục</th>
                <th
                  className={`py-4 px-6 w-[36%] ${
                    model === 'V23' ? 'text-[#c49f70] border-b-2 border-[#c49f70]' : ''
                  }`}
                >
                  iCAUR V23 · Supreme iAWD
                </th>
                <th
                  className={`py-4 px-6 w-[36%] ${
                    model === 'V27' ? 'text-[#c49f70] border-b-2 border-[#c49f70]' : ''
                  }`}
                >
                  iCAUR V27 · Heritage iAWD
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-[#e4d6cd]">
              {SPEC_COMPARISON_ROWS.map((row) => (
                <tr key={row.category} className="hover:bg-[#1a1411]/70 transition-colors">
                  <td className="py-4 px-6 text-[#e4d6cd]/80 font-medium">{row.category}</td>
                  <td className={`py-4 px-6 tabular-nums ${row.emphasize ? 'font-semibold text-white' : ''}`}>
                    {row.v23}
                  </td>
                  <td className={`py-4 px-6 tabular-nums ${row.emphasize ? 'font-semibold text-white' : ''}`}>
                    {row.v27}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
