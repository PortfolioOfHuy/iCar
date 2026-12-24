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
  SignaturePlacement,
  SignatureState,
  SignatureStroke,
  SignatureZoneLayer,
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

export function createEmptyZoneLayer(): SignatureZoneLayer {
  return {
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
  };
}

export function hasLayerContent(layer: SignatureZoneLayer | undefined): boolean {
  if (!layer) return false;
  return (
    (layer.mode === 'type' && layer.text.trim().length > 0) ||
    (layer.mode === 'draw' && layer.strokes.length > 0)
  );
}

export function createInitialSignatureState(): SignatureState {
  const hood = createEmptyZoneLayer();
  return {
    placement: 'hood',
    ...hood,
    zones: {
      hood,
      doorLeft: createEmptyZoneLayer(),
      doorRight: createEmptyZoneLayer(),
      rear: createEmptyZoneLayer(),
    },
  };
}

function syncSignatureState(
  zones: Record<SignaturePlacement, SignatureZoneLayer>,
  placement: SignaturePlacement
): SignatureState {
  const active = zones[placement] || createEmptyZoneLayer();
  return {
    placement,
    ...active,
    zones,
  };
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
  finishesByModel: Record<ModelId, FinishType>;
  sigsByModel: Record<ModelId, SignatureState>;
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

  setSigPlacement: (placement: SignaturePlacement) => void;
  setSigMode: (mode: SignatureMode) => void;
  setSigText: (text: string) => void;
  setSigFont: (font: SignatureFont) => void;
  setSigColor: (hex: string) => void;
  setSigWidth: (width: number) => void;
  setSigTransform: (
    patch: Partial<Pick<SignatureZoneLayer, 'x' | 'y' | 'scale' | 'rot'>>,
    targetPlacement?: SignaturePlacement
  ) => void;
  flipSig180: () => void;
  resetSigTransform: () => void;
  setSigStrokes: (strokes: SignatureStroke[]) => void;
  undoSigStroke: () => void;
  clearSignature: (silent?: boolean) => void;
  clearAllSignatureZones: (silent?: boolean) => void;
  resetCarToFactory: () => void;
  dragSignatureLock: boolean;
  setDragSignatureLock: (locked: boolean) => void;

  setLoadingState: (loading: boolean, text?: string, progress?: number) => void;
  setModelBadge: (label: string, isFallback?: boolean) => void;
  setWebglContextLost: (lost: boolean) => void;

  setCustomerProfile: (profile: CustomerProfile | null) => void;
  setShareModalOpen: (open: boolean) => void;
  notifyToast: (text: string, kind?: ToastKind) => void;
  dismissToast: () => void;
}

let toastSeq = 0;

function updateZoneLayer(
  s: StudioStore,
  updater: (prev: SignatureZoneLayer) => SignatureZoneLayer,
  overridePlacement?: SignaturePlacement
): Partial<StudioStore> {
  const target = overridePlacement || s.sig.placement || 'hood';
  const prevLayer = s.sig.zones[target] || createEmptyZoneLayer();
  const nextLayer = updater(prevLayer);
  const nextZones: Record<SignaturePlacement, SignatureZoneLayer> = {
    ...s.sig.zones,
    [target]: nextLayer,
  };
  const nextSig = syncSignatureState(nextZones, s.sig.placement);
  return {
    sig: nextSig,
    sigsByModel: {
      ...s.sigsByModel,
      [s.model]: nextSig,
    },
  };
}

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
  finishesByModel: {
    V23: 'metallic',
    V27: 'metallic',
  },
  sigsByModel: {
    V23: createInitialSignatureState(),
    V27: createInitialSignatureState(),
  },
  sig: createInitialSignatureState(),
  dragSignatureLock: false,

  loadingModel: true,
  loadingText: 'Đang khởi tạo Studio 3D CAD...',
  loadingProgress: 0,
  modelBadgeLabel: 'V23.glb · CAD Showroom',
  usingFallbackModel: false,
  webglContextLost: false,

  customerProfile: loadSavedCustomer(),
  shareModalOpen: false,

  toast: null,

  setModel: (model) =>
    set((s) => ({
      model,
      finish: s.finishesByModel[model],
      sig: s.sigsByModel[model],
    })),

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
    get().notifyToast(`Đã đồng bộ màu "${cur.name}" cho toàn bộ xe iCAUR ${s.model}!`, 'success');
  },

  setFinish: (finish) =>
    set((s) => ({
      finish,
      finishesByModel: {
        ...s.finishesByModel,
        [s.model]: finish,
      },
    })),

  toggleAutoRotate: () => set((s) => ({ autoRotate: !s.autoRotate })),
  setAutoRotate: (v) => set({ autoRotate: v }),

  toggleAlphaGrid: () => set((s) => ({ showAlphaGrid: !s.showAlphaGrid })),

  requestCameraView: (view) =>
    set((s) => ({
      activeCameraPreset: view,
      cameraRequest: { view, seq: (s.cameraRequest?.seq || 0) + 1 },
    })),

  /** Chuyển sang vùng chỉnh sửa khác — GIỮ NGUYÊN toàn bộ chữ/nét vẽ đã tạo ở các vùng kia! */
  setSigPlacement: (placement) =>
    set((s) => {
      const targetLayer = s.sig.zones[placement] || createEmptyZoneLayer();
      // Nếu vùng mới chưa có nội dung, đồng bộ mode hiện tại (Nhập chữ / Vẽ tự do) cho tiện thao tác
      const nextZones = !hasLayerContent(targetLayer)
        ? {
            ...s.sig.zones,
            [placement]: { ...targetLayer, mode: s.sig.mode, color: s.sig.color },
          }
        : s.sig.zones;
      const nextSig = syncSignatureState(nextZones, placement);
      return {
        sig: nextSig,
        sigsByModel: {
          ...s.sigsByModel,
          [s.model]: nextSig,
        },
      };
    }),

  setDragSignatureLock: (dragSignatureLock) => set({ dragSignatureLock }),

  setSigMode: (mode) => set((s) => updateZoneLayer(s, (prev) => ({ ...prev, mode }))),

  setSigText: (text) =>
    set((s) => updateZoneLayer(s, (prev) => ({ ...prev, text: text.slice(0, 26) }))),

  setSigFont: (fontFamily) => set((s) => updateZoneLayer(s, (prev) => ({ ...prev, fontFamily }))),

  setSigColor: (color) =>
    set((s) =>
      updateZoneLayer(s, (prev) => ({
        ...prev,
        color,
        strokes: prev.strokes.map((st) => ({ ...st, color })),
      }))
    ),

  setSigWidth: (width) => set((s) => updateZoneLayer(s, (prev) => ({ ...prev, width }))),

  setSigTransform: (patch, targetPlacement) =>
    set((s) => updateZoneLayer(s, (prev) => ({ ...prev, ...patch }), targetPlacement)),

  flipSig180: () =>
    set((s) =>
      updateZoneLayer(s, (prev) => {
        const cur = prev.rot;
        const next = cur > 0 ? cur - 180 : cur + 180;
        return { ...prev, rot: next };
      })
    ),

  resetSigTransform: () =>
    set((s) => updateZoneLayer(s, (prev) => ({ ...prev, x: 0, y: 0, scale: 1, rot: 0 }))),

  setSigStrokes: (strokes) => set((s) => updateZoneLayer(s, (prev) => ({ ...prev, strokes }))),

  undoSigStroke: () =>
    set((s) => updateZoneLayer(s, (prev) => ({ ...prev, strokes: prev.strokes.slice(0, -1) }))),

  clearSignature: (silent = false) => {
    set((s) => updateZoneLayer(s, (prev) => ({ ...prev, strokes: [], text: '' })));
    if (!silent) {
      get().notifyToast('Đã xóa chữ ký trên vùng đang chọn', 'info');
    }
  },

  clearAllSignatureZones: (silent = false) => {
    const fresh = createInitialSignatureState();
    set((s) => ({
      sig: fresh,
      sigsByModel: {
        ...s.sigsByModel,
        [s.model]: fresh,
      },
    }));
    if (!silent) {
      get().notifyToast('Đã xóa toàn bộ chữ ký trên các vùng xe', 'info');
    }
  },

  /** Chỉ khôi phục màu sơn, chất liệu & chữ ký của MẪU XE ĐANG CHỌN — giữ nguyên thiết kế của xe còn lại */
  resetCarToFactory: () => {
    const s = get();
    const currentModel = s.model;
    const freshSig = createInitialSignatureState();
    set({
      cars: {
        ...s.cars,
        [currentModel]: createDefaultCarPaint(currentModel),
      },
      finish: 'metallic',
      finishesByModel: {
        ...s.finishesByModel,
        [currentModel]: 'metallic',
      },
      sig: freshSig,
      sigsByModel: {
        ...s.sigsByModel,
        [currentModel]: freshSig,
      },
      dragSignatureLock: false,
    });
    get().requestCameraView('front34');
    get().notifyToast(`Đã khôi phục mặc định cho iCAUR ${currentModel}!`, 'info');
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
