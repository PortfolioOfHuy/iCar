import { useState } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { VEHICLE_CATALOG } from '../../domain/vehicles';
import type { ModelId } from '../../domain/types';

interface ModelSelectorHeroProps {
  onSelectModel: (model: ModelId, shouldScroll: boolean) => void;
}

function EditorialVehicleCard({
  modelId,
  active,
  onSelect,
}: {
  modelId: ModelId;
  active: boolean;
  onSelect: () => void;
}) {
  const meta = VEHICLE_CATALOG[modelId];
  const [heroBroken, setHeroBroken] = useState(false);

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`text-left rounded-xl overflow-hidden flex flex-col bg-[#120f0e] border transition-all duration-300 group w-full ${
        active
          ? 'border-[#c49f70] shadow-[0_0_0_1px_#c49f70,0_18px_42px_rgba(0,0,0,0.55)]'
          : 'border-[#e4d6cd]/18 hover:border-[#c49f70]/60 hover:-translate-y-0.5'
      }`}
    >
      <div className="relative aspect-[16/9] w-full bg-[#1a1411] overflow-hidden">
        {!heroBroken ? (
          <img
            src={meta.heroImageUrl}
            alt={`iCAUR ${modelId}`}
            decoding="async"
            onError={() => setHeroBroken(true)}
            className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#1a1411] p-6">
            <span className="text-2xl font-semibold text-white">iCAUR {modelId}</span>
            <span className="text-sm text-[#c49f70] mt-1">{meta.trim}</span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#120f0e] via-[#120f0e]/20 to-transparent" />
      </div>

      <div className="p-4 sm:p-6 flex flex-col gap-4 sm:gap-5 flex-1 justify-between">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[17px] sm:text-xl font-semibold text-white leading-snug">
                iCAUR {modelId} {meta.trim}
              </h3>
              {active && (
                <span className="text-[11.5px] sm:text-[12px] font-semibold px-2.5 py-0.5 rounded bg-[#c49f70] text-[#231815] inline-flex items-center gap-1">
                  <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5" strokeWidth={2.5} />
                  <span>Đang chọn</span>
                </span>
              )}
            </div>
            <p className="text-[13px] sm:text-[14px] text-[#e4d6cd]/85 mt-1.5 leading-relaxed">{meta.subtitle}</p>
          </div>
          <ArrowUpRight
            className="w-5 h-5 text-[#c49f70] group-hover:text-[#f37021] shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            strokeWidth={1.85}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4 pt-4 border-t border-white/12">
          {meta.stats.map((st) => (
            <div key={st.label} className="min-w-0">
              <span className="text-[16px] sm:text-lg font-semibold text-white tabular-nums">
                {st.value}
                <span className="text-[#c49f70] text-[12px] sm:text-[13px] font-medium ml-0.5">{st.unit}</span>
              </span>
              <span className="block text-[12px] sm:text-[12.5px] text-[#e4d6cd]/80 mt-0.5">{st.label}</span>
            </div>
          ))}
        </div>
      </div>
    </button>
  );
}

export function ModelSelectorHero({ onSelectModel }: ModelSelectorHeroProps) {
  const model = useStudioStore((s) => s.model);

  return (
    <section
      id="chon-xe"
      className="pt-[74px] sm:pt-[98px] pb-8 sm:pb-14 px-3.5 sm:px-6 lg:px-8 border-b border-[#e4d6cd]/15 bg-[#0a0807] scroll-mt-[56px] sm:scroll-mt-[60px]"
    >
      <div className="max-w-[1320px] mx-auto">
        <div className="mb-5 sm:mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="eyebrow mb-1.5 sm:mb-2">SHOWROOM STUDIO 3D · ICAUR VIỆT NAM</p>
            <h2 className="text-[22px] sm:text-3xl font-semibold text-white tracking-tight leading-snug">
              Thiết kế chiếc iCAUR của riêng bạn
            </h2>
            <p className="text-[13.5px] sm:text-[15px] text-[#e4d6cd]/85 mt-1.5 leading-relaxed">
              Chọn mẫu xe bên dưới để bắt đầu tùy biến trực tiếp trên sân khấu 3D.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
          <EditorialVehicleCard
            modelId="V23"
            active={model === 'V23'}
            onSelect={() => onSelectModel('V23', true)}
          />
          <EditorialVehicleCard
            modelId="V27"
            active={model === 'V27'}
            onSelect={() => onSelectModel('V27', true)}
          />
        </div>
      </div>
    </section>
  );
}
