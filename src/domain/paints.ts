import type { CarPaintConfig, FinishType, ModelId, PaintZone } from './types';

export interface PaletteItem {
  id: string;
  name: string;
  shortLabel: string;
  hex: string;
}

/**
 * Bảng 10 màu sơn tiêu chuẩn hãng trích xuất 1:1 từ Ver 23
 */
export const ICAUR_PAINT_PALETTE: PaletteItem[] = [
  { id: 'cam', name: 'Cam iCAUR V23', shortLabel: 'Cam iCAUR', hex: '#E06A1B' },
  { id: 'vang-cat', name: 'Vàng cát V27', shortLabel: 'Vàng cát', hex: '#C8AB7E' },
  { id: 'xanh-reu', name: 'Xanh rêu V27', shortLabel: 'Xanh rêu', hex: '#3D4A3B' },
  { id: 'xanh-la', name: 'Xanh lá Emerald', shortLabel: 'Xanh lá', hex: '#2E6F40' },
  { id: 'xanh-v23', name: 'Xanh Olive V23', shortLabel: 'Xanh Olive', hex: '#60644F' },
  { id: 'do', name: 'Đỏ Crimson', shortLabel: 'Đỏ Crimson', hex: '#C81D25' },
  { id: 'vang-nau', name: 'Vàng nâu Amber', shortLabel: 'Vàng nâu', hex: '#9C6B30' },
  { id: 'trang', name: 'Trắng Pearl', shortLabel: 'Trắng Pearl', hex: '#E6E7E8' },
  { id: 'bac', name: 'Bạc Metallic', shortLabel: 'Bạc Metallic', hex: '#B8BEC4' },
  { id: 'den', name: 'Đen Onyx', shortLabel: 'Đen Onyx', hex: '#1D1F22' },
];

export const SIGNATURE_QUICK_COLORS = [
  { hex: '#FFFFFF', label: 'Trắng' },
  { hex: '#c49f70', label: 'Vàng Gold iCAUR' },
  { hex: '#f37021', label: 'Cam iCAUR' },
  { hex: '#111111', label: 'Đen' },
  { hex: '#C81D25', label: 'Đỏ Crimson' },
] as const;

export const PAINT_ZONE_LABELS: Record<PaintZone, { title: string; subtitle: string }> = {
  hood: { title: 'Nắp Capo', subtitle: 'Mặt trước' },
  doors: { title: 'Cửa Xe', subtitle: '4 Cửa & Cốp' },
  body: { title: 'Thân Xe', subtitle: 'Khung & Mui' },
};

export interface PbrFinishParams {
  id: FinishType;
  label: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  envMapIntensity: number;
}

export const FINISH_PRESETS: Record<FinishType, PbrFinishParams> = {
  metallic: {
    id: 'metallic',
    label: 'Bóng Metallic',
    metalness: 0.16,
    roughness: 0.14,
    clearcoat: 0.92,
    clearcoatRoughness: 0.025,
    envMapIntensity: 1.02,
  },
  satin: {
    id: 'satin',
    label: 'Bán bóng Satin',
    metalness: 0.14,
    roughness: 0.3,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
    envMapIntensity: 0.92,
  },
  matte: {
    id: 'matte',
    label: 'Nhám Matte',
    metalness: 0.08,
    roughness: 0.54,
    clearcoat: 0.05,
    clearcoatRoughness: 0.4,
    envMapIntensity: 0.82,
  },
};

export function createDefaultCarPaint(model: ModelId): CarPaintConfig {
  if (model === 'V27') {
    return {
      hood: { hex: '#C8AB7E', name: 'Vàng cát V27' },
      doors: { hex: '#C8AB7E', name: 'Vàng cát V27' },
      body: { hex: '#C8AB7E', name: 'Vàng cát V27' },
    };
  }
  return {
    hood: { hex: '#E06A1B', name: 'Cam iCAUR V23' },
    doors: { hex: '#E06A1B', name: 'Cam iCAUR V23' },
    body: { hex: '#E06A1B', name: 'Cam iCAUR V23' },
  };
}

export function findColorNameByHex(hex: string): string {
  const norm = hex.toLowerCase();
  const match = ICAUR_PAINT_PALETTE.find((p) => p.hex.toLowerCase() === norm);
  return match ? match.name : `Tùy chọn (${hex.toUpperCase()})`;
}
