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
    <div id="panePaint" className="p-4 sm:p-6 space-y-5 sm:space-y-7">
      {/* 1. Vị trí sơn */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-[12px] font-semibold text-[#111111]">Vị trí sơn</span>
          <span className="text-[12px] text-[#666666]">{PAINT_ZONE_LABELS[activeZone].subtitle}</span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(['hood', 'doors', 'body'] as PaintZone[]).map((z) => {
            const isActive = z === activeZone;
            const Icon = ZONE_ICONS[z];
            return (
              <button
                key={z}
                type="button"
                onClick={() => onSelectZone(z, true)}
                className={`py-2.5 px-3 rounded-md border text-left transition-colors flex flex-col gap-1.5 ${
                  isActive
                    ? 'border-[#111111] bg-[#111111] text-white'
                    : 'border-[#e0e0e0] bg-white text-[#222222] hover:border-[#999999]'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <Icon
                    className={`w-4 h-4 ${isActive ? 'text-white/90' : 'text-[#555555]'}`}
                    strokeWidth={1.75}
                  />
                  <span
                    className="w-3 h-3 rounded-full border border-white/70 shadow-xs shrink-0"
                    style={{ backgroundColor: carPaint[z].hex }}
                  />
                </div>
                <span className="text-[12px] font-semibold leading-tight">{PAINT_ZONE_LABELS[z].title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Bảng màu sơn ngoại thất */}
      <div>
        <div className="flex items-baseline justify-between gap-2 mb-3.5">
          <span className="text-[12px] font-semibold text-[#111111]">
            Màu sơn · {PAINT_ZONE_LABELS[activeZone].title}
          </span>
          <span className="text-[12px] text-[#555555] truncate">{currentZoneColor.name}</span>
        </div>

        <div className="grid grid-cols-5 gap-3">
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
                      className={`w-4 h-4 ${isLight ? 'text-[#111111]' : 'text-white'}`}
                      strokeWidth={2.5}
                    />
                  )}
                </button>
                <span
                  className={`text-[10.5px] text-center leading-tight ${
                    isSelected ? 'text-[#111111] font-semibold' : 'text-[#666666]'
                  }`}
                >
                  {item.shortLabel.replace('iCAUR', '').trim() || item.shortLabel}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-5 pt-4 border-t border-[#efefef] flex items-center gap-2.5">
          <label className="h-[40px] px-3 rounded-md border border-[#e0e0e0] hover:border-[#999999] bg-white inline-flex items-center gap-2 cursor-pointer transition-colors">
            <Pipette className="w-3.5 h-3.5 text-[#555555]" strokeWidth={1.75} />
            <input
              type="color"
              value={currentZoneColor.hex}
              onChange={(e) => setZoneColor(e.target.value)}
              aria-label="Chọn mã màu tùy chỉnh"
              className="w-5 h-5 border-0 bg-transparent p-0 cursor-pointer"
            />
            <span className="text-[12px] font-medium text-[#222222] whitespace-nowrap">Màu tùy chọn</span>
          </label>

          <button
            type="button"
            onClick={applyZoneColorToWholeCar}
            className="flex-1 h-[40px] px-3 rounded-md border border-[#111111] bg-white hover:bg-[#111111] hover:text-white text-[#111111] text-[12px] font-semibold transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <PaintBucket className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Sơn đồng bộ toàn xe</span>
          </button>
        </div>
      </div>

      {/* 3. Chất liệu bề mặt */}
      <div className="pt-5 border-t border-[#efefef]">
        <span className="text-[12px] font-semibold text-[#111111] inline-flex items-center gap-1.5 mb-3">
          <Layers className="w-3.5 h-3.5 text-[#555555]" strokeWidth={1.75} />
          <span>Chất liệu bề mặt</span>
        </span>
        <div className="grid grid-cols-3 gap-2">
          {(['metallic', 'satin', 'matte'] as FinishType[]).map((f) => {
            const preset = FINISH_PRESETS[f];
            const active = finish === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFinish(f)}
                className={`py-2.5 px-2 rounded-md border text-center transition-colors ${
                  active
                    ? 'border-[#111111] bg-[#111111] text-white'
                    : 'border-[#e0e0e0] bg-white text-[#333333] hover:border-[#999999]'
                }`}
              >
                <div className="text-[12.5px] font-semibold">{preset.label.split(' ').slice(-1)[0]}</div>
                <div className={`text-[10.5px] mt-0.5 ${active ? 'text-white/70' : 'text-[#777777]'}`}>
                  {f === 'metallic' ? 'Bóng sâu' : f === 'satin' ? 'Bán bóng' : 'Nhám mịn'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Direct clean link to Hood Drawing */}
      <div className="pt-4 border-t border-[#efefef]">
        <button
          type="button"
          onClick={onFocusSignature}
          className="w-full py-3 px-3.5 rounded-md bg-[#f7f7f7] hover:bg-[#efefef] text-[#111111] text-[12.5px] font-medium flex items-center justify-between transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <PenTool className="w-4 h-4 text-[#555555]" strokeWidth={1.75} />
            <span>Vẽ họa tiết hoặc ký tên lên Nắp Capo 3D</span>
          </span>
          <ArrowRight className="w-4 h-4 text-[#555555]" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}
