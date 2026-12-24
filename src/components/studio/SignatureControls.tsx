import { useCallback, useEffect, useRef } from 'react';
import {
  Car,
  Eye,
  FlipHorizontal2,
  Move,
  PanelLeft,
  PanelRight,
  PenTool,
  RotateCcw,
  Shield,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { SIGNATURE_QUICK_COLORS } from '../../domain/paints';
import { SIGNATURE_PLACEMENT_LABELS } from '../../domain/cameras';
import type { SignatureFont, SignaturePlacement, SignatureState, SignatureStroke } from '../../domain/types';

interface SignatureControlsProps {
  onFocusPlacementCamera: () => void;
  onSelectPlacement: (placement: SignaturePlacement) => void;
  onLiveSignatureChange: (sig: SignatureState) => void;
}

const FONT_OPTIONS: Array<{ name: SignatureFont; className: string }> = [
  { name: 'Great Vibes', className: 'font-sig-1 text-2xl' },
  { name: 'Alex Brush', className: 'font-sig-2 text-2xl' },
  { name: 'Allura', className: 'font-sig-3 text-[26px]' },
];

const BRUSH_PRESETS = [
  { label: 'Mảnh', value: 3 },
  { label: 'Vừa', value: 6 },
  { label: 'Đậm', value: 10 },
];

const PLACEMENT_ITEMS: Array<{ id: SignaturePlacement; label: string; Icon: typeof Shield }> = [
  { id: 'hood', label: 'Nắp Capo', Icon: Shield },
  { id: 'doorLeft', label: 'Cửa Trái', Icon: PanelLeft },
  { id: 'doorRight', label: 'Cửa Phải', Icon: PanelRight },
  { id: 'rear', label: 'Cốp Sau', Icon: Car },
];

function isDarkInkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 95;
}

export function SignatureControls({
  onFocusPlacementCamera,
  onSelectPlacement,
  onLiveSignatureChange,
}: SignatureControlsProps) {
  const sig = useStudioStore((s) => s.sig);
  const dragSignatureLock = useStudioStore((s) => s.dragSignatureLock);
  const setDragSignatureLock = useStudioStore((s) => s.setDragSignatureLock);
  const setSigMode = useStudioStore((s) => s.setSigMode);
  const setSigText = useStudioStore((s) => s.setSigText);
  const setSigFont = useStudioStore((s) => s.setSigFont);
  const setSigColor = useStudioStore((s) => s.setSigColor);
  const setSigWidth = useStudioStore((s) => s.setSigWidth);
  const setSigTransform = useStudioStore((s) => s.setSigTransform);
  const flipSig180 = useStudioStore((s) => s.flipSig180);
  const resetSigTransform = useStudioStore((s) => s.resetSigTransform);
  const setSigStrokes = useStudioStore((s) => s.setSigStrokes);
  const undoSigStroke = useStudioStore((s) => s.undoSigStroke);
  const clearSignature = useStudioStore((s) => s.clearSignature);
  const clearAllSignatureZones = useStudioStore((s) => s.clearAllSignatureZones);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const strokesRef = useRef<SignatureStroke[]>(sig.strokes);
  const activeStrokeRef = useRef<SignatureStroke | null>(null);

  const redrawPadCanvas = useCallback((strokes: SignatureStroke[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const st of strokes) {
      if (st.points.length < 2) continue;
      ctx.beginPath();
      ctx.strokeStyle = st.color;
      ctx.lineWidth = st.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.moveTo(st.points[0].x, st.points[0].y);
      for (let i = 1; i < st.points.length - 1; i++) {
        const midX = (st.points[i].x + st.points[i + 1].x) * 0.5;
        const midY = (st.points[i].y + st.points[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(st.points[i].x, st.points[i].y, midX, midY);
      }
      const last = st.points[st.points.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
  }, []);

  useEffect(() => {
    strokesRef.current = sig.strokes;
    redrawPadCanvas(sig.strokes);
  }, [sig.placement, sig.strokes, sig.color, redrawPadCanvas]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * canvas.width) / r.width,
      y: ((e.clientY - r.top) * canvas.height) / r.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;

    const pt = getCanvasPoint(e);
    const stroke: SignatureStroke = {
      color: sig.color,
      width: sig.width,
      points: [pt],
    };
    activeStrokeRef.current = stroke;
    strokesRef.current = [...strokesRef.current, stroke];
    redrawPadCanvas(strokesRef.current);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !activeStrokeRef.current) return;
    e.preventDefault();
    const pt = getCanvasPoint(e);
    const pts = activeStrokeRef.current.points;
    const prev = pts[pts.length - 1];
    if (prev && Math.hypot(pt.x - prev.x, pt.y - prev.y) < 1.5) return;

    pts.push(pt);
    redrawPadCanvas(strokesRef.current);
    onLiveSignatureChange({ ...sig, strokes: strokesRef.current });
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    activeStrokeRef.current = null;
    setSigStrokes(strokesRef.current.map((s) => ({ ...s, points: [...s.points] })));
  };

  const hasOwnSig = (layer?: { mode: string; text: string; strokes: unknown[] }) =>
    Boolean(layer && ((layer.mode === 'type' && layer.text.trim().length > 0) || (layer.mode === 'draw' && layer.strokes.length > 0)));
  const previewText = sig.text.trim() || 'iCAUR';
  const useLightPad = isDarkInkHex(sig.color);
  const currentPlacementLabel = SIGNATURE_PLACEMENT_LABELS[sig.placement || 'hood'].label;
  const hasContent = hasOwnSig(sig);
  const activeZonesCount = PLACEMENT_ITEMS.filter(({ id }) => hasOwnSig(sig.zones?.[id])).length;

  return (
    <div id="paneSign" className="px-3.5 sm:px-7 lg:px-8 py-4 sm:py-6 space-y-5">
      {/* 1. Vị trí đặt chữ / hình vẽ trên xe (độc lập đồng thời cả 4 vùng) */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="text-[13px] sm:text-[13.5px] font-semibold text-white">
            Vị trí đặt ({activeZonesCount}/4 vùng)
          </span>
          {activeZonesCount > 1 ? (
            <button
              type="button"
              onClick={() => clearAllSignatureZones(false)}
              className="text-[12px] text-[#f87171] hover:underline font-medium shrink-0"
            >
              Xóa cả {activeZonesCount} vùng
            </button>
          ) : (
            <span className="text-[12px] sm:text-[12.5px] text-[#c49f70] font-medium shrink-0">
              Đặt riêng từng vùng
            </span>
          )}
        </div>

        <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
          {PLACEMENT_ITEMS.map(({ id, label, Icon }) => {
            const active = (sig.placement || 'hood') === id;
            const zoneFilled = hasOwnSig(sig.zones?.[id]);
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectPlacement(id)}
                className={`relative py-2.5 px-1 sm:px-1.5 rounded-lg border text-center transition-colors flex flex-col items-center gap-1 sm:gap-1.5 min-w-0 ${
                  active
                    ? 'border-[#c49f70] bg-[#c49f70]/18 text-[#c49f70]'
                    : zoneFilled
                      ? 'border-[#f37021]/60 bg-[#1a1411] text-white hover:border-[#c49f70]'
                      : 'border-[#e4d6cd]/20 bg-[#1a1411] text-[#e4d6cd]/85 hover:border-[#c49f70]/60 hover:text-white'
                }`}
              >
                {zoneFilled && (
                  <span
                    className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#f37021]"
                    title={`${label} đang có chữ / hình vẽ`}
                    aria-hidden="true"
                  />
                )}
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                <span className="text-[11px] sm:text-[12px] font-semibold leading-tight truncate max-w-full">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Mode Switch + Focus Current Surface */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex border border-[#e4d6cd]/22 rounded-lg overflow-hidden bg-[#1a1411]">
          <button
            type="button"
            onClick={() => setSigMode('draw')}
            className={`h-[38px] sm:h-[40px] px-3 sm:px-4 text-[12px] sm:text-[13px] font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
              sig.mode === 'draw'
                ? 'bg-[#c49f70] text-[#231815]'
                : 'text-[#e4d6cd]/85 hover:text-white'
            }`}
          >
            <PenTool className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.8} />
            <span>Vẽ tự do</span>
          </button>
          <button
            type="button"
            onClick={() => setSigMode('type')}
            className={`h-[38px] sm:h-[40px] px-3 sm:px-4 text-[12px] sm:text-[13px] font-semibold border-l border-[#e4d6cd]/18 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
              sig.mode === 'type'
                ? 'bg-[#c49f70] text-[#231815]'
                : 'text-[#e4d6cd]/85 hover:text-white'
            }`}
          >
            <Type className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.8} />
            <span>Nhập chữ</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onFocusPlacementCamera}
          title={`Soi cận ${currentPlacementLabel}`}
          className="h-[38px] sm:h-[40px] px-3 sm:px-3.5 rounded-lg border border-[#c49f70]/55 hover:bg-[#c49f70] hover:text-[#231815] text-[12px] sm:text-[13px] font-medium text-[#c49f70] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={1.8} />
          <span>Soi gần</span>
        </button>
      </div>

      {/* 3. Draw Pad or Type Input */}
      {sig.mode === 'draw' ? (
        <div className="space-y-2.5">
          <div className="relative rounded-lg overflow-hidden border border-[#e4d6cd]/25">
            <canvas
              ref={canvasRef}
              id="sigPadCanvas"
              width={480}
              height={165}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`${useLightPad ? 'sig-pad-light' : 'sig-pad-dark'} w-full h-[148px] sm:h-[164px] block`}
            />
            {sig.strokes.length === 0 && !drawingRef.current && (
              <div
                className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-[13px] px-4 text-center ${
                  useLightPad ? 'text-[#231815]/85' : 'text-[#e4d6cd]/75'
                }`}
              >
                <PenTool className="w-5 h-5 mb-1.5 opacity-85" strokeWidth={1.8} />
                <span>Ký hoặc vẽ trực tiếp tại đây để hiển thị lên {currentPlacementLabel}</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={undoSigStroke}
              disabled={sig.strokes.length === 0}
              className="h-[38px] px-3.5 rounded-lg border border-[#e4d6cd]/22 bg-[#1a1411] hover:border-[#c49f70] hover:text-white disabled:opacity-35 text-[13px] font-medium text-[#e4d6cd] inline-flex items-center gap-1.5 transition-colors"
            >
              <Undo2 className="w-4 h-4" strokeWidth={1.8} />
              <span>Hoàn tác</span>
            </button>

            <button
              type="button"
              onClick={() => clearSignature(false)}
              disabled={sig.strokes.length === 0}
              className="h-[38px] px-3.5 rounded-lg border border-[#e4d6cd]/22 bg-[#1a1411] hover:border-[#f87171] hover:text-[#f87171] disabled:opacity-35 text-[13px] font-medium text-[#e4d6cd]/85 inline-flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-4 h-4" strokeWidth={1.8} />
              <span>Xóa tất cả</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <input
            type="text"
            maxLength={26}
            value={sig.text}
            onChange={(e) => setSigText(e.target.value)}
            placeholder="Nhập tên hoặc chữ ký (tối đa 26 ký tự)..."
            className="w-full h-[46px] px-4 rounded-lg bg-[#1a1411] border border-[#e4d6cd]/25 focus:border-[#c49f70] focus:outline-none text-[16px] sm:text-[14px] text-white placeholder:text-[#e4d6cd]/55"
          />
          <div className="grid grid-cols-3 gap-2">
            {FONT_OPTIONS.map((f) => {
              const active = sig.fontFamily === f.name;
              const previewStroke = sig.width > 2 ? `${((sig.width - 2) * 0.08).toFixed(2)}px currentColor` : undefined;
              return (
                <button
                  key={f.name}
                  type="button"
                  onClick={() => setSigFont(f.name)}
                  style={previewStroke ? { WebkitTextStroke: previewStroke } : undefined}
                  className={`h-[48px] px-2 rounded-lg border truncate transition-colors ${f.className} ${
                    active
                      ? 'border-[#c49f70] bg-[#c49f70]/16 text-[#c49f70]'
                      : 'border-[#e4d6cd]/22 bg-[#1a1411] text-[#e4d6cd] hover:border-[#c49f70]/60'
                  }`}
                >
                  {previewText}
                </button>
              );
            })}
          </div>
          {sig.text && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => clearSignature(false)}
                className="text-[13px] text-[#f87171] hover:underline font-medium inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                <span>Xóa chữ trên {currentPlacementLabel}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* 4. Ink Color & Brush Size */}
      <div className="pt-4 border-t border-[#e4d6cd]/15 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <span className="text-[13px] sm:text-[13.5px] font-semibold text-white">Màu mực</span>
          <div className="flex items-center gap-2 sm:gap-2.5">
            {SIGNATURE_QUICK_COLORS.map((c) => {
              const active = sig.color.toLowerCase() === c.hex.toLowerCase();
              return (
                <button
                  key={c.hex}
                  type="button"
                  title={c.label}
                  aria-label={c.label}
                  onClick={() => setSigColor(c.hex)}
                  className={`w-6 h-6 sm:w-7 sm:h-7 rounded-md border transition-transform ${
                    active ? 'ring-2 ring-[#c49f70] ring-offset-2 ring-offset-[#120f0e] border-white/45' : 'border-white/30'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              );
            })}
            <input
              type="color"
              value={sig.color}
              onChange={(e) => setSigColor(e.target.value)}
              aria-label="Màu mực tùy chỉnh"
              className="w-6 h-6 sm:w-7 sm:h-7 rounded cursor-pointer bg-transparent border-0 p-0"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-y-2 text-[13px] sm:text-[13.5px]">
            <span className="font-semibold text-white">
              {sig.mode === 'draw' ? 'Nét bút vẽ' : 'Nét bút chữ'}
            </span>
            <div className="flex items-center gap-1 sm:gap-1.5">
              {BRUSH_PRESETS.map((bp) => (
                <button
                  key={bp.label}
                  type="button"
                  onClick={() => setSigWidth(bp.value)}
                  className={`px-2 sm:px-2.5 py-1 rounded text-[11.5px] sm:text-[12px] font-medium border transition-colors ${
                    sig.width === bp.value
                      ? 'bg-[#c49f70] text-[#231815] border-[#c49f70] font-semibold'
                      : 'bg-[#1a1411] text-[#e4d6cd]/85 border-[#e4d6cd]/22 hover:border-[#c49f70]/65'
                  }`}
                >
                  {bp.label}
                </button>
              ))}
              <span className="text-[12px] sm:text-[12.5px] text-[#c49f70] font-medium tabular-nums ml-1">{sig.width}px</span>
            </div>
          </div>
          <input
            type="range"
            min={2}
            max={12}
            value={sig.width}
            onChange={(e) => setSigWidth(Number(e.target.value))}
            aria-label={sig.mode === 'draw' ? 'Nét bút vẽ' : 'Nét bút chữ'}
            className="w-full"
          />
        </div>
      </div>

      {/* 5. Direct 3D Drag Toggle + Fine Position & Transform Controls */}
      <div className="pt-4 border-t border-[#e4d6cd]/15 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] sm:text-[13.5px] font-semibold text-white">Vị trí &amp; Kích thước</span>
          <div className="flex items-center gap-3 text-[12px] sm:text-[12.5px]">
            <button
              type="button"
              onClick={flipSig180}
              className="text-[#e4d6cd]/90 hover:text-[#c49f70] font-medium inline-flex items-center gap-1"
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span>Xoay 180°</span>
            </button>
            <button
              type="button"
              onClick={resetSigTransform}
              className="text-[#f37021] hover:underline font-medium inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.9} />
              <span>Về giữa</span>
            </button>
          </div>
        </div>

        {/* Direct 3D Drag Mode Control */}
        <button
          type="button"
          onClick={() => setDragSignatureLock(!dragSignatureLock)}
          disabled={!hasContent}
          className={`w-full py-2.5 sm:py-3 px-3 sm:px-3.5 rounded-lg border text-left transition-colors flex items-center justify-between gap-2 disabled:opacity-45 ${
            dragSignatureLock
              ? 'border-[#c49f70] bg-[#c49f70]/18 text-[#c49f70]'
              : 'border-[#e4d6cd]/22 bg-[#1a1411] text-[#e4d6cd] hover:border-[#c49f70]/65'
          }`}
        >
          <span className="inline-flex items-center gap-2 text-[12px] sm:text-[13px] font-medium min-w-0">
            <Move className="w-4 h-4 shrink-0 text-[#c49f70]" strokeWidth={1.85} />
            <span className="truncate">
              {dragSignatureLock
                ? `Khóa xoay · Kéo trên ${currentPlacementLabel}`
                : 'Kéo thả trực tiếp trên mặt 3D'}
            </span>
          </span>
          <span
            className={`px-2 sm:px-2.5 py-0.5 rounded text-[11px] sm:text-[11.5px] font-semibold shrink-0 ${
              dragSignatureLock ? 'bg-[#c49f70] text-[#231815]' : 'bg-white/12 text-[#e4d6cd]'
            }`}
          >
            {dragSignatureLock ? 'Đang bật' : 'Tự động'}
          </span>
        </button>

        <div className="grid grid-cols-2 gap-x-3.5 sm:gap-x-4 gap-y-3.5">
          <div className="min-w-0">
            <div className="flex justify-between gap-1 text-[12px] sm:text-[13px] text-[#e4d6cd]/85 mb-1">
              <span className="truncate">Trái / Phải</span>
              <span className="text-[#c49f70] font-semibold tabular-nums shrink-0">{sig.x}</span>
            </div>
            <input
              type="range"
              min={-160}
              max={160}
              value={sig.x}
              onChange={(e) => setSigTransform({ x: Number(e.target.value) })}
              className="w-full"
            />
          </div>
          <div className="min-w-0">
            <div className="flex justify-between gap-1 text-[12px] sm:text-[13px] text-[#e4d6cd]/85 mb-1">
              <span className="truncate">Lên / Xuống</span>
              <span className="text-[#c49f70] font-semibold tabular-nums shrink-0">{sig.y}</span>
            </div>
            <input
              type="range"
              min={-150}
              max={150}
              value={sig.y}
              onChange={(e) => setSigTransform({ y: Number(e.target.value) })}
              className="w-full"
            />
          </div>
          <div className="min-w-0">
            <div className="flex justify-between gap-1 text-[12px] sm:text-[13px] text-[#e4d6cd]/85 mb-1">
              <span className="truncate">Kích thước</span>
              <span className="text-[#c49f70] font-semibold tabular-nums shrink-0">{Math.round(sig.scale * 100)}%</span>
            </div>
            <input
              type="range"
              min={40}
              max={180}
              value={Math.round(sig.scale * 100)}
              onChange={(e) => setSigTransform({ scale: Number(e.target.value) / 100 })}
              className="w-full"
            />
          </div>
          <div className="min-w-0">
            <div className="flex justify-between gap-1 text-[12px] sm:text-[13px] text-[#e4d6cd]/85 mb-1">
              <span className="truncate">Góc xoay</span>
              <span className="text-[#c49f70] font-semibold tabular-nums shrink-0">{sig.rot}°</span>
            </div>
            <input
              type="range"
              min={-180}
              max={180}
              value={sig.rot}
              onChange={(e) => setSigTransform({ rot: Number(e.target.value) })}
              className="w-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
