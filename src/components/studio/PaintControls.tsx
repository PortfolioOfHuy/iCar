import { Car, Check, DoorClosed, Layers, PaintBucket, PenTool, Pipette, Shield, TreePine } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { FINISH_PRESETS, ICAUR_PAINT_PALETTE, PAINT_ZONE_LABELS } from '../../domain/paints';
import type { FinishType, PaintZone } from '../../domain/types';

interface PaintControlsProps {
  onSelectZone: (zone: PaintZone, moveCamera: boolean) => void;
  onFocusSignature: () => void;
  onFocusDecor: () => void;
}

const LIGHT_HEXES = new Set(['#e6e7e8', '#b8bec4', '#c8ab7e']);

const ZONE_ICONS: Record<PaintZone, typeof Shield> = {
  hood: Shield,
  doors: DoorClosed,
  body: Car,
};

export function PaintControls({ onSelectZone, onFocusSignature, onFocusDecor }: PaintControlsProps) {
  const activeZone = useStudioStore((s) => s.activeZone);
  const finish = useStudioStore((s) => s.finish);
  const carPaint = useStudioStore((s) => s.cars[s.model]);
  const setZoneColor = useStudioStore((s) => s.setZoneColor);
  const applyZoneColorToWholeCar = useStudioStore((s) => s.applyZoneColorToWholeCar);
  const setFinish = useStudioStore((s) => s.setFinish);

  const currentZoneColor = carPaint[activeZone];

  return (
    <div id="panePaint" className="px-3.5 sm:px-7 lg:px-8 py-4 sm:py-6 space-y-5 sm:space-y-6">
      {/* 1. Vị trí sơn */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-[13px] sm:text-[13.5px] font-semibold text-white">Vị trí sơn</span>
          <span className="text-[12px] sm:text-[13px] text-[#c49f70] font-medium truncate">
            {PAINT_ZONE_LABELS[activeZone].subtitle}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
          {(['hood', 'doors', 'body'] as PaintZone[]).map((z) => {
            const isActive = z === activeZone;
            const Icon = ZONE_ICONS[z];
            return (
              <button
                key={z}
                type="button"
                onClick={() => onSelectZone(z, true)}
                className={`py-2.5 sm:py-3 px-2 sm:px-3 rounded-lg border text-left transition-colors flex flex-col gap-1.5 sm:gap-2 min-w-0 ${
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
                <span className="text-[12px] sm:text-[13px] font-semibold leading-tight text-white truncate">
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
          <span className="text-[13px] sm:text-[13.5px] font-semibold text-white shrink-0">
            Màu sơn · <span className="text-[#c49f70]">{PAINT_ZONE_LABELS[activeZone].title}</span>
          </span>
          <span className="text-[12px] sm:text-[13px] text-[#e4d6cd] font-medium truncate">{currentZoneColor.name}</span>
        </div>

        <div className="grid grid-cols-5 gap-2 sm:gap-3.5">
          {ICAUR_PAINT_PALETTE.map((item) => {
            const isSelected = item.hex.toLowerCase() === currentZoneColor.hex.toLowerCase();
            const isLight = LIGHT_HEXES.has(item.hex.toLowerCase());
            return (
              <div key={item.id} className="flex flex-col items-center gap-1.5 min-w-0">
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
                  className={`text-[11px] sm:text-[12px] text-center leading-tight break-words w-full ${
                    isSelected ? 'text-[#c49f70] font-semibold' : 'text-[#e4d6cd]/85'
                  }`}
                >
                  {item.shortLabel.replace('iCAUR', '').trim() || item.shortLabel}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-5 pt-4 border-t border-[#e4d6cd]/15 grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-2.5">
          <label className="h-[42px] px-2.5 sm:px-3.5 rounded-lg border border-[#e4d6cd]/25 hover:border-[#c49f70] bg-[#1a1411] inline-flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 cursor-pointer transition-colors min-w-0">
            <Pipette className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#c49f70] shrink-0" strokeWidth={1.8} />
            <input
              type="color"
              value={currentZoneColor.hex}
              onChange={(e) => setZoneColor(e.target.value)}
              aria-label="Chọn mã màu tùy chỉnh"
              className="w-5 h-5 border-0 bg-transparent p-0 cursor-pointer shrink-0"
            />
            <span className="text-[12px] sm:text-[13px] font-medium text-[#e4d6cd] truncate">Màu tùy chọn</span>
          </label>

          <button
            type="button"
            onClick={applyZoneColorToWholeCar}
            className="sm:flex-1 h-[42px] px-2.5 sm:px-3 rounded-lg border border-[#c49f70]/60 bg-[#c49f70]/12 hover:bg-[#c49f70] hover:text-[#231815] text-[#c49f70] text-[12px] sm:text-[13px] font-semibold transition-colors inline-flex items-center justify-center gap-1.5 min-w-0"
          >
            <PaintBucket className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" strokeWidth={1.8} />
            <span className="truncate">
              <span className="hidden sm:inline">Sơn đồng bộ toàn xe</span>
              <span className="sm:hidden">Đồng bộ toàn xe</span>
            </span>
          </button>
        </div>
      </div>

      {/* 3. Chất liệu bề mặt */}
      <div className="pt-5 border-t border-[#e4d6cd]/15">
        <span className="text-[13px] sm:text-[13.5px] font-semibold text-white inline-flex items-center gap-2 mb-3">
          <Layers className="w-4 h-4 text-[#c49f70]" strokeWidth={1.8} />
          <span>Chất liệu bề mặt</span>
        </span>
        <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
          {(['metallic', 'satin', 'matte'] as FinishType[]).map((f) => {
            const preset = FINISH_PRESETS[f];
            const active = finish === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFinish(f)}
                className={`py-2.5 sm:py-3 px-1.5 sm:px-2 rounded-lg border text-center transition-colors min-w-0 ${
                  active
                    ? 'border-[#c49f70] bg-[#c49f70] text-[#231815]'
                    : 'border-[#e4d6cd]/20 bg-[#1a1411] text-[#e4d6cd] hover:border-[#c49f70]/65'
                }`}
              >
                <div className={`text-[12.5px] sm:text-[13.5px] font-semibold truncate ${active ? 'text-[#231815]' : 'text-white'}`}>
                  {preset.label.split(' ').slice(-1)[0]}
                </div>
                <div className={`text-[11px] sm:text-[12px] mt-0.5 truncate ${active ? 'text-[#231815]/80' : 'text-[#e4d6cd]/75'}`}>
                  {f === 'metallic' ? 'Bóng sâu' : f === 'satin' ? 'Bán bóng' : 'Nhám mịn'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Shortcuts to Signature & Christmas Decor */}
      <div className="pt-4 border-t border-[#e4d6cd]/15 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onFocusSignature}
          className="py-3 px-2.5 sm:px-3.5 rounded-lg bg-[#1a1411] hover:bg-[#231815] border border-[#e4d6cd]/20 hover:border-[#c49f70]/55 text-[#e4d6cd] hover:text-white text-[12px] sm:text-[13px] font-medium flex items-center justify-center gap-1.5 sm:gap-2 transition-colors min-w-0"
        >
          <PenTool className="w-4 h-4 text-[#c49f70] shrink-0" strokeWidth={1.8} />
          <span className="truncate">Vẽ &amp; Ký tên</span>
        </button>

        <button
          type="button"
          onClick={onFocusDecor}
          className="py-3 px-2.5 sm:px-3.5 rounded-lg bg-[#c49f70]/12 hover:bg-[#c49f70]/22 border border-[#c49f70]/50 text-[#c49f70] hover:text-white text-[12px] sm:text-[13px] font-semibold flex items-center justify-center gap-1.5 sm:gap-2 transition-colors min-w-0"
        >
          <TreePine className="w-4 h-4 shrink-0" strokeWidth={1.85} />
          <span className="truncate">Decor Giáng sinh</span>
        </button>
      </div>
    </div>
  );
}
