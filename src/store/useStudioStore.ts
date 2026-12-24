import { create } from 'zustand';
import type {
  CameraPresetId,
  CarPaintConfig,
  ChristmasRoofPropId,
  ChristmasStickerId,
  CustomerProfile,
  CustomTab,
  FinishType,
  ModelId,
  PaintZone,
  PlacedRoofProp,
  PlacedSticker,
  SignatureFont,
  SignatureMode,
  SignaturePlacement,
  SignatureState,
  SignatureStroke,
  SignatureZoneLayer,
  ToastKind,
} from '../domain/types';
import { createDefaultCarPaint, findColorNameByHex } from '../domain/paints';
import {
  CHRISTMAS_COMBO_PRESETS,
  CHRISTMAS_ROOF_PROP_CATALOG,
  CHRISTMAS_STICKER_CATALOG,
} from '../domain/christmasStickers';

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
    stickers: [],
  };
}

export function hasLayerContent(layer: SignatureZoneLayer | undefined): boolean {
  if (!layer) return false;
  return (
    (layer.mode === 'type' && layer.text.trim().length > 0) ||
    (layer.mode === 'draw' && layer.strokes.length > 0) ||
    (Array.isArray(layer.stickers) && layer.stickers.length > 0)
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
    roofProps: [],
  };
}

function syncSignatureState(
  zones: Record<SignaturePlacement, SignatureZoneLayer>,
  placement: SignaturePlacement,
  roofProps: PlacedRoofProp[] = []
): SignatureState {
  const active = zones[placement] || createEmptyZoneLayer();
  return {
    placement,
    ...active,
    zones,
    roofProps,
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

  // Christmas Decor Stickers, 3D Roof Props & 3D Snowfall
  decorFocus: 'roof' | SignaturePlacement;
  setDecorFocus: (focus: 'roof' | SignaturePlacement) => void;
  selectedStickerId: string | null;
  selectedRoofPropId: string | null;
  snowEnabled: boolean;
  addSticker: (stickerId: ChristmasStickerId) => void;
  selectSticker: (id: string | null) => void;
  updateSticker: (
    id: string,
    patch: Partial<Omit<PlacedSticker, 'id'>>,
    targetPlacement?: SignaturePlacement
  ) => void;
  duplicateSticker: (id: string) => void;
  removeSticker: (id: string) => void;
  clearZoneStickers: (silent?: boolean) => void;
  addRoofProp: (propId: ChristmasRoofPropId) => void;
  selectRoofProp: (id: string | null) => void;
  updateRoofProp: (id: string, patch: Partial<Omit<PlacedRoofProp, 'id'>>) => void;
  duplicateRoofProp: (id: string) => void;
  removeRoofProp: (id: string) => void;
  clearRoofProps: (silent?: boolean) => void;
  clearAllStickers: (silent?: boolean) => void;
  applyChristmasCombo: (comboId: string) => void;
  toggleSnow: () => void;
  setSnowEnabled: (enabled: boolean) => void;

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
  const nextSig = syncSignatureState(nextZones, s.sig.placement, s.sig.roofProps || []);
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
  decorFocus: 'roof',
  selectedStickerId: null,
  selectedRoofPropId: null,
  snowEnabled: false,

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
    set((s) => {
      const nextSig = s.sigsByModel[model];
      const activeStickers = nextSig.zones[nextSig.placement]?.stickers || [];
      const activeRoof = nextSig.roofProps || [];
      return {
        model,
        finish: s.finishesByModel[model],
        sig: nextSig,
        selectedStickerId: activeStickers.length > 0 ? activeStickers[activeStickers.length - 1].id : null,
        selectedRoofPropId: activeRoof.length > 0 ? activeRoof[activeRoof.length - 1].id : null,
      };
    }),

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
      const nextSig = syncSignatureState(nextZones, placement, s.sig.roofProps || []);
      const nextStickers = nextSig.zones[placement]?.stickers || [];
      return {
        sig: nextSig,
        sigsByModel: {
          ...s.sigsByModel,
          [s.model]: nextSig,
        },
        selectedStickerId: nextStickers.length > 0 ? nextStickers[nextStickers.length - 1].id : null,
      };
    }),

  setDecorFocus: (decorFocus) =>
    set((s) => {
      if (decorFocus === 'roof') {
        const rp = s.sig.roofProps || [];
        return {
          decorFocus,
          selectedRoofPropId:
            s.selectedRoofPropId && rp.some((p) => p.id === s.selectedRoofPropId)
              ? s.selectedRoofPropId
              : rp.length > 0
                ? rp[rp.length - 1].id
                : null,
        };
      }
      const nextSig = syncSignatureState(s.sig.zones, decorFocus, s.sig.roofProps || []);
      const nextStickers = nextSig.zones[decorFocus]?.stickers || [];
      return {
        decorFocus,
        sig: nextSig,
        sigsByModel: {
          ...s.sigsByModel,
          [s.model]: nextSig,
        },
        selectedStickerId: nextStickers.length > 0 ? nextStickers[nextStickers.length - 1].id : null,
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
    set((s) => {
      const nextZones: Record<SignaturePlacement, SignatureZoneLayer> = {
        hood: { ...s.sig.zones.hood, strokes: [], text: '' },
        doorLeft: { ...s.sig.zones.doorLeft, strokes: [], text: '' },
        doorRight: { ...s.sig.zones.doorRight, strokes: [], text: '' },
        rear: { ...s.sig.zones.rear, strokes: [], text: '' },
      };
      const nextSig = syncSignatureState(nextZones, s.sig.placement, s.sig.roofProps || []);
      return {
        sig: nextSig,
        sigsByModel: {
          ...s.sigsByModel,
          [s.model]: nextSig,
        },
      };
    });
    if (!silent) {
      get().notifyToast('Đã xóa toàn bộ chữ ký trên các vùng xe', 'info');
    }
  },

  addSticker: (stickerId) => {
    const s = get();
    const target = s.sig.placement || 'hood';
    const existing = s.sig.zones[target]?.stickers || [];
    if (existing.length >= 10) {
      s.notifyToast('Mỗi bề mặt hỗ trợ tối đa 10 họa tiết để giữ xe gọn đẹp.', 'info');
      return;
    }
    const meta = CHRISTMAS_STICKER_CATALOG.find((item) => item.id === stickerId);
    const offsets: Array<[number, number]> = [
      [0, 0],
      [-58, 22],
      [58, 22],
      [-58, -28],
      [58, -28],
      [0, 48],
      [0, -48],
      [-92, 0],
      [92, 0],
      [0, 12],
    ];
    const [ox, oy] = offsets[existing.length % offsets.length];
    const newId = `stk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const nextSticker: PlacedSticker = {
      id: newId,
      stickerId,
      tintColor: 'original',
      x: ox,
      y: oy,
      scale: meta?.defaultScale ?? 1.0,
      rot: 0,
    };
    set((st) => ({
      ...updateZoneLayer(st, (prev) => ({
        ...prev,
        stickers: [...(prev.stickers || []), nextSticker],
      })),
      selectedStickerId: newId,
    }));
  },

  selectSticker: (selectedStickerId) => set({ selectedStickerId }),

  updateSticker: (id, patch, targetPlacement) =>
    set((s) =>
      updateZoneLayer(
        s,
        (prev) => ({
          ...prev,
          stickers: (prev.stickers || []).map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }),
        targetPlacement
      )
    ),

  duplicateSticker: (id) => {
    const s = get();
    const target = s.sig.placement || 'hood';
    const existing = s.sig.zones[target]?.stickers || [];
    if (existing.length >= 10) {
      s.notifyToast('Đã đạt tối đa 10 họa tiết trên bề mặt này.', 'info');
      return;
    }
    const src = existing.find((item) => item.id === id);
    if (!src) return;
    const newId = `stk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const clone: PlacedSticker = {
      ...src,
      id: newId,
      x: Math.max(-160, Math.min(160, src.x + 28)),
      y: Math.max(-150, Math.min(150, src.y - 18)),
    };
    set((st) => ({
      ...updateZoneLayer(st, (prev) => ({
        ...prev,
        stickers: [...(prev.stickers || []), clone],
      })),
      selectedStickerId: newId,
    }));
  },

  removeSticker: (id) =>
    set((s) => {
      const target = s.sig.placement || 'hood';
      const remaining = (s.sig.zones[target]?.stickers || []).filter((item) => item.id !== id);
      const nextSelected =
        s.selectedStickerId === id
          ? remaining.length > 0
            ? remaining[remaining.length - 1].id
            : null
          : s.selectedStickerId;
      return {
        ...updateZoneLayer(s, (prev) => ({
          ...prev,
          stickers: (prev.stickers || []).filter((item) => item.id !== id),
        })),
        selectedStickerId: nextSelected,
      };
    }),

  clearZoneStickers: (silent = false) => {
    set((s) => ({
      ...updateZoneLayer(s, (prev) => ({ ...prev, stickers: [] })),
      selectedStickerId: null,
    }));
    if (!silent) {
      get().notifyToast('Đã xóa họa tiết Giáng Sinh trên vùng đang chọn', 'info');
    }
  },

  addRoofProp: (propId) => {
    const s = get();
    const existing = s.sig.roofProps || [];
    const meta = CHRISTMAS_ROOF_PROP_CATALOG.find((m) => m.id === propId);

    if (meta?.singleton) {
      const found = existing.find((p) => p.propId === propId);
      if (found) {
        const nextList = existing.filter((p) => p.id !== found.id);
        const nextSig = syncSignatureState(s.sig.zones, s.sig.placement, nextList);
        set({
          sig: nextSig,
          sigsByModel: { ...s.sigsByModel, [s.model]: nextSig },
          selectedRoofPropId: nextList.length > 0 ? nextList[nextList.length - 1].id : null,
        });
        s.notifyToast(`Đã gỡ ${meta.label} khỏi nóc xe`, 'info');
        return;
      }
    }

    if (existing.length >= 8) {
      s.notifyToast('Nóc xe hỗ trợ tối đa 8 phụ kiện 3D cùng lúc để giữ xe cân đối.', 'info');
      return;
    }

    const freeCount = existing.filter((p) => p.propId !== 'lights3d' && p.propId !== 'antlers3d').length;
    const roofOffsets: Array<[number, number]> = [
      [0, 0],
      [-34, -14],
      [34, -14],
      [0, -48],
      [0, 38],
      [-36, 26],
      [36, 26],
      [0, -24],
    ];
    const [ox, oz] = meta?.singleton ? [0, propId === 'antlers3d' ? 18 : 0] : roofOffsets[freeCount % roofOffsets.length];
    const newId = `rp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const nextProp: PlacedRoofProp = {
      id: newId,
      propId,
      x: ox,
      z: oz,
      scale: meta?.defaultScale ?? 1.0,
      rot: 0,
    };
    const nextList = [...existing, nextProp];
    const nextSig = syncSignatureState(s.sig.zones, s.sig.placement, nextList);
    set({
      sig: nextSig,
      sigsByModel: { ...s.sigsByModel, [s.model]: nextSig },
      selectedRoofPropId: newId,
    });
  },

  selectRoofProp: (selectedRoofPropId) => set({ selectedRoofPropId }),

  updateRoofProp: (id, patch) =>
    set((s) => {
      const nextList = (s.sig.roofProps || []).map((p) => (p.id === id ? { ...p, ...patch } : p));
      const nextSig = syncSignatureState(s.sig.zones, s.sig.placement, nextList);
      return {
        sig: nextSig,
        sigsByModel: { ...s.sigsByModel, [s.model]: nextSig },
      };
    }),

  duplicateRoofProp: (id) => {
    const s = get();
    const existing = s.sig.roofProps || [];
    if (existing.length >= 8) {
      s.notifyToast('Đã đạt tối đa 8 phụ kiện 3D trên nóc xe.', 'info');
      return;
    }
    const src = existing.find((p) => p.id === id);
    if (!src) return;
    const newId = `rp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const clone: PlacedRoofProp = {
      ...src,
      id: newId,
      x: Math.max(-100, Math.min(100, src.x + 26)),
      z: Math.max(-100, Math.min(100, src.z - 18)),
    };
    const nextList = [...existing, clone];
    const nextSig = syncSignatureState(s.sig.zones, s.sig.placement, nextList);
    set({
      sig: nextSig,
      sigsByModel: { ...s.sigsByModel, [s.model]: nextSig },
      selectedRoofPropId: newId,
    });
  },

  removeRoofProp: (id) =>
    set((s) => {
      const nextList = (s.sig.roofProps || []).filter((p) => p.id !== id);
      const nextSig = syncSignatureState(s.sig.zones, s.sig.placement, nextList);
      return {
        sig: nextSig,
        sigsByModel: { ...s.sigsByModel, [s.model]: nextSig },
        selectedRoofPropId:
          s.selectedRoofPropId === id
            ? nextList.length > 0
              ? nextList[nextList.length - 1].id
              : null
            : s.selectedRoofPropId,
      };
    }),

  clearRoofProps: (silent = false) => {
    set((s) => {
      const nextSig = syncSignatureState(s.sig.zones, s.sig.placement, []);
      return {
        sig: nextSig,
        sigsByModel: { ...s.sigsByModel, [s.model]: nextSig },
        selectedRoofPropId: null,
      };
    });
    if (!silent) {
      get().notifyToast('Đã gỡ toàn bộ phụ kiện 3D trên nóc xe', 'info');
    }
  },

  clearAllStickers: (silent = false) => {
    set((s) => {
      const nextZones: Record<SignaturePlacement, SignatureZoneLayer> = {
        hood: { ...s.sig.zones.hood, stickers: [] },
        doorLeft: { ...s.sig.zones.doorLeft, stickers: [] },
        doorRight: { ...s.sig.zones.doorRight, stickers: [] },
        rear: { ...s.sig.zones.rear, stickers: [] },
      };
      const nextSig = syncSignatureState(nextZones, s.sig.placement, []);
      return {
        sig: nextSig,
        sigsByModel: {
          ...s.sigsByModel,
          [s.model]: nextSig,
        },
        selectedStickerId: null,
        selectedRoofPropId: null,
      };
    });
    if (!silent) {
      get().notifyToast('Đã xóa toàn bộ trang trí Giáng Sinh trên nóc & thân xe', 'info');
    }
  },

  applyChristmasCombo: (comboId) => {
    const combo = CHRISTMAS_COMBO_PRESETS.find((c) => c.id === comboId);
    if (!combo) return;
    const stamp = Date.now().toString(36);
    set((s) => {
      const makePlaced = (zone: SignaturePlacement): PlacedSticker[] => {
        const list = combo.zones[zone] || [];
        return list.map((item, idx) => ({
          ...item,
          id: `stk_${stamp}_${zone}_${idx}`,
        }));
      };
      const nextRoofProps: PlacedRoofProp[] = (combo.roofProps || []).map((item, idx) => ({
        ...item,
        id: `rp_${stamp}_${idx}`,
      }));
      const nextZones: Record<SignaturePlacement, SignatureZoneLayer> = {
        hood: { ...s.sig.zones.hood, stickers: makePlaced('hood') },
        doorLeft: { ...s.sig.zones.doorLeft, stickers: makePlaced('doorLeft') },
        doorRight: { ...s.sig.zones.doorRight, stickers: makePlaced('doorRight') },
        rear: { ...s.sig.zones.rear, stickers: makePlaced('rear') },
      };
      const nextSig = syncSignatureState(nextZones, s.sig.placement, nextRoofProps);
      const activeList = nextZones[s.sig.placement]?.stickers || [];
      return {
        sig: nextSig,
        sigsByModel: {
          ...s.sigsByModel,
          [s.model]: nextSig,
        },
        selectedStickerId: activeList.length > 0 ? activeList[0].id : null,
        selectedRoofPropId: nextRoofProps.length > 0 ? nextRoofProps[nextRoofProps.length - 1].id : null,
      };
    });
    get().notifyToast(`Đã áp dụng ${combo.label} cho nóc 3D & toàn thân xe!`, 'success');
  },

  toggleSnow: () => set((s) => ({ snowEnabled: !s.snowEnabled })),
  setSnowEnabled: (snowEnabled) => set({ snowEnabled }),

  /** Chỉ khôi phục màu sơn, chất liệu, chữ ký & decor của MẪU XE ĐANG CHỌN — giữ nguyên thiết kế của xe còn lại */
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
      selectedStickerId: null,
      selectedRoofPropId: null,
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
