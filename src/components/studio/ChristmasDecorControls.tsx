import { useEffect, useRef } from 'react';
import {
  Box,
  Car,
  Check,
  Copy,
  Crown,
  Eye,
  FlipHorizontal2,
  Gift,
  Lightbulb,
  Move,
  PanelLeft,
  PanelRight,
  Plus,
  RotateCcw,
  Shield,
  Snowflake,
  Sparkles,
  Star,
  Trash2,
  TreePine,
} from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import {
  CHRISTMAS_COMBO_PRESETS,
  CHRISTMAS_ROOF_PROP_CATALOG,
  CHRISTMAS_STICKER_CATALOG,
  CHRISTMAS_TINT_OPTIONS,
  drawChristmasSticker,
} from '../../domain/christmasStickers';
import { SIGNATURE_PLACEMENT_LABELS } from '../../domain/cameras';
import type { ChristmasRoofPropId, ChristmasStickerId, SignaturePlacement } from '../../domain/types';

interface ChristmasDecorControlsProps {
  onFocusCurrentDecorCamera: () => void;
  onSelectDecorFocus: (focus: 'roof' | SignaturePlacement) => void;
}

const BODY_PLACEMENTS: Array<{ id: SignaturePlacement; label: string; Icon: typeof Shield }> = [
  { id: 'hood', label: 'Nắp Capo', Icon: Shield },
  { id: 'doorLeft', label: 'Cửa Trái', Icon: PanelLeft },
  { id: 'doorRight', label: 'Cửa Phải', Icon: PanelRight },
  { id: 'rear', label: 'Cốp Sau', Icon: Car },
];

const ROOF_PROP_ICONS: Record<ChristmasRoofPropId, typeof TreePine> = {
  tree3d: TreePine,
  gifts3d: Gift,
  antlers3d: Sparkles,
  santa_hat3d: Crown,
  snowman3d: Snowflake,
  wreath3d: Star,
  lights3d: Lightbulb,
};

function StickerThumbCanvas({ stickerId }: { stickerId: ChristmasStickerId }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.save();
    ctx.translate(c.width / 2, c.height / 2);
    drawChristmasSticker(ctx, stickerId, c.width * 0.84, 'original');
    ctx.restore();
  }, [stickerId]);

  return <canvas ref={ref} width={72} height={72} className="w-9 h-9 sm:w-10 sm:h-10 block shrink-0" />;
}

export function ChristmasDecorControls({
  onFocusCurrentDecorCamera,
  onSelectDecorFocus,
}: ChristmasDecorControlsProps) {
  const sig = useStudioStore((s) => s.sig);
  const decorFocus = useStudioStore((s) => s.decorFocus);
  const selectedStickerId = useStudioStore((s) => s.selectedStickerId);
  const selectedRoofPropId = useStudioStore((s) => s.selectedRoofPropId);
  const dragSignatureLock = useStudioStore((s) => s.dragSignatureLock);
  const snowEnabled = useStudioStore((s) => s.snowEnabled);

  const setDragSignatureLock = useStudioStore((s) => s.setDragSignatureLock);
  const addSticker = useStudioStore((s) => s.addSticker);
  const selectSticker = useStudioStore((s) => s.selectSticker);
  const updateSticker = useStudioStore((s) => s.updateSticker);
  const duplicateSticker = useStudioStore((s) => s.duplicateSticker);
  const removeSticker = useStudioStore((s) => s.removeSticker);
  const clearZoneStickers = useStudioStore((s) => s.clearZoneStickers);
  const addRoofProp = useStudioStore((s) => s.addRoofProp);
  const selectRoofProp = useStudioStore((s) => s.selectRoofProp);
  const updateRoofProp = useStudioStore((s) => s.updateRoofProp);
  const duplicateRoofProp = useStudioStore((s) => s.duplicateRoofProp);
  const removeRoofProp = useStudioStore((s) => s.removeRoofProp);
  const clearRoofProps = useStudioStore((s) => s.clearRoofProps);
  const clearAllStickers = useStudioStore((s) => s.clearAllStickers);
  const applyChristmasCombo = useStudioStore((s) => s.applyChristmasCombo);
  const toggleSnow = useStudioStore((s) => s.toggleSnow);

  const roofProps = sig.roofProps || [];
  const bodyPlacement: SignaturePlacement = decorFocus === 'roof' ? sig.placement || 'hood' : decorFocus;
  const currentBodyLabel = SIGNATURE_PLACEMENT_LABELS[bodyPlacement].label;
  const activeZoneStickers = sig.zones?.[bodyPlacement]?.stickers || [];

  const totalBodyStickers = BODY_PLACEMENTS.reduce(
    (sum, item) => sum + (sig.zones?.[item.id]?.stickers?.length || 0),
    0
  );
  const totalDecorCount = totalBodyStickers + roofProps.length;

  const selectedSticker =
    activeZoneStickers.find((st) => st.id === selectedStickerId) ||
    (activeZoneStickers.length > 0 ? activeZoneStickers[activeZoneStickers.length - 1] : null);

  const selectedRoofProp =
    roofProps.find((rp) => rp.id === selectedRoofPropId) ||
    (roofProps.length > 0 ? roofProps[roofProps.length - 1] : null);

  const selectedRoofMeta = selectedRoofProp
    ? CHRISTMAS_ROOF_PROP_CATALOG.find((m) => m.id === selectedRoofProp.propId)
    : null;

  return (
    <div id="paneDecor" className="px-3.5 sm:px-7 lg:px-8 py-4 sm:py-6 space-y-5">
      {/* 1. Chọn vị trí trang trí: NÓC XE 3D NỔI KHỐI + 4 BỀ MẶT THÂN XE */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] sm:text-[13.5px] font-semibold text-white inline-flex items-center gap-1.5">
            <TreePine className="w-4 h-4 text-[#c49f70] shrink-0" strokeWidth={1.9} />
            <span>Vị trí trang trí ({totalDecorCount} món)</span>
          </span>
          {totalDecorCount > 0 ? (
            <button
              type="button"
              onClick={() => clearAllStickers(false)}
              className="text-[12px] text-[#f87171] hover:underline font-medium shrink-0"
            >
              Xóa hết decor
            </button>
          ) : (
            <button
              type="button"
              onClick={onFocusCurrentDecorCamera}
              className="text-[12px] text-[#c49f70] hover:underline font-medium inline-flex items-center gap-1 shrink-0"
            >
              <Eye className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span>Soi gần</span>
            </button>
          )}
        </div>

        {/* Nút nổi bật: NÓC XE (PHỤ KIỆN 3D NỔI KHỐI) */}
        <button
          type="button"
          onClick={() => onSelectDecorFocus('roof')}
          className={`w-full py-2.5 px-3 rounded-lg border transition-colors flex items-center justify-between gap-2 ${
            decorFocus === 'roof'
              ? 'border-[#c49f70] bg-[#c49f70]/18 text-[#c49f70]'
              : roofProps.length > 0
                ? 'border-[#f37021]/60 bg-[#1a1411] text-white hover:border-[#c49f70]'
                : 'border-[#e4d6cd]/22 bg-[#1a1411] text-[#e4d6cd] hover:border-[#c49f70]/65 hover:text-white'
          }`}
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <Box className="w-4 h-4 shrink-0 text-[#c49f70]" strokeWidth={1.9} />
            <span className="text-[12.5px] sm:text-[13px] font-semibold truncate">
              Nóc xe · Phụ kiện Giáng Sinh 3D nổi khối
            </span>
          </span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold shrink-0 tabular-nums ${
              roofProps.length > 0
                ? 'bg-[#f37021] text-white'
                : decorFocus === 'roof'
                  ? 'bg-[#c49f70] text-[#231815]'
                  : 'bg-white/12 text-[#e4d6cd]'
            }`}
          >
            {roofProps.length > 0 ? `${roofProps.length} món 3D` : '3D'}
          </span>
        </button>

        {/* 4 mặt decal thân xe */}
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
          {BODY_PLACEMENTS.map(({ id, label, Icon }) => {
            const active = decorFocus === id;
            const zoneCount = sig.zones?.[id]?.stickers?.length || 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectDecorFocus(id)}
                className={`relative py-2 px-1 sm:px-1.5 rounded-lg border text-center transition-colors flex flex-col items-center gap-1 min-w-0 ${
                  active
                    ? 'border-[#c49f70] bg-[#c49f70]/18 text-[#c49f70]'
                    : zoneCount > 0
                      ? 'border-[#f37021]/60 bg-[#1a1411] text-white hover:border-[#c49f70]'
                      : 'border-[#e4d6cd]/20 bg-[#1a1411] text-[#e4d6cd]/85 hover:border-[#c49f70]/60 hover:text-white'
                }`}
              >
                {zoneCount > 0 && (
                  <span
                    className="absolute top-1 right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#f37021] text-white text-[10px] font-bold flex items-center justify-center tabular-nums"
                    title={`${label} đang có ${zoneCount} họa tiết`}
                  >
                    {zoneCount}
                  </span>
                )}
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" strokeWidth={1.85} />
                <span className="text-[11px] sm:text-[11.5px] font-semibold leading-tight truncate max-w-full">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Gợi ý Combo Giáng Sinh 1 chạm (gồm cả đồ 3D trên nóc + decal 4 mặt) + Tuyết rơi 3D */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] sm:text-[13.5px] font-semibold text-white inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#c49f70]" strokeWidth={1.9} />
            <span>Combo toàn xe 1 chạm</span>
          </span>
          <button
            type="button"
            onClick={toggleSnow}
            className={`h-[30px] px-2.5 rounded-full border text-[11.5px] font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 ${
              snowEnabled
                ? 'border-[#c49f70] bg-[#c49f70] text-[#231815]'
                : 'border-[#e4d6cd]/25 bg-[#1a1411] text-[#e4d6cd] hover:border-[#c49f70]'
            }`}
          >
            <Snowflake className={`w-3.5 h-3.5 ${snowEnabled ? 'animate-spin' : 'text-[#c49f70]'}`} strokeWidth={2} />
            <span>{snowEnabled ? 'Tuyết 3D: Bật' : 'Tuyết rơi 3D'}</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
          {CHRISTMAS_COMBO_PRESETS.map((combo) => (
            <button
              key={combo.id}
              type="button"
              onClick={() => applyChristmasCombo(combo.id)}
              title={combo.description}
              className="py-2 px-2 rounded-lg border border-[#e4d6cd]/20 bg-[#1a1411] hover:border-[#c49f70] hover:bg-[#231815] text-left transition-colors min-w-0"
            >
              <span className="block text-[11.5px] sm:text-[12px] font-semibold text-[#c49f70] leading-tight truncate">
                {combo.label.replace('Combo ', '')}
              </span>
              <span className="block text-[10.5px] text-[#e4d6cd]/70 mt-0.5 truncate">Nóc 3D + 4 mặt</span>
            </button>
          ))}
        </div>
      </div>

      {/* 3. NỘI DUNG TÙY BIẾN THEO VÙNG: NÓC XE 3D HOẶC DECAL 4 MẶT */}
      {decorFocus === 'roof' ? (
        <>
          <div className="pt-4 border-t border-[#e4d6cd]/15 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] sm:text-[13.5px] font-semibold text-white">
                Kho phụ kiện 3D trên <span className="text-[#c49f70]">Nóc xe</span>
              </span>
              <span className="text-[11.5px] text-[#e4d6cd]/70 shrink-0 inline-flex items-center gap-1">
                <Plus className="w-3 h-3 text-[#c49f70]" strokeWidth={2.2} />
                <span>Chạm để gắn 3D</span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {CHRISTMAS_ROOF_PROP_CATALOG.map((item) => {
                const Icon = ROOF_PROP_ICONS[item.id];
                const mountedCount = roofProps.filter((p) => p.propId === item.id).length;
                const isSingletonOn = Boolean(item.singleton && mountedCount > 0);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => addRoofProp(item.id)}
                    title={item.description}
                    className={`p-2.5 rounded-lg border text-left transition-all flex items-center gap-2.5 min-w-0 active:scale-[0.98] ${
                      isSingletonOn
                        ? 'border-[#c49f70] bg-[#c49f70]/16 text-white'
                        : mountedCount > 0
                          ? 'border-[#f37021]/60 bg-[#1a1411] text-white hover:border-[#c49f70]'
                          : 'border-[#e4d6cd]/20 bg-[#1a1411] text-[#e4d6cd] hover:border-[#c49f70] hover:bg-[#231815]'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isSingletonOn
                          ? 'bg-[#c49f70] text-[#231815]'
                          : 'bg-[#231815] border border-[#c49f70]/35 text-[#c49f70]'
                      }`}
                    >
                      {isSingletonOn ? <Check className="w-4 h-4" strokeWidth={2.5} /> : <Icon className="w-4 h-4" strokeWidth={1.9} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[12px] sm:text-[12.5px] font-semibold text-white truncate">
                        {item.shortLabel}
                      </div>
                      <div className="text-[10.5px] text-[#e4d6cd]/65 truncate">
                        {isSingletonOn
                          ? 'Đang bật (chạm để tắt)'
                          : mountedCount > 0
                            ? `Đang có ${mountedCount} · +Thêm`
                            : 'Mô hình 3D nổi khối'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Danh sách phụ kiện 3D đang gắn trên nóc + Tinh chỉnh tọa độ 3D */}
          <div className="pt-4 border-t border-[#e4d6cd]/15 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] sm:text-[13.5px] font-semibold text-white">
                Đang gắn trên Nóc xe ({roofProps.length})
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onFocusCurrentDecorCamera}
                  className="text-[12px] text-[#c49f70] hover:underline font-medium inline-flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" strokeWidth={1.8} />
                  <span>Xem Nóc xe</span>
                </button>
                {roofProps.length > 0 && (
                  <button
                    type="button"
                    onClick={() => clearRoofProps(false)}
                    className="text-[12px] text-[#f87171] hover:underline font-medium"
                  >
                    Gỡ hết nóc
                  </button>
                )}
              </div>
            </div>

            {roofProps.length === 0 ? (
              <p className="text-[12.5px] text-[#e4d6cd]/65 bg-[#1a1411] border border-dashed border-[#e4d6cd]/20 rounded-lg px-3.5 py-3 text-center">
                Chưa có phụ kiện 3D nào trên nóc xe. Chạm vào Cây thông 3D, Hộp quà 3D, Sừng Tuần lộc hoặc Dây đèn ở trên để gắn ngay!
              </p>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {roofProps.map((rp, idx) => {
                    const meta = CHRISTMAS_ROOF_PROP_CATALOG.find((m) => m.id === rp.propId);
                    const isSelected = selectedRoofProp?.id === rp.id;
                    return (
                      <button
                        key={rp.id}
                        type="button"
                        onClick={() => selectRoofProp(rp.id)}
                        className={`h-[32px] px-2.5 rounded-lg border text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors ${
                          isSelected
                            ? 'border-[#c49f70] bg-[#c49f70] text-[#231815] font-semibold'
                            : 'border-[#e4d6cd]/22 bg-[#1a1411] text-[#e4d6cd] hover:border-[#c49f70]/65'
                        }`}
                      >
                        <span>
                          {meta?.shortLabel || rp.propId}
                          {!meta?.singleton ? ` #${idx + 1}` : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {selectedRoofProp && (
                  <div className="space-y-3.5 pt-2 border-t border-white/10">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[12.5px] font-semibold text-[#c49f70]">
                        Chỉnh: {selectedRoofMeta?.label || selectedRoofProp.propId}
                      </span>
                      <div className="flex items-center gap-2">
                        {!selectedRoofMeta?.singleton && (
                          <button
                            type="button"
                            onClick={() => duplicateRoofProp(selectedRoofProp.id)}
                            className="h-[32px] px-2.5 rounded-lg border border-[#e4d6cd]/22 bg-[#1a1411] hover:border-[#c49f70] text-[12px] text-[#e4d6cd] hover:text-white inline-flex items-center gap-1 transition-colors"
                          >
                            <Copy className="w-3.5 h-3.5 text-[#c49f70]" strokeWidth={1.8} />
                            <span>Nhân đôi</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeRoofProp(selectedRoofProp.id)}
                          className="h-[32px] px-2.5 rounded-lg border border-[#f87171]/35 bg-[#7f1d1d]/25 hover:bg-[#7f1d1d]/45 text-[12px] text-[#fca5a5] inline-flex items-center gap-1 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                          <span>Gỡ bỏ</span>
                        </button>
                      </div>
                    </div>

                    {selectedRoofProp.propId === 'lights3d' ? (
                      <p className="text-[12px] text-[#e4d6cd]/75 bg-[#1a1411] border border-[#e4d6cd]/15 rounded-lg px-3 py-2.5">
                        Dây đèn 3D tự động ôm khít toàn bộ chu vi nóc xe iCAUR và nhấp nháy phát sáng nhẹ nhàng ở góc nhìn 360°.
                      </p>
                    ) : (
                      <>
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-semibold text-white inline-flex items-center gap-1.5">
                            <Move className="w-3.5 h-3.5 text-[#c49f70]" strokeWidth={1.9} />
                            <span>Vị trí 3D trên nóc (kéo trực tiếp trên xe)</span>
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateRoofProp(selectedRoofProp.id, {
                                x: 0,
                                z: selectedRoofProp.propId === 'antlers3d' ? 18 : 0,
                                scale: 1,
                                rot: 0,
                              })
                            }
                            className="text-[#f37021] hover:underline font-medium inline-flex items-center gap-1 shrink-0"
                          >
                            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.9} />
                            <span>Về giữa</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-x-3.5 sm:gap-x-4 gap-y-3">
                          {selectedRoofProp.propId !== 'antlers3d' && (
                            <div className="min-w-0">
                              <div className="flex justify-between gap-1 text-[12px] sm:text-[13px] text-[#e4d6cd]/85 mb-1">
                                <span className="truncate">Trái / Phải</span>
                                <span className="text-[#c49f70] font-semibold tabular-nums shrink-0">
                                  {selectedRoofProp.x}
                                </span>
                              </div>
                              <input
                                type="range"
                                min={-100}
                                max={100}
                                value={selectedRoofProp.x}
                                onChange={(e) =>
                                  updateRoofProp(selectedRoofProp.id, { x: Number(e.target.value) })
                                }
                                className="w-full"
                              />
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex justify-between gap-1 text-[12px] sm:text-[13px] text-[#e4d6cd]/85 mb-1">
                              <span className="truncate">Trước / Sau</span>
                              <span className="text-[#c49f70] font-semibold tabular-nums shrink-0">
                                {selectedRoofProp.z}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={-100}
                              max={100}
                              value={selectedRoofProp.z}
                              onChange={(e) =>
                                updateRoofProp(selectedRoofProp.id, { z: Number(e.target.value) })
                              }
                              className="w-full"
                            />
                          </div>

                          <div className="min-w-0">
                            <div className="flex justify-between gap-1 text-[12px] sm:text-[13px] text-[#e4d6cd]/85 mb-1">
                              <span className="truncate">Kích thước</span>
                              <span className="text-[#c49f70] font-semibold tabular-nums shrink-0">
                                {Math.round(selectedRoofProp.scale * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={50}
                              max={160}
                              value={Math.round(selectedRoofProp.scale * 100)}
                              onChange={(e) =>
                                updateRoofProp(selectedRoofProp.id, {
                                  scale: Number(e.target.value) / 100,
                                })
                              }
                              className="w-full"
                            />
                          </div>

                          {selectedRoofProp.propId !== 'antlers3d' && (
                            <div className="min-w-0">
                              <div className="flex justify-between gap-1 text-[12px] sm:text-[13px] text-[#e4d6cd]/85 mb-1">
                                <span className="truncate">Góc xoay</span>
                                <span className="text-[#c49f70] font-semibold tabular-nums shrink-0">
                                  {selectedRoofProp.rot}°
                                </span>
                              </div>
                              <input
                                type="range"
                                min={-180}
                                max={180}
                                value={selectedRoofProp.rot}
                                onChange={(e) =>
                                  updateRoofProp(selectedRoofProp.id, { rot: Number(e.target.value) })
                                }
                                className="w-full"
                              />
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </>
      ) : (
        <>
          {/* Kho 12 Họa tiết Decal dán trên 4 mặt thân xe */}
          <div className="pt-4 border-t border-[#e4d6cd]/15 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] sm:text-[13.5px] font-semibold text-white">
                Thêm họa tiết lên <span className="text-[#c49f70]">{currentBodyLabel}</span>
              </span>
              <span className="text-[11.5px] text-[#e4d6cd]/70 shrink-0 inline-flex items-center gap-1">
                <Plus className="w-3 h-3 text-[#c49f70]" strokeWidth={2.2} />
                <span>Chạm để dán</span>
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
              {CHRISTMAS_STICKER_CATALOG.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => addSticker(item.id)}
                  title={`Thêm ${item.label} lên ${currentBodyLabel}`}
                  className="py-2 px-1 rounded-lg border border-[#e4d6cd]/18 bg-[#1a1411] hover:border-[#c49f70] hover:bg-[#231815] active:scale-[0.97] transition-all flex flex-col items-center gap-1 min-w-0"
                >
                  <StickerThumbCanvas stickerId={item.id} />
                  <span className="text-[10.5px] sm:text-[11px] font-medium text-[#e4d6cd] leading-tight truncate max-w-full">
                    {item.shortLabel}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#e4d6cd]/15 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] sm:text-[13.5px] font-semibold text-white">
                Đang dán trên {currentBodyLabel} ({activeZoneStickers.length})
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onFocusCurrentDecorCamera}
                  className="text-[12px] text-[#c49f70] hover:underline font-medium inline-flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" strokeWidth={1.8} />
                  <span>Soi gần</span>
                </button>
                {activeZoneStickers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => clearZoneStickers(false)}
                    className="text-[12px] text-[#f87171] hover:underline font-medium"
                  >
                    Xóa vùng này
                  </button>
                )}
              </div>
            </div>

            {activeZoneStickers.length === 0 ? (
              <p className="text-[12.5px] text-[#e4d6cd]/65 bg-[#1a1411] border border-dashed border-[#e4d6cd]/20 rounded-lg px-3.5 py-3 text-center">
                Chưa có họa tiết nào trên {currentBodyLabel}. Chạm vào mẫu bên trên hoặc chọn Combo nhanh để trang trí!
              </p>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {activeZoneStickers.map((st, idx) => {
                    const meta = CHRISTMAS_STICKER_CATALOG.find((m) => m.id === st.stickerId);
                    const isSelected = selectedSticker?.id === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => selectSticker(st.id)}
                        className={`h-[32px] px-2.5 rounded-lg border text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors ${
                          isSelected
                            ? 'border-[#c49f70] bg-[#c49f70] text-[#231815] font-semibold'
                            : 'border-[#e4d6cd]/22 bg-[#1a1411] text-[#e4d6cd] hover:border-[#c49f70]/65'
                        }`}
                      >
                        <span>
                          {meta?.shortLabel || st.stickerId} #{idx + 1}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {selectedSticker && (
                  <div className="space-y-3.5 pt-2 border-t border-white/10">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[12.5px] font-semibold text-[#c49f70]">
                        Chỉnh:{' '}
                        {CHRISTMAS_STICKER_CATALOG.find((m) => m.id === selectedSticker.stickerId)?.label}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => duplicateSticker(selectedSticker.id)}
                          className="h-[32px] px-2.5 rounded-lg border border-[#e4d6cd]/22 bg-[#1a1411] hover:border-[#c49f70] text-[12px] text-[#e4d6cd] hover:text-white inline-flex items-center gap-1 transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5 text-[#c49f70]" strokeWidth={1.8} />
                          <span>Nhân đôi</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSticker(selectedSticker.id)}
                          className="h-[32px] px-2.5 rounded-lg border border-[#f87171]/35 bg-[#7f1d1d]/25 hover:bg-[#7f1d1d]/45 text-[12px] text-[#fca5a5] inline-flex items-center gap-1 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                          <span>Xóa</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[12.5px] font-semibold text-white">Màu sắc tem</span>
                      <div className="flex items-center gap-2">
                        {CHRISTMAS_TINT_OPTIONS.map((opt) => {
                          const active =
                            opt.value === 'original'
                              ? selectedSticker.tintColor === 'original'
                              : selectedSticker.tintColor.toLowerCase() === opt.value.toLowerCase();
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              title={opt.label}
                              aria-label={opt.label}
                              onClick={() => updateSticker(selectedSticker.id, { tintColor: opt.value })}
                              className={`w-6 h-6 sm:w-7 sm:h-7 rounded-md border transition-transform ${
                                active
                                  ? 'ring-2 ring-[#c49f70] ring-offset-2 ring-offset-[#120f0e] border-white/55'
                                  : 'border-white/30'
                              }`}
                              style={{ background: opt.previewBg }}
                            />
                          );
                        })}
                        <input
                          type="color"
                          value={selectedSticker.tintColor === 'original' ? '#FFFFFF' : selectedSticker.tintColor}
                          onChange={(e) => updateSticker(selectedSticker.id, { tintColor: e.target.value })}
                          aria-label="Màu tem tùy chỉnh"
                          className="w-6 h-6 sm:w-7 sm:h-7 rounded cursor-pointer bg-transparent border-0 p-0"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDragSignatureLock(!dragSignatureLock)}
                      className={`w-full py-2.5 px-3 rounded-lg border text-left transition-colors flex items-center justify-between gap-2 ${
                        dragSignatureLock
                          ? 'border-[#c49f70] bg-[#c49f70]/18 text-[#c49f70]'
                          : 'border-[#e4d6cd]/22 bg-[#1a1411] text-[#e4d6cd] hover:border-[#c49f70]/65'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 text-[12px] sm:text-[13px] font-medium min-w-0">
                        <Move className="w-4 h-4 shrink-0 text-[#c49f70]" strokeWidth={1.85} />
                        <span className="truncate">
                          {dragSignatureLock
                            ? `Khóa xoay · Kéo trên ${currentBodyLabel}`
                            : 'Chạm & kéo trực tiếp họa tiết trên xe 3D'}
                        </span>
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold shrink-0 ${
                          dragSignatureLock ? 'bg-[#c49f70] text-[#231815]' : 'bg-white/12 text-[#e4d6cd]'
                        }`}
                      >
                        {dragSignatureLock ? 'Đang bật' : 'Tự động'}
                      </span>
                    </button>

                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-semibold text-white">Vị trí &amp; Kích thước</span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            updateSticker(selectedSticker.id, {
                              rot: selectedSticker.rot > 0 ? selectedSticker.rot - 180 : selectedSticker.rot + 180,
                            })
                          }
                          className="text-[#e4d6cd]/90 hover:text-[#c49f70] font-medium inline-flex items-center gap-1"
                        >
                          <FlipHorizontal2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                          <span>Xoay 180°</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSticker(selectedSticker.id, { x: 0, y: 0, scale: 1, rot: 0 })}
                          className="text-[#f37021] hover:underline font-medium inline-flex items-center gap-1"
                        >
                          <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.9} />
                          <span>Về giữa</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-x-3.5 sm:gap-x-4 gap-y-3">
                      <div className="min-w-0">
                        <div className="flex justify-between gap-1 text-[12px] sm:text-[13px] text-[#e4d6cd]/85 mb-1">
                          <span className="truncate">Trái / Phải</span>
                          <span className="text-[#c49f70] font-semibold tabular-nums shrink-0">{selectedSticker.x}</span>
                        </div>
                        <input
                          type="range"
                          min={-160}
                          max={160}
                          value={selectedSticker.x}
                          onChange={(e) => updateSticker(selectedSticker.id, { x: Number(e.target.value) })}
                          className="w-full"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex justify-between gap-1 text-[12px] sm:text-[13px] text-[#e4d6cd]/85 mb-1">
                          <span className="truncate">Lên / Xuống</span>
                          <span className="text-[#c49f70] font-semibold tabular-nums shrink-0">{selectedSticker.y}</span>
                        </div>
                        <input
                          type="range"
                          min={-150}
                          max={150}
                          value={selectedSticker.y}
                          onChange={(e) => updateSticker(selectedSticker.id, { y: Number(e.target.value) })}
                          className="w-full"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex justify-between gap-1 text-[12px] sm:text-[13px] text-[#e4d6cd]/85 mb-1">
                          <span className="truncate">Kích thước</span>
                          <span className="text-[#c49f70] font-semibold tabular-nums shrink-0">
                            {Math.round(selectedSticker.scale * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={35}
                          max={180}
                          value={Math.round(selectedSticker.scale * 100)}
                          onChange={(e) => updateSticker(selectedSticker.id, { scale: Number(e.target.value) / 100 })}
                          className="w-full"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex justify-between gap-1 text-[12px] sm:text-[13px] text-[#e4d6cd]/85 mb-1">
                          <span className="truncate">Góc xoay</span>
                          <span className="text-[#c49f70] font-semibold tabular-nums shrink-0">
                            {selectedSticker.rot}°
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          value={selectedSticker.rot}
                          onChange={(e) => updateSticker(selectedSticker.id, { rot: Number(e.target.value) })}
                          className="w-full"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
