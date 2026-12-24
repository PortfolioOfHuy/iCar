import type {
  CameraPose,
  CarPaintConfig,
  FinishType,
  ModelId,
  SignatureFont,
  SignaturePlacement,
  SignatureState,
  SignatureStroke,
} from './types';
import { findColorNameByHex } from './paints';

export function encodeStrokesCompact(strokes: SignatureStroke[]): string {
  if (!strokes || strokes.length === 0) return '';
  const segs: string[] = [];
  strokes.slice(0, 12).forEach((st) => {
    if (!st.points || st.points.length < 2) return;
    const step = Math.max(1, Math.floor(st.points.length / 22));
    const pts: string[] = [];
    for (let i = 0; i < st.points.length; i += step) {
      pts.push(`${Math.round(st.points[i].x)}.${Math.round(st.points[i].y)}`);
    }
    const last = st.points[st.points.length - 1];
    const lastStr = `${Math.round(last.x)}.${Math.round(last.y)}`;
    if (pts[pts.length - 1] !== lastStr) pts.push(lastStr);
    segs.push(pts.join('_'));
  });
  return segs.join('~');
}

export function decodeStrokesCompact(raw: string, color: string, width: number): SignatureStroke[] {
  if (!raw) return [];
  return raw
    .split('~')
    .map((seg) => {
      const points = seg
        .split('_')
        .map((pair) => {
          const [x, y] = pair.split('.').map(Number);
          return { x: Number.isFinite(x) ? x : 0, y: Number.isFinite(y) ? y : 0 };
        })
        .filter((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y));
      return { color, width, points };
    })
    .filter((st) => st.points.length >= 2);
}

export interface EncodedDesignInput {
  model: ModelId;
  paint: CarPaintConfig;
  finish: FinishType;
  sig: SignatureState;
  camera?: CameraPose | null;
  peerId?: string;
  token?: string;
}

export function buildFallbackDesignHashParams(input: EncodedDesignInput): URLSearchParams {
  const p = new URLSearchParams();
  p.set('qr_dl', '1');
  if (input.peerId) p.set('p2p', input.peerId);
  if (input.token) p.set('tk', input.token);
  p.set('m', input.model);
  p.set('h', input.paint.hood.hex.replace('#', ''));
  p.set('d', input.paint.doors.hex.replace('#', ''));
  p.set('b', input.paint.body.hex.replace('#', ''));
  p.set('f', input.finish);

  if (input.camera) {
    const { pos, target } = input.camera;
    p.set(
      'cam',
      [
        pos[0].toFixed(2),
        pos[1].toFixed(2),
        pos[2].toFixed(2),
        target[0].toFixed(2),
        target[1].toFixed(2),
        target[2].toFixed(2),
      ].join(',')
    );
  }

  const s = input.sig;
  const activeLayer = s.zones?.[s.placement] || s;
  if (s.placement && s.placement !== 'hood') {
    p.set('sp', s.placement);
  }
  if (activeLayer.mode === 'type' && activeLayer.text.trim()) {
    p.set('sm', 't');
    p.set('st', activeLayer.text.trim().slice(0, 26));
    p.set('sf', activeLayer.fontFamily);
    p.set('sc', activeLayer.color.replace('#', ''));
    p.set('sw', String(activeLayer.width));
    p.set('sx', String(activeLayer.x));
    p.set('sy', String(activeLayer.y));
    p.set('ss', String(Math.round(activeLayer.scale * 100)));
    p.set('sr', String(activeLayer.rot));
  } else if (activeLayer.mode === 'draw' && activeLayer.strokes.length > 0) {
    const compact = encodeStrokesCompact(activeLayer.strokes);
    if (compact.length <= 700) {
      p.set('sm', 'd');
      p.set('sd', compact);
      p.set('sc', activeLayer.color.replace('#', ''));
      p.set('sw', String(activeLayer.width));
      p.set('sx', String(activeLayer.x));
      p.set('sy', String(activeLayer.y));
      p.set('ss', String(Math.round(activeLayer.scale * 100)));
      p.set('sr', String(activeLayer.rot));
    }
  }

  return p;
}

export interface DecodedDesignPayload {
  model: ModelId;
  paint?: Partial<CarPaintConfig>;
  finish?: FinishType;
  sig?: Partial<SignatureState>;
  camera?: CameraPose;
  peerId?: string;
  token?: string;
}

export function decodeDesignFromParams(params: URLSearchParams): DecodedDesignPayload | null {
  if (params.get('qr_dl') !== '1') return null;

  const model: ModelId = params.get('m') === 'V27' ? 'V27' : 'V23';
  const paint: Partial<CarPaintConfig> = {};

  const h = params.get('h');
  const d = params.get('d');
  const b = params.get('b');
  if (h) paint.hood = { hex: `#${h}`, name: findColorNameByHex(`#${h}`) };
  if (d) paint.doors = { hex: `#${d}`, name: findColorNameByHex(`#${d}`) };
  if (b) paint.body = { hex: `#${b}`, name: findColorNameByHex(`#${b}`) };

  const fRaw = params.get('f');
  const finish: FinishType | undefined =
    fRaw === 'metallic' || fRaw === 'satin' || fRaw === 'matte' ? fRaw : undefined;

  const sig: Partial<SignatureState> = {
    x: Number.parseInt(params.get('sx') || '0', 10) || 0,
    y: Number.parseInt(params.get('sy') || '0', 10) || 0,
    scale: (Number.parseInt(params.get('ss') || '100', 10) || 100) / 100,
    rot: Number.parseInt(params.get('sr') || '0', 10) || 0,
  };
  const sp = params.get('sp');
  if (sp === 'hood' || sp === 'doorLeft' || sp === 'doorRight' || sp === 'rear') {
    sig.placement = sp as SignaturePlacement;
  }
  const sc = params.get('sc');
  if (sc) sig.color = `#${sc}`;

  if (params.get('sm') === 'd' && params.get('sd')) {
    sig.mode = 'draw';
    sig.width = Number.parseInt(params.get('sw') || '5', 10) || 5;
    sig.strokes = decodeStrokesCompact(params.get('sd') || '', sig.color || '#FFFFFF', sig.width);
  } else if (params.get('st')) {
    sig.mode = 'type';
    sig.text = params.get('st') || '';
    const sw = Number.parseInt(params.get('sw') || '', 10);
    if (Number.isFinite(sw) && sw >= 2 && sw <= 12) sig.width = sw;
    const sf = params.get('sf');
    if (sf === 'Great Vibes' || sf === 'Alex Brush' || sf === 'Allura') {
      sig.fontFamily = sf as SignatureFont;
    }
  }

  let camera: CameraPose | undefined;
  const camStr = params.get('cam');
  if (camStr) {
    const nums = camStr.split(',').map(Number);
    if (nums.length === 6 && nums.every((n) => Number.isFinite(n))) {
      camera = {
        pos: [nums[0], nums[1], nums[2]],
        target: [nums[3], nums[4], nums[5]],
      };
    }
  }

  return {
    model,
    paint,
    finish,
    sig,
    camera,
    peerId: params.get('p2p') || undefined,
    token: params.get('tk') || undefined,
  };
}
