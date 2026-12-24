import { create } from 'zustand';
import type {
  CameraPresetId,
  CarPaintConfig,
  CustomerProfile,
  CustomTab,
  FinishType,
  ModelId,
  PaintZone,
  SignatureFont,
  SignatureMode,
  SignatureState,
  SignatureStroke,
  ToastKind,
} from '../domain/types';
import { createDefaultCarPaint, findColorNameByHex } from '../domain/paints';

const CUSTOMER_STORAGE_KEY = 'icaur_customer_profile_v2';

function loadSavedCustomer(): CustomerProfile | null {
  try {
    const raw = localStorage.getItem(CUSTOMER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CustomerProfile;
    if (parsed && parsed.fullName && parsed.phone && parsed.email) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function saveCustomer(profile: CustomerProfile | null): void {
  try {
    if (!profile) {
      localStorage.removeItem(CUSTOMER_STORAGE_KEY);
    } else {
      localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(profile));
    }
  } catch {
    // ignore storage errors
  }
}

export interface ToastMessage {
  id: number;
  text: string;
  kind: ToastKind;
}

interface StudioStore {
  model: ModelId;
  activeZone: PaintZone;
  activeTab: CustomTab;
  finish: FinishType;
  autoRotate: boolean;
  showAlphaGrid: boolean;
  activeCameraPreset: CameraPresetId;
  cameraRequest: { view: CameraPresetId; seq: number } | null;

  cars: Record<ModelId, CarPaintConfig>;
  sig: SignatureState;

  loadingModel: boolean;
  loadingText: string;
  loadingProgress: number;
  modelBadgeLabel: string;
  usingFallbackModel: boolean;
  webglContextLost: boolean;

  customerProfile: CustomerProfile | null;
  shareModalOpen: boolean;

  toast: ToastMessage | null;

  setModel: (model: ModelId) => void;
  setActiveZone: (zone: PaintZone, switchTab?: boolean) => void;
  setActiveTab: (tab: CustomTab) => void;
  setZoneColor: (hex: string, name?: string) => void;
  applyZoneColorToWholeCar: () => void;
  setFinish: (finish: FinishType) => void;
  toggleAutoRotate: () => void;
  setAutoRotate: (v: boolean) => void;
  toggleAlphaGrid: () => void;
  requestCameraView: (view: CameraPresetId) => void;

  setSigMode: (mode: SignatureMode) => void;
  setSigText: (text: string) => void;
  setSigFont: (font: SignatureFont) => void;
  setSigColor: (hex: string) => void;
  setSigWidth: (width: number) => void;
  setSigTransform: (patch: Partial<Pick<SignatureState, 'x' | 'y' | 'scale' | 'rot'>>) => void;
  flipSig180: () => void;
  resetSigTransform: () => void;
  setSigStrokes: (strokes: SignatureStroke[]) => void;
  undoSigStroke: () => void;
  clearSignature: (silent?: boolean) => void;
  resetCarToFactory: () => void;

  setLoadingState: (loading: boolean, text?: string, progress?: number) => void;
  setModelBadge: (label: string, isFallback?: boolean) => void;
  setWebglContextLost: (lost: boolean) => void;

  setCustomerProfile: (profile: CustomerProfile | null) => void;
  setShareModalOpen: (open: boolean) => void;
  notifyToast: (text: string, kind?: ToastKind) => void;
  dismissToast: () => void;
}

const initialSig = (): SignatureState => ({
  mode: 'draw',
  strokes: [],
  text: '',
  fontFamily: 'Great Vibes',
  color: '#FFFFFF',
  width: 5,
  x: 0,
  y: 0,
  scale: 1,
  rot: 0,
});

let toastSeq = 0;

export const useStudioStore = create<StudioStore>((set, get) => ({
  model: 'V23',
  activeZone: 'hood',
  activeTab: 'paint',
  finish: 'metallic',
  autoRotate: false,
  showAlphaGrid: false,
  activeCameraPreset: 'front34',
  cameraRequest: null,

  cars: {
    V23: createDefaultCarPaint('V23'),
    V27: createDefaultCarPaint('V27'),
  },
  sig: initialSig(),

  loadingModel: true,
  loadingText: 'Đang khởi tạo Studio 3D CAD...',
  loadingProgress: 0,
  modelBadgeLabel: 'V23.glb · CAD Showroom',
  usingFallbackModel: false,
  webglContextLost: false,

  customerProfile: loadSavedCustomer(),
  shareModalOpen: false,

  toast: null,

  setModel: (model) => set({ model }),

  setActiveZone: (zone, switchTab = true) =>
    set((s) => ({
      activeZone: zone,
      activeTab: switchTab ? 'paint' : s.activeTab,
    })),

  setActiveTab: (tab) => set({ activeTab: tab }),

  setZoneColor: (hex, name) =>
    set((s) => {
      const resolvedName = name || findColorNameByHex(hex);
      const currentCar = s.cars[s.model];
      return {
        cars: {
          ...s.cars,
          [s.model]: {
            ...currentCar,
            [s.activeZone]: { hex, name: resolvedName },
          },
        },
      };
    }),

  applyZoneColorToWholeCar: () => {
    const s = get();
    const cur = s.cars[s.model][s.activeZone];
    set({
      cars: {
        ...s.cars,
        [s.model]: {
          hood: { ...cur },
          doors: { ...cur },
          body: { ...cur },
        },
      },
    });
    get().notifyToast(`Đã đồng bộ màu "${cur.name}" cho toàn bộ xe!`, 'success');
  },

  setFinish: (finish) => set({ finish }),

  toggleAutoRotate: () => set((s) => ({ autoRotate: !s.autoRotate })),
  setAutoRotate: (v) => set({ autoRotate: v }),

  toggleAlphaGrid: () => set((s) => ({ showAlphaGrid: !s.showAlphaGrid })),

  requestCameraView: (view) =>
    set((s) => ({
      activeCameraPreset: view,
      cameraRequest: { view, seq: (s.cameraRequest?.seq || 0) + 1 },
    })),

  setSigMode: (mode) => set((s) => ({ sig: { ...s.sig, mode } })),
  setSigText: (text) => set((s) => ({ sig: { ...s.sig, text: text.slice(0, 26) } })),
  setSigFont: (fontFamily) => set((s) => ({ sig: { ...s.sig, fontFamily } })),

  setSigColor: (color) =>
    set((s) => ({
      sig: {
        ...s.sig,
        color,
        strokes: s.sig.strokes.map((st) => ({ ...st, color })),
      },
    })),

  setSigWidth: (width) => set((s) => ({ sig: { ...s.sig, width } })),

  setSigTransform: (patch) => set((s) => ({ sig: { ...s.sig, ...patch } })),

  flipSig180: () =>
    set((s) => {
      const cur = s.sig.rot;
      const next = cur > 0 ? cur - 180 : cur + 180;
      return { sig: { ...s.sig, rot: next } };
    }),

  resetSigTransform: () =>
    set((s) => ({ sig: { ...s.sig, x: 0, y: 0, scale: 1, rot: 0 } })),

  setSigStrokes: (strokes) => set((s) => ({ sig: { ...s.sig, strokes } })),

  undoSigStroke: () =>
    set((s) => ({
      sig: {
        ...s.sig,
        strokes: s.sig.strokes.slice(0, -1),
      },
    })),

  clearSignature: (silent = false) => {
    set((s) => ({
      sig: {
        ...s.sig,
        strokes: [],
        text: '',
      },
    }));
    if (!silent) {
      get().notifyToast('Đã xóa chữ ký trên Nắp Capo', 'info');
    }
  },

  resetCarToFactory: () => {
    set({
      cars: {
        V23: createDefaultCarPaint('V23'),
        V27: createDefaultCarPaint('V27'),
      },
      finish: 'metallic',
      sig: initialSig(),
    });
    get().requestCameraView('front34');
    get().notifyToast('Đã khôi phục cấu hình màu mặc định!', 'info');
  },

  setLoadingState: (loadingModel, loadingText, loadingProgress) =>
    set((s) => ({
      loadingModel,
      loadingText: loadingText ?? s.loadingText,
      loadingProgress: loadingProgress ?? s.loadingProgress,
    })),

  setModelBadge: (modelBadgeLabel, usingFallbackModel = false) =>
    set({ modelBadgeLabel, usingFallbackModel }),

  setWebglContextLost: (webglContextLost) => set({ webglContextLost }),

  setCustomerProfile: (profile) => {
    saveCustomer(profile);
    set({ customerProfile: profile });
  },

  setShareModalOpen: (shareModalOpen) => set({ shareModalOpen }),

  notifyToast: (text, kind = 'success') => {
    const id = ++toastSeq;
    set({ toast: { id, text, kind } });
  },

  dismissToast: () => set({ toast: null }),
}));
