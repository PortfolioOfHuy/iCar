export type ModelId = 'V23' | 'V27';
export type PaintZone = 'hood' | 'doors' | 'body';
export type FinishType = 'metallic' | 'satin' | 'matte';
export type CameraPresetId =
  | 'front34'
  | 'front'
  | 'side'
  | 'hood'
  | 'rear34'
  | 'doorLeft'
  | 'doorRight'
  | 'rear'
  | 'roof';
export type SignaturePlacement = 'hood' | 'doorLeft' | 'doorRight' | 'rear';
export type SignatureMode = 'draw' | 'type';
export type SignatureFont = 'Great Vibes' | 'Alex Brush' | 'Allura';
export type CustomTab = 'paint' | 'sign' | 'decor';
export type ToastKind = 'success' | 'info' | 'warning' | 'error';

export type ChristmasStickerId =
  | 'tree'
  | 'snowflake'
  | 'santa_hat'
  | 'reindeer'
  | 'gift'
  | 'wreath'
  | 'bell'
  | 'candy_cane'
  | 'snowman'
  | 'star'
  | 'holly'
  | 'merry_badge';

export interface PlacedSticker {
  id: string;
  stickerId: ChristmasStickerId;
  /** 'original' giữ nguyên màu sắc lễ hội đa sắc; mã hex (#FFFFFF, #C49F70...) chuyển sang tem đơn sắc */
  tintColor: 'original' | string;
  x: number;
  y: number;
  scale: number;
  rot: number;
}

export interface PaintSelection {
  hex: string;
  name: string;
}

export interface CarPaintConfig {
  hood: PaintSelection;
  doors: PaintSelection;
  body: PaintSelection;
}

export interface StrokePoint {
  x: number;
  y: number;
}

export interface SignatureStroke {
  color: string;
  width: number;
  points: StrokePoint[];
}

export interface SignatureZoneLayer {
  mode: SignatureMode;
  strokes: SignatureStroke[];
  text: string;
  fontFamily: SignatureFont;
  color: string;
  width: number;
  x: number;
  y: number;
  scale: number;
  rot: number;
  stickers: PlacedSticker[];
}

export type ChristmasRoofPropId =
  | 'tree3d'
  | 'gifts3d'
  | 'antlers3d'
  | 'santa_hat3d'
  | 'snowman3d'
  | 'wreath3d'
  | 'lights3d';

export interface PlacedRoofProp {
  id: string;
  propId: ChristmasRoofPropId;
  /** Offset trên mặt phẳng nóc xe: x (-100..100 Trái/Phải), z (-100..100 Sau/Trước) */
  x: number;
  z: number;
  scale: number;
  rot: number;
}

export interface SignatureState extends SignatureZoneLayer {
  placement: SignaturePlacement;
  zones: Record<SignaturePlacement, SignatureZoneLayer>;
  roofProps: PlacedRoofProp[];
}

export interface CameraPose {
  pos: [number, number, number];
  target: [number, number, number];
}

export interface CustomerProfile {
  leadId?: string;
  fullName: string;
  phone: string;
  email: string;
}

export interface CustomerLeadRecord {
  id: string;
  sessionId: string;
  fullName: string;
  phone: string;
  email: string;
  selectedModel: ModelId;
  paintConfig: CarPaintConfig;
  finish: FinishType;
  signatureText: string;
  latestImageUrl: string;
  downloadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface VisitRecord {
  id: string;
  sessionId: string;
  visitorId: string;
  pagePath: string;
  deviceType: 'mobile' | 'tablet' | 'desktop';
  createdAt: string;
}

export interface ExportRecord {
  id: string;
  leadId?: string;
  sessionId: string;
  modelCode: ModelId;
  paintConfig: CarPaintConfig;
  finish: FinishType;
  signatureSummary: string;
  imageUrl: string;
  fileName: string;
  createdAt: string;
}

export interface AdminStatsSummary {
  totalVisits: number;
  todayVisits: number;
  uniqueVisitors: number;
  totalLeads: number;
  todayLeads: number;
  totalExports: number;
  modelBreakdown: { V23: number; V27: number };
  deviceBreakdown: { mobile: number; tablet: number; desktop: number };
  hourlyVisits: Array<{ hour: string; count: number }>;
  leads: CustomerLeadRecord[];
  recentExports: ExportRecord[];
}

export interface ModelAssetStatus {
  model: ModelId;
  available: boolean;
  resolvedUrl: string | null;
  fileName: string;
  isFallbackProcedural: boolean;
}
