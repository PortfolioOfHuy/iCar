import type {
  ChristmasRoofPropId,
  ChristmasStickerId,
  PlacedRoofProp,
  PlacedSticker,
  SignaturePlacement,
} from './types';

export interface ChristmasRoofPropMeta {
  id: ChristmasRoofPropId;
  label: string;
  shortLabel: string;
  description: string;
  defaultScale: number;
  /** Nếu true (như dây đèn viền nóc, sừng tuần lộc đối xứng): nhấn sẽ bật/tắt gọn 1 bộ duy nhất */
  singleton?: boolean;
}

export const CHRISTMAS_ROOF_PROP_CATALOG: ChristmasRoofPropMeta[] = [
  {
    id: 'tree3d',
    label: 'Cây thông Noel 3D',
    shortLabel: 'Cây thông 3D',
    description: 'Cây thông 4 tầng kèm quả châu & ngôi sao phát sáng trên nóc',
    defaultScale: 1.0,
  },
  {
    id: 'gifts3d',
    label: 'Bộ Hộp quà 3D',
    shortLabel: 'Hộp quà 3D',
    description: '3 hộp quà đỏ · xanh · vàng buộc nơ nổi khối xếp trên nóc',
    defaultScale: 1.0,
  },
  {
    id: 'antlers3d',
    label: 'Sừng Tuần lộc 3D',
    shortLabel: 'Sừng Tuần lộc',
    description: 'Cặp sừng tuần lộc gắn 2 bên nóc kèm chuông vàng Giáng sinh',
    defaultScale: 1.0,
    singleton: true,
  },
  {
    id: 'santa_hat3d',
    label: 'Mũ Ông già Noel 3D',
    shortLabel: 'Mũ Noel 3D',
    description: 'Mũ nhung đỏ viền bông trắng nổi khối trên nóc xe',
    defaultScale: 1.0,
  },
  {
    id: 'snowman3d',
    label: 'Người tuyết 3D',
    shortLabel: 'Người tuyết 3D',
    description: 'Người tuyết đội mũ chóp, khăn choàng đỏ ngồi trên nóc',
    defaultScale: 1.0,
  },
  {
    id: 'wreath3d',
    label: 'Nguyệt quế & Chuông 3D',
    shortLabel: 'Nguyệt quế 3D',
    description: 'Vòng thông kết nơ đỏ & chuông vàng 3D dựng trên nóc',
    defaultScale: 1.0,
  },
  {
    id: 'lights3d',
    label: 'Dây đèn viền nóc 3D',
    shortLabel: 'Dây đèn 3D',
    description: '36 bóng đèn lễ hội phát sáng giăng quanh toàn bộ viền nóc xe',
    defaultScale: 1.0,
    singleton: true,
  },
];

export interface ChristmasStickerMeta {
  id: ChristmasStickerId;
  label: string;
  shortLabel: string;
  defaultScale: number;
}

export const CHRISTMAS_STICKER_CATALOG: ChristmasStickerMeta[] = [
  { id: 'tree', label: 'Cây thông Noel', shortLabel: 'Cây thông', defaultScale: 1.05 },
  { id: 'snowflake', label: 'Bông tuyết pha lê', shortLabel: 'Bông tuyết', defaultScale: 0.92 },
  { id: 'santa_hat', label: 'Mũ Ông già Noel', shortLabel: 'Mũ Noel', defaultScale: 0.98 },
  { id: 'reindeer', label: 'Tuần lộc mũi đỏ', shortLabel: 'Tuần lộc', defaultScale: 1.05 },
  { id: 'gift', label: 'Hộp quà Giáng sinh', shortLabel: 'Hộp quà', defaultScale: 0.95 },
  { id: 'wreath', label: 'Vòng nguyệt quế', shortLabel: 'Nguyệt quế', defaultScale: 1.05 },
  { id: 'bell', label: 'Chuông vàng Noel', shortLabel: 'Chuông vàng', defaultScale: 0.95 },
  { id: 'candy_cane', label: 'Kẹo gậy Noel', shortLabel: 'Kẹo gậy', defaultScale: 0.95 },
  { id: 'snowman', label: 'Người tuyết', shortLabel: 'Người tuyết', defaultScale: 1.0 },
  { id: 'star', label: 'Ngôi sao Giáng sinh', shortLabel: 'Ngôi sao', defaultScale: 0.92 },
  { id: 'holly', label: 'Lá nhựa ruồi & Quả đỏ', shortLabel: 'Nhựa ruồi', defaultScale: 0.95 },
  { id: 'merry_badge', label: 'Tem Merry Christmas', shortLabel: 'Merry Xmas', defaultScale: 1.15 },
];

export const CHRISTMAS_TINT_OPTIONS: Array<{ value: 'original' | string; label: string; previewBg: string }> = [
  { value: 'original', label: 'Màu lễ hội gốc', previewBg: 'conic-gradient(#DC2626 0 120deg, #16A34A 120deg 240deg, #F59E0B 240deg 360deg)' },
  { value: '#FFFFFF', label: 'Trắng tuyết', previewBg: '#FFFFFF' },
  { value: '#E5C07B', label: 'Vàng Gold', previewBg: '#E5C07B' },
  { value: '#EF4444', label: 'Đỏ Noel', previewBg: '#EF4444' },
  { value: '#22C55E', label: 'Xanh thông', previewBg: '#22C55E' },
  { value: '#141414', label: 'Đen bóng', previewBg: '#141414' },
];

export interface ChristmasComboPreset {
  id: string;
  label: string;
  description: string;
  zones: Partial<Record<SignaturePlacement, Array<Omit<PlacedSticker, 'id'>>>>;
  roofProps: Array<Omit<PlacedRoofProp, 'id'>>;
}

export const CHRISTMAS_COMBO_PRESETS: ChristmasComboPreset[] = [
  {
    id: 'classic_festive',
    label: 'Combo Noel Đỏ Vàng',
    description: 'Cây thông, Hộp quà & Đèn 3D trên nóc · Nguyệt quế & Tuần lộc quanh thân xe',
    roofProps: [
      { propId: 'lights3d', x: 0, z: 0, scale: 1.0, rot: 0 },
      { propId: 'tree3d', x: -24, z: -8, scale: 1.05, rot: 0 },
      { propId: 'gifts3d', x: 34, z: -12, scale: 1.0, rot: -15 },
    ],
    zones: {
      hood: [
        { stickerId: 'wreath', tintColor: 'original', x: 0, y: 12, scale: 1.05, rot: 0 },
        { stickerId: 'snowflake', tintColor: '#FFFFFF', x: -82, y: -58, scale: 0.56, rot: 15 },
        { stickerId: 'snowflake', tintColor: '#FFFFFF', x: 82, y: -58, scale: 0.56, rot: -15 },
      ],
      doorLeft: [
        { stickerId: 'reindeer', tintColor: 'original', x: -64, y: 0, scale: 0.96, rot: 0 },
        { stickerId: 'merry_badge', tintColor: 'original', x: 32, y: 6, scale: 1.12, rot: 0 },
        { stickerId: 'snowflake', tintColor: '#FFFFFF', x: 118, y: 18, scale: 0.52, rot: 20 },
      ],
      doorRight: [
        { stickerId: 'reindeer', tintColor: 'original', x: 64, y: 0, scale: 0.96, rot: 0 },
        { stickerId: 'merry_badge', tintColor: 'original', x: -32, y: 6, scale: 1.12, rot: 0 },
        { stickerId: 'snowflake', tintColor: '#FFFFFF', x: -118, y: 18, scale: 0.52, rot: -20 },
      ],
      rear: [
        { stickerId: 'bell', tintColor: 'original', x: 0, y: 12, scale: 0.92, rot: 0 },
      ],
    },
  },
  {
    id: 'winter_frost',
    label: 'Combo Tuyết Pha Lê',
    description: 'Người tuyết & Dây đèn 3D trên nóc · Bông tuyết ánh kim thanh lịch toàn xe',
    roofProps: [
      { propId: 'lights3d', x: 0, z: 0, scale: 1.0, rot: 0 },
      { propId: 'snowman3d', x: 0, z: -6, scale: 1.05, rot: 0 },
      { propId: 'antlers3d', x: 0, z: 26, scale: 1.0, rot: 0 },
    ],
    zones: {
      hood: [
        { stickerId: 'snowflake', tintColor: '#FFFFFF', x: 0, y: 0, scale: 1.18, rot: 0 },
        { stickerId: 'star', tintColor: '#E5C07B', x: -86, y: 58, scale: 0.52, rot: 0 },
        { stickerId: 'star', tintColor: '#E5C07B', x: 86, y: 58, scale: 0.52, rot: 0 },
      ],
      doorLeft: [
        { stickerId: 'snowflake', tintColor: '#FFFFFF', x: -82, y: 10, scale: 0.85, rot: 12 },
        { stickerId: 'tree', tintColor: 'original', x: 0, y: -4, scale: 0.92, rot: 0 },
        { stickerId: 'snowflake', tintColor: '#FFFFFF', x: 84, y: 16, scale: 0.68, rot: -18 },
      ],
      doorRight: [
        { stickerId: 'snowflake', tintColor: '#FFFFFF', x: -84, y: 16, scale: 0.68, rot: 18 },
        { stickerId: 'tree', tintColor: 'original', x: 0, y: -4, scale: 0.92, rot: 0 },
        { stickerId: 'snowflake', tintColor: '#FFFFFF', x: 82, y: 10, scale: 0.85, rot: -12 },
      ],
      rear: [
        { stickerId: 'snowflake', tintColor: '#FFFFFF', x: 0, y: 6, scale: 0.92, rot: 0 },
      ],
    },
  },
  {
    id: 'santa_party',
    label: 'Combo Ông Già Noel',
    description: 'Mũ Noel, Sừng tuần lộc & Hộp quà 3D trên nóc · Quà & Kẹo gậy quanh xe',
    roofProps: [
      { propId: 'santa_hat3d', x: 0, z: 18, scale: 1.12, rot: 0 },
      { propId: 'antlers3d', x: 0, z: 8, scale: 1.0, rot: 0 },
      { propId: 'gifts3d', x: 0, z: -42, scale: 1.05, rot: 8 },
    ],
    zones: {
      hood: [
        { stickerId: 'santa_hat', tintColor: 'original', x: 0, y: 36, scale: 1.05, rot: -8 },
        { stickerId: 'merry_badge', tintColor: 'original', x: 0, y: -64, scale: 1.08, rot: 0 },
      ],
      doorLeft: [
        { stickerId: 'snowman', tintColor: 'original', x: -72, y: -4, scale: 0.94, rot: 0 },
        { stickerId: 'gift', tintColor: 'original', x: 12, y: -12, scale: 0.86, rot: -6 },
        { stickerId: 'candy_cane', tintColor: 'original', x: 90, y: 4, scale: 0.92, rot: 12 },
      ],
      doorRight: [
        { stickerId: 'candy_cane', tintColor: 'original', x: -90, y: 4, scale: 0.92, rot: -12 },
        { stickerId: 'gift', tintColor: 'original', x: -12, y: -12, scale: 0.86, rot: 6 },
        { stickerId: 'snowman', tintColor: 'original', x: 72, y: -4, scale: 0.94, rot: 0 },
      ],
      rear: [
        { stickerId: 'holly', tintColor: 'original', x: 0, y: 10, scale: 1.02, rot: 0 },
      ],
    },
  },
];

// Reusable offscreen buffer for clean monochrome tinting without extra GC churn
let tintCanvas: HTMLCanvasElement | null = null;
let tintCtx: CanvasRenderingContext2D | null = null;

function drawStarPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
): void {
  let rot = -Math.PI / 2;
  const step = Math.PI / spikes;
  ctx.beginPath();
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

/**
 * Vẽ vector thuần trong hệ tọa độ chuẩn [-100..100] x [-100..100] (tâm 0,0)
 * Độ nét vô cực ở mọi độ phân giải (từ thumbnail 64px đến tem 3072px trên thân xe 3D).
 */
function drawChristmasVectorNormalized(ctx: CanvasRenderingContext2D, id: ChristmasStickerId): void {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (id) {
    case 'tree': {
      // Trunk
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.roundRect(-14, 58, 28, 30, 5);
      ctx.fill();

      // 3 layered emerald pine tiers
      const tiers = [
        { topY: -62, botY: -2, halfW: 44, color: '#15803D' },
        { topY: -28, botY: 32, halfW: 62, color: '#166534' },
        { topY: 4, botY: 64, halfW: 78, color: '#14532D' },
      ];
      for (let i = tiers.length - 1; i >= 0; i--) {
        const t = tiers[i];
        ctx.fillStyle = t.color;
        ctx.beginPath();
        ctx.moveTo(0, t.topY);
        ctx.lineTo(t.halfW, t.botY);
        ctx.quadraticCurveTo(0, t.botY + 10, -t.halfW, t.botY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Gold ribbon garlands
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-26, -16);
      ctx.quadraticCurveTo(4, -2, 32, -10);
      ctx.moveTo(-44, 18);
      ctx.quadraticCurveTo(0, 34, 48, 20);
      ctx.moveTo(-58, 50);
      ctx.quadraticCurveTo(0, 66, 62, 50);
      ctx.stroke();

      // Festive ornaments
      const baubles: Array<[number, number, string]> = [
        [-14, -22, '#EF4444'],
        [18, -14, '#FDE047'],
        [-28, 14, '#FDE047'],
        [10, 12, '#EF4444'],
        [34, 22, '#F8FAFC'],
        [-38, 46, '#EF4444'],
        [0, 44, '#FDE047'],
        [42, 48, '#EF4444'],
      ];
      for (const [bx, by, col] of baubles) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(bx, by, 7.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.arc(bx - 2.2, by - 2.2, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Radiant gold star topper
      drawStarPolygon(ctx, 0, -72, 5, 21, 9);
      ctx.fillStyle = '#FACC15';
      ctx.fill();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      break;
    }

    case 'snowflake': {
      ctx.strokeStyle = '#FFFFFF';
      ctx.fillStyle = '#E0F2FE';
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        // Main crystalline spine
        ctx.lineWidth = 7.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -84);
        ctx.stroke();

        // Outer chevron branches
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.moveTo(0, -56);
        ctx.lineTo(-22, -74);
        ctx.moveTo(0, -56);
        ctx.lineTo(22, -74);
        ctx.moveTo(0, -34);
        ctx.lineTo(-18, -50);
        ctx.moveTo(0, -34);
        ctx.lineTo(18, -50);
        ctx.stroke();

        // Diamond tip
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(0, -94);
        ctx.lineTo(7, -82);
        ctx.lineTo(0, -73);
        ctx.lineTo(-7, -82);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      // Inner hexagonal crystal ring
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const x = Math.cos(a) * 24;
        const y = Math.sin(a) * 24;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      break;
    }

    case 'santa_hat': {
      // Main crimson velvet cone
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-74, 44);
      ctx.bezierCurveTo(-56, -54, 18, -82, 70, -24);
      ctx.bezierCurveTo(84, -8, 84, 16, 72, 26);
      ctx.bezierCurveTo(56, 8, 36, -6, 18, 2);
      ctx.bezierCurveTo(38, 12, 52, 28, 60, 44);
      ctx.closePath();
      ctx.fill();

      // Deeper crimson fold highlight
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath();
      ctx.moveTo(-66, 44);
      ctx.bezierCurveTo(-40, -18, 16, -34, 48, 44);
      ctx.closePath();
      ctx.fill();

      // Plush white fur brim
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(-84, 34, 152, 34, 17);
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Fluffy white pom-pom
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(72, 22, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 3;
      ctx.stroke();
      break;
    }

    case 'reindeer': {
      // Elegant stylized leaping reindeer
      ctx.fillStyle = '#B45309';
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 2.5;

      // Body + graceful neck + head
      ctx.beginPath();
      ctx.moveTo(-62, 10);
      ctx.quadraticCurveTo(-24, -14, 24, -6);
      ctx.quadraticCurveTo(42, -32, 48, -50);
      ctx.lineTo(74, -44);
      ctx.quadraticCurveTo(78, -32, 62, -28);
      ctx.quadraticCurveTo(48, -10, 44, 14);
      ctx.quadraticCurveTo(10, 30, -34, 24);
      ctx.lineTo(-68, 52);
      ctx.lineTo(-78, 44);
      ctx.lineTo(-48, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Front leaping legs & rear kick legs
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(32, 12);
      ctx.lineTo(66, 36);
      ctx.lineTo(82, 54);
      ctx.moveTo(22, 16);
      ctx.lineTo(40, 58);
      ctx.moveTo(-42, 20);
      ctx.lineTo(-78, 36);
      ctx.stroke();

      // Festive red collar & gold bell
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(26, -12);
      ctx.lineTo(48, -2);
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(46, 4, 7.5, 0, Math.PI * 2);
      ctx.fill();

      // Majestic golden antlers
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(52, -48);
      ctx.quadraticCurveTo(46, -78, 22, -88);
      ctx.moveTo(42, -68);
      ctx.lineTo(28, -64);
      ctx.moveTo(36, -78);
      ctx.lineTo(46, -90);
      ctx.moveTo(58, -48);
      ctx.quadraticCurveTo(64, -74, 52, -88);
      ctx.stroke();

      // Glowing Rudolph red nose!
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(76, -40, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FCA5A5';
      ctx.beginPath();
      ctx.arc(73, -43, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'gift': {
      // Main crimson gift box
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.roundRect(-64, -22, 128, 102, 10);
      ctx.fill();

      // Box lid
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.roundRect(-72, -46, 144, 30, 8);
      ctx.fill();
      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Gold vertical & horizontal ribbons
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-13, -46, 26, 126);
      ctx.fillRect(-64, 18, 128, 22);

      // Big festive gold bow loops
      ctx.strokeStyle = '#FACC15';
      ctx.fillStyle = '#FDE047';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(-28, -64, 28, 17, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(28, -64, 28, 17, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#EAB308';
      ctx.beginPath();
      ctx.arc(0, -54, 13, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'wreath': {
      // Lush pine needle ring (layered dark + bright green)
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.translate(0, -64);
        ctx.fillStyle = i % 2 === 0 ? '#15803D' : '#166534';
        ctx.beginPath();
        ctx.ellipse(0, 0, 15, 26, 0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.ellipse(4, -3, 7, 15, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Gold ribbon spiral & red berries
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.15;
        const rx = Math.cos(a) * 63;
        const ry = Math.sin(a) * 63;
        ctx.fillStyle = i % 2 === 0 ? '#EF4444' : '#FACC15';
        ctx.beginPath();
        ctx.arc(rx, ry, i % 2 === 0 ? 7.5 : 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crimson top bow with tails
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-8, -56);
      ctx.lineTo(-34, -14);
      ctx.lineTo(-14, -18);
      ctx.lineTo(-2, -52);
      ctx.moveTo(8, -56);
      ctx.lineTo(34, -14);
      ctx.lineTo(14, -18);
      ctx.lineTo(2, -52);
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(-26, -68, 24, 14, -0.25, 0, Math.PI * 2);
      ctx.ellipse(26, -68, 24, 14, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(0, -64, 11, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'bell': {
      const drawSingleBell = (rot: number, offsetX: number, offsetY: number) => {
        ctx.save();
        ctx.translate(offsetX, offsetY);
        ctx.rotate(rot);
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.moveTo(0, -48);
        ctx.bezierCurveTo(32, -46, 38, 6, 52, 34);
        ctx.quadraticCurveTo(0, 46, -52, 34);
        ctx.bezierCurveTo(-38, 6, -32, -46, 0, -48);
        ctx.closePath();
        ctx.fill();

        // Bright metallic highlight
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.ellipse(-14, -4, 9, 26, -0.18, 0, Math.PI * 2);
        ctx.fill();

        // Clapper
        ctx.fillStyle = '#B45309';
        ctx.beginPath();
        ctx.arc(0, 44, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      drawSingleBell(-0.32, -28, 12);
      drawSingleBell(0.32, 28, 12);

      // Green holly leaves & red bow on top
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.ellipse(-34, -42, 24, 11, -0.4, 0, Math.PI * 2);
      ctx.ellipse(34, -42, 24, 11, 0.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.ellipse(-20, -56, 20, 12, -0.25, 0, Math.PI * 2);
      ctx.ellipse(20, -56, 20, 12, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -52, 11, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'candy_cane': {
      ctx.save();
      ctx.rotate(0.24);
      // White curved cane base
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 30;
      ctx.beginPath();
      ctx.moveTo(-14, 78);
      ctx.lineTo(-14, -36);
      ctx.arc(18, -36, 32, Math.PI, 0, false);
      ctx.lineTo(50, -18);
      ctx.stroke();

      // Crisp crimson stripes clipped along the cane
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 28;
      ctx.setLineDash([16, 18]);
      ctx.beginPath();
      ctx.moveTo(-14, 76);
      ctx.lineTo(-14, -36);
      ctx.arc(18, -36, 32, Math.PI, 0, false);
      ctx.lineTo(50, -18);
      ctx.stroke();
      ctx.setLineDash([]);

      // Green festive bow around shaft
      ctx.fillStyle = '#16A34A';
      ctx.beginPath();
      ctx.ellipse(-34, 8, 22, 11, -0.3, 0, Math.PI * 2);
      ctx.ellipse(6, 8, 22, 11, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(-14, 8, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'snowman': {
      // Lower & upper snowballs
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 42, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, -18, 33, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Stick arms
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-38, 28);
      ctx.lineTo(-76, 4);
      ctx.moveTo(-62, 13);
      ctx.lineTo(-70, -4);
      ctx.moveTo(38, 28);
      ctx.lineTo(76, 4);
      ctx.moveTo(62, 13);
      ctx.lineTo(70, -4);
      ctx.stroke();

      // Red scarf
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.roundRect(-34, 4, 68, 16, 8);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(14, 10, 16, 38, 6);
      ctx.fill();

      // Coal eyes & buttons
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(-11, -24, 4.5, 0, Math.PI * 2);
      ctx.arc(11, -24, 4.5, 0, Math.PI * 2);
      ctx.arc(0, 34, 4.5, 0, Math.PI * 2);
      ctx.arc(0, 52, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Carrot nose
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(28, -11);
      ctx.lineTo(0, -7);
      ctx.closePath();
      ctx.fill();

      // Black top hat with red ribbon
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(-38, -54, 76, 11, 5);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-24, -88, 48, 36, 5);
      ctx.fill();
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(-24, -62, 48, 8);
      break;
    }

    case 'star': {
      // Radiant 8-point Bethlehem gold star
      drawStarPolygon(ctx, 0, 0, 4, 88, 24);
      ctx.fillStyle = '#FACC15';
      ctx.fill();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      ctx.save();
      ctx.rotate(Math.PI / 4);
      drawStarPolygon(ctx, 0, 0, 4, 58, 18);
      ctx.fillStyle = '#F59E0B';
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'holly': {
      const drawHollyLeaf = (rot: number) => {
        ctx.save();
        ctx.rotate(rot);
        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(24, -32, 46, -24);
        ctx.quadraticCurveTo(44, -6, 74, -4);
        ctx.quadraticCurveTo(54, 14, 84, 30);
        ctx.quadraticCurveTo(48, 36, 36, 54);
        ctx.quadraticCurveTo(18, 28, 0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#4ADE80';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(4, 2);
        ctx.lineTo(66, 22);
        ctx.stroke();
        ctx.restore();
      };

      drawHollyLeaf(-0.55);
      drawHollyLeaf(2.35);
      drawHollyLeaf(0.85);

      // 3 glossy crimson berries at center
      const berries: Array<[number, number]> = [
        [-13, -6],
        [13, -6],
        [0, 14],
      ];
      for (const [bx, by] of berries) {
        ctx.fillStyle = '#DC2626';
        ctx.beginPath();
        ctx.arc(bx, by, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.beginPath();
        ctx.arc(bx - 4, by - 4, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'merry_badge': {
      // Luxury golden automotive holiday crest banner
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath();
      ctx.roundRect(-92, -38, 184, 76, 38);
      ctx.fill();

      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(-84, -30, 168, 60, 30);
      ctx.stroke();

      // Tiny gold stars flanking text
      drawStarPolygon(ctx, -64, 0, 5, 10, 4.5);
      ctx.fillStyle = '#FDE047';
      ctx.fill();
      drawStarPolygon(ctx, 64, 0, 5, 10, 4.5);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 22px "Be Vietnam Pro", sans-serif';
      ctx.fillText('MERRY', 0, -10);
      ctx.fillStyle = '#FDE047';
      ctx.font = '700 20px "Be Vietnam Pro", sans-serif';
      ctx.fillText('CHRISTMAS', 0, 14);
      break;
    }
  }
}

/**
 * Vẽ họa tiết Giáng Sinh tại tâm (0,0) với đường kính `size` (px).
 * Hỗ trợ giữ nguyên màu lễ hội đa sắc (`tintColor === 'original'`) HOẶC chuyển thành tem vinyl đơn sắc.
 */
export function drawChristmasSticker(
  ctx: CanvasRenderingContext2D,
  id: ChristmasStickerId,
  size: number,
  tintColor: 'original' | string = 'original'
): void {
  if (tintColor === 'original') {
    ctx.save();
    const s = size / 200;
    ctx.scale(s, s);
    drawChristmasVectorNormalized(ctx, id);
    ctx.restore();
    return;
  }

  // Render into cached offscreen buffer, tint via source-in, then blit cleanly
  const bufSize = Math.max(128, Math.min(512, Math.ceil(size)));
  if (!tintCanvas) {
    tintCanvas = document.createElement('canvas');
    tintCtx = tintCanvas.getContext('2d');
  }
  if (!tintCanvas || !tintCtx) return;

  if (tintCanvas.width !== bufSize || tintCanvas.height !== bufSize) {
    tintCanvas.width = bufSize;
    tintCanvas.height = bufSize;
  }

  tintCtx.clearRect(0, 0, bufSize, bufSize);
  tintCtx.save();
  tintCtx.globalCompositeOperation = 'source-over';
  tintCtx.translate(bufSize / 2, bufSize / 2);
  const s = (bufSize * 0.94) / 200;
  tintCtx.scale(s, s);
  drawChristmasVectorNormalized(tintCtx, id);
  tintCtx.restore();

  tintCtx.save();
  tintCtx.globalCompositeOperation = 'source-in';
  tintCtx.fillStyle = tintColor;
  tintCtx.fillRect(0, 0, bufSize, bufSize);
  tintCtx.restore();

  ctx.drawImage(tintCanvas, -size / 2, -size / 2, size, size);
}
