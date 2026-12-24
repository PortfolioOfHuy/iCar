import { ArrowRight, Car, Check, DoorClosed, Layers, PaintBucket, PenTool, Pipette, Shield } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { FINISH_PRESETS, ICAUR_PAINT_PALETTE, PAINT_ZONE_LABELS } from '../../domain/paints';
import type { FinishType, PaintZone } from '../../domain/types';

interface PaintControlsProps {
  onSelectZone: (zone: PaintZone, moveCamera: boolean) => void;
  onFocusSignature: () => void;
}

const LIGHT_HEXES = new Set(['#e6e7e8', '#b8bec4', '#c8ab7e']);

const ZONE_ICONS: Record<PaintZone, typeof Shield> = {
  hood: Shield,
  doors: DoorClosed,
  body: Car,
};

export function PaintControls({ onSelectZone, onFocusSignature }: PaintControlsProps) {
  const activeZone = useStudioStore((s) => s.activeZone);
  const finish = useStudioStore((s) => s.finish);
  const carPaint = useStudioStore((s) => s.cars[s.model]);
  const setZoneColor = useStudioStore((s) => s.setZoneColor);
  const applyZoneColorToWholeCar = useStudioStore((s) => s.applyZoneColorToWholeCar);
  const setFinish = useStudioStore((s) => s.setFinish);

  const currentZoneColor = carPaint[activeZone];

  return (
    <div id="panePaint" className="px-5 sm:px-7 lg:px-8 py-5 sm:py-6 space-y-6">
      {/* 1. Vị trí sơn */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-[13.5px] font-semibold text-white">Vị trí sơn</span>
          <span className="text-[13px] text-[#c49f70] font-medium">{PAINT_ZONE_LABELS[activeZone].subtitle}</span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {(['hood', 'doors', 'body'] as PaintZone[]).map((z) => {
            const isActive = z === activeZone;
            const Icon = ZONE_ICONS[z];
            return (
              <button
                key={z}
                type="button"
                onClick={() => onSelectZone(z, true)}
                className={`py-3 px-3 rounded-lg border text-left transition-colors flex flex-col gap-2 ${
                  isActive
                    ? 'border-[#c49f70] bg-[#c49f70]/16 text-white'
                    : 'border-[#e4d6cd]/20 bg-[#1a1411] text-[#e4d6cd] hover:border-[#c49f70]/65'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <Icon
                    className={`w-4 h-4 ${isActive ? 'text-[#c49f70]' : 'text-[#e4d6cd]/75'}`}
                    strokeWidth={1.8}
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white/55 shadow-xs shrink-0"
                    style={{ backgroundColor: carPaint[z].hex }}
                  />
                </div>
                <span className="text-[13px] font-semibold leading-tight text-white">
                  {PAINT_ZONE_LABELS[z].title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Bảng màu sơn ngoại thất */}
      <div>
        <div className="flex items-baseline justify-between gap-2 mb-3.5">
          <span className="text-[13.5px] font-semibold text-white">
            Màu sơn · <span className="text-[#c49f70]">{PAINT_ZONE_LABELS[activeZone].title}</span>
          </span>
          <span className="text-[13px] text-[#e4d6cd] font-medium truncate">{currentZoneColor.name}</span>
        </div>

        <div className="grid grid-cols-5 gap-3 sm:gap-3.5">
          {ICAUR_PAINT_PALETTE.map((item) => {
            const isSelected = item.hex.toLowerCase() === currentZoneColor.hex.toLowerCase();
            const isLight = LIGHT_HEXES.has(item.hex.toLowerCase());
            return (
              <div key={item.id} className="flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  aria-label={item.name}
                  title={item.name}
                  onClick={() => setZoneColor(item.hex, item.name)}
                  className={`paint-chip flex items-center justify-center ${isSelected ? 'active' : ''}`}
                  style={{ backgroundColor: item.hex }}
                >
                  {isSelected && (
                    <Check
                      className={`w-4 h-4 ${isLight ? 'text-[#231815]' : 'text-white'}`}
                      strokeWidth={2.5}
                    />
                  )}
                </button>
                <span
                  className={`text-[12px] text-center leading-tight ${
                    isSelected ? 'text-[#c49f70] font-semibold' : 'text-[#e4d6cd]/85'
                  }`}
                >
                  {item.shortLabel.replace('iCAUR', '').trim() || item.shortLabel}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-5 pt-4 border-t border-[#e4d6cd]/15 flex items-center gap-2.5">
          <label className="h-[42px] px-3.5 rounded-lg border border-[#e4d6cd]/25 hover:border-[#c49f70] bg-[#1a1411] inline-flex items-center gap-2 cursor-pointer transition-colors">
            <Pipette className="w-4 h-4 text-[#c49f70]" strokeWidth={1.8} />
            <input
              type="color"
              value={currentZoneColor.hex}
              onChange={(e) => setZoneColor(e.target.value)}
              aria-label="Chọn mã màu tùy chỉnh"
              className="w-5 h-5 border-0 bg-transparent p-0 cursor-pointer"
            />
            <span className="text-[13px] font-medium text-[#e4d6cd] whitespace-nowrap">Màu tùy chọn</span>
          </label>

          <button
            type="button"
            onClick={applyZoneColorToWholeCar}
            className="flex-1 h-[42px] px-3 rounded-lg border border-[#c49f70]/60 bg-[#c49f70]/12 hover:bg-[#c49f70] hover:text-[#231815] text-[#c49f70] text-[13px] font-semibold transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <PaintBucket className="w-4 h-4 shrink-0" strokeWidth={1.8} />
            <span>Sơn đồng bộ toàn xe</span>
          </button>
        </div>
      </div>

      {/* 3. Chất liệu bề mặt */}
      <div className="pt-5 border-t border-[#e4d6cd]/15">
        <span className="text-[13.5px] font-semibold text-white inline-flex items-center gap-2 mb-3">
          <Layers className="w-4 h-4 text-[#c49f70]" strokeWidth={1.8} />
          <span>Chất liệu bề mặt</span>
        </span>
        <div className="grid grid-cols-3 gap-2.5">
          {(['metallic', 'satin', 'matte'] as FinishType[]).map((f) => {
            const preset = FINISH_PRESETS[f];
            const active = finish === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFinish(f)}
                className={`py-3 px-2 rounded-lg border text-center transition-colors ${
                  active
                    ? 'border-[#c49f70] bg-[#c49f70] text-[#231815]'
                    : 'border-[#e4d6cd]/20 bg-[#1a1411] text-[#e4d6cd] hover:border-[#c49f70]/65'
                }`}
              >
                <div className={`text-[13.5px] font-semibold ${active ? 'text-[#231815]' : 'text-white'}`}>
                  {preset.label.split(' ').slice(-1)[0]}
                </div>
                <div className={`text-[12px] mt-0.5 ${active ? 'text-[#231815]/80' : 'text-[#e4d6cd]/75'}`}>
                  {f === 'metallic' ? 'Bóng sâu' : f === 'satin' ? 'Bán bóng' : 'Nhám mịn'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Direct link to Hood Drawing */}
      <div className="pt-4 border-t border-[#e4d6cd]/15">
        <button
          type="button"
          onClick={onFocusSignature}
          className="w-full py-3.5 px-4 rounded-lg bg-[#1a1411] hover:bg-[#231815] border border-[#e4d6cd]/20 hover:border-[#c49f70]/55 text-[#e4d6cd] hover:text-white text-[13.5px] font-medium flex items-center justify-between transition-colors"
        >
          <span className="inline-flex items-center gap-2.5">
            <PenTool className="w-4 h-4 text-[#c49f70]" strokeWidth={1.8} />
            <span>Vẽ họa tiết hoặc ký tên lên xe 3D</span>
          </span>
          <ArrowRight className="w-4 h-4 text-[#c49f70]" strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
}
