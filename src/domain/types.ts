export type ModelId = 'V23' | 'V27';
export type PaintZone = 'hood' | 'doors' | 'body';
export type FinishType = 'metallic' | 'satin' | 'matte';
export type CameraPresetId = 'front34' | 'front' | 'side' | 'hood' | 'rear34' | 'doorLeft' | 'doorRight' | 'rear';
export type SignaturePlacement = 'hood' | 'doorLeft' | 'doorRight' | 'rear';
export type SignatureMode = 'draw' | 'type';
export type SignatureFont = 'Great Vibes' | 'Alex Brush' | 'Allura';
export type CustomTab = 'paint' | 'sign';
export type ToastKind = 'success' | 'info' | 'warning' | 'error';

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
}

export interface SignatureState extends SignatureZoneLayer {
  placement: SignaturePlacement;
  zones: Record<SignaturePlacement, SignatureZoneLayer>;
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
  mode: 'postgres' | 'supabase' | 'custom_api' | 'local';
  imageHostMode: 'vps' | 'supabase' | 'cloudinary' | 'imgbb' | 'custom_api' | 'local';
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
