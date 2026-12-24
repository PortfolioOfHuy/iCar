import type { ModelId } from './types';

export interface VehicleHighlightStat {
  value: string;
  unit: string;
  label: string;
}

export interface VehicleMeta {
  id: ModelId;
  trim: string;
  subtitle: string;
  badgeTag: string;
  heroImageUrl: string;
  logoImageUrl: string;
  realLengthMeters: number;
  stats: VehicleHighlightStat[];
}

export const VEHICLE_CATALOG: Record<ModelId, VehicleMeta> = {
  V23: {
    id: 'V23',
    trim: 'Supreme iAWD',
    subtitle: 'SUV thuần điện · Mô hình 3D CAD Custom Màu Đa Vùng',
    badgeTag: 'iCAUR V23 · 3D CAD GLB',
    heroImageUrl: 'https://icaur.vn/api/media/file/v23l_hero-1920x1281.webp',
    logoImageUrl: 'https://icaur.vn/api/media/file/logo_v23.webp',
    realLengthMeters: 4.32,
    stats: [
      { value: '335', unit: 'kW', label: 'Công suất' },
      { value: '490', unit: 'N·m', label: 'Mô-men xoắn' },
      { value: '80,16', unit: 'kWh', label: 'Pin CATL' },
      { value: '4.220', unit: 'mm', label: 'Chiều dài' },
    ],
  },
  V27: {
    id: 'V27',
    trim: 'Heritage iAWD',
    subtitle: 'SUV REEV dẫn động điện · Mô hình 3D CAD Custom Màu Đa Vùng',
    badgeTag: 'iCAUR V27 · 3D CAD GLB',
    heroImageUrl: 'https://icaur.vn/api/media/file/hero_DesertBronze_o-13-1920x1080.webp',
    logoImageUrl: 'https://icaur.vn/api/media/file/logo_v27.webp',
    realLengthMeters: 5.05,
    stats: [
      { value: '335', unit: 'kW', label: 'Công suất' },
      { value: '505', unit: 'N·m', label: 'Mô-men xoắn' },
      { value: '600', unit: 'mm', label: 'Lội nước' },
      { value: '5.055', unit: 'mm', label: 'Chiều dài' },
    ],
  },
};

export interface SpecComparisonRow {
  category: string;
  v23: string;
  v27: string;
  emphasize?: boolean;
}

export const SPEC_COMPARISON_ROWS: SpecComparisonRow[] = [
  {
    category: 'Định vị & Truyền động',
    v23: 'Boxy Lifestyle EV · Thuần điện (BEV) iAWD',
    v27: 'All-round Hybrid SUV · Điện tăng phạm vi (REEV) iAWD',
    emphasize: true,
  },
  {
    category: 'Kích thước Dài x Rộng x Cao (mm)',
    v23: '4.220 x 1.915 x 1.845 (Chiều dài cơ sở 2.735)',
    v27: '5.055 x 1.976 x 1.894 (Chiều dài cơ sở 2.910)',
  },
  {
    category: 'Công suất & Mô-men xoắn',
    v23: '335 kW · 490 N·m (0–100 km/h: 4,5 giây)',
    v27: '335 kW · 505 N·m (0–100 km/h: 6,0 giây)',
  },
  {
    category: 'Pin & Phạm vi di chuyển',
    v23: 'CATL 80,16 kWh · CLTC 501 km',
    v27: 'CATL 34,31 kWh · Tổng phạm vi kết hợp NEDC 1.000 km',
  },
  {
    category: 'Khoảng sáng gầm & Lội nước',
    v23: '210 mm · Lội nước 600 mm · Mâm 265/45 R21',
    v27: '224 mm · Lội nước 600 mm · Mâm 265/45 R21 + Lốp dự phòng sau',
  },
];
