import { SlidersHorizontal } from 'lucide-react';
import { SPEC_COMPARISON_ROWS } from '../../domain/vehicles';
import { useStudioStore } from '../../store/useStudioStore';

export function SpecComparisonTable() {
  const model = useStudioStore((s) => s.model);

  return (
    <section
      id="s-spec"
      className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 bg-[#fafafa] border-t border-[#e7e7e7] scroll-mt-[56px]"
    >
      <div className="max-w-[1320px] mx-auto">
        <div className="mb-6 sm:mb-8">
          <h2 className="text-xl sm:text-2xl font-semibold text-[#111111] tracking-tight inline-flex items-center gap-2.5">
            <SlidersHorizontal className="w-5 h-5 text-[#555555] shrink-0" strokeWidth={1.75} />
            <span>Thông số kỹ thuật iCAUR V23 &amp; iCAUR V27</span>
          </h2>
          <p className="text-[13px] sm:text-[13.5px] text-[#666666] mt-1">
            Đối chiếu nhanh các thông số cốt lõi của hai phiên bản phân phối tại Việt Nam.
          </p>
        </div>

        {/* Mobile Stacked Comparison Cards (Zero awkward horizontal scroll on phones!) */}
        <div className="space-y-3 md:hidden">
          {SPEC_COMPARISON_ROWS.map((row) => (
            <div key={row.category} className="bg-white border border-[#e7e7e7] rounded-lg p-4 space-y-3">
              <div className="text-[12px] font-semibold text-[#111111] pb-2 border-b border-[#efefef]">
                {row.category}
              </div>
              <div className="grid grid-cols-2 gap-3 text-[12px]">
                <div
                  className={`p-2.5 rounded-md ${
                    model === 'V23' ? 'bg-[#111111] text-white' : 'bg-[#f7f7f7] text-[#222222]'
                  }`}
                >
                  <div
                    className={`text-[10.5px] font-semibold uppercase tracking-wide mb-1 ${
                      model === 'V23' ? 'text-white/70' : 'text-[#666666]'
                    }`}
                  >
                    iCAUR V23
                  </div>
                  <div className="leading-snug tabular-nums">{row.v23}</div>
                </div>

                <div
                  className={`p-2.5 rounded-md ${
                    model === 'V27' ? 'bg-[#111111] text-white' : 'bg-[#f7f7f7] text-[#222222]'
                  }`}
                >
                  <div
                    className={`text-[10.5px] font-semibold uppercase tracking-wide mb-1 ${
                      model === 'V27' ? 'text-white/70' : 'text-[#666666]'
                    }`}
                  >
                    iCAUR V27
                  </div>
                  <div className="leading-snug tabular-nums">{row.v27}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Tablet & Desktop Clean Comparison Table */}
        <div className="hidden md:block overflow-x-auto bg-white border border-[#e7e7e7] rounded-lg">
          <table className="w-full text-left border-collapse min-w-[680px] text-[13.5px]">
            <thead>
              <tr className="border-b border-[#e7e7e7] text-[12px] font-semibold text-[#555555] bg-[#f7f7f7]">
                <th className="py-4 px-6 w-[28%]">Hạng mục</th>
                <th
                  className={`py-4 px-6 w-[36%] ${
                    model === 'V23' ? 'text-[#111111] border-b-2 border-[#111111]' : ''
                  }`}
                >
                  iCAUR V23 · Supreme iAWD
                </th>
                <th
                  className={`py-4 px-6 w-[36%] ${
                    model === 'V27' ? 'text-[#111111] border-b-2 border-[#111111]' : ''
                  }`}
                >
                  iCAUR V27 · Heritage iAWD
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efefef] text-[#222222]">
              {SPEC_COMPARISON_ROWS.map((row) => (
                <tr key={row.category} className="hover:bg-[#fafafa] transition-colors">
                  <td className="py-4 px-6 text-[#666666] font-medium">{row.category}</td>
                  <td className={`py-4 px-6 tabular-nums ${row.emphasize ? 'font-semibold text-[#111111]' : ''}`}>
                    {row.v23}
                  </td>
                  <td className={`py-4 px-6 tabular-nums ${row.emphasize ? 'font-semibold text-[#111111]' : ''}`}>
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
