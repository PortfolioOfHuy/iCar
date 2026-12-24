import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import type {
  CameraPose,
  CameraPresetId,
  CarPaintConfig,
  CustomTab,
  FinishType,
  ModelId,
  PaintZone,
  SignaturePlacement,
  SignatureState,
  SignatureZoneLayer,
} from '../domain/types';
import { getCameraPresetPose } from '../domain/cameras';
import { VEHICLE_CATALOG } from '../domain/vehicles';
import { setupStudioLighting, type StudioLightingRig } from './StudioLighting';
import { createSharedCadMaterials, PaintMaterialManager, type SharedCadMaterials } from './PaintMaterialManager';
import {
  attachAuthenticEmblemsToWrapper,
  createAuthenticEmblemMaterials,
  stripUnwantedBadgesInWrapperSpace,
  type EmblemMaterials,
} from './BadgeProcessor';
import { assignPaintZonesForGltfScene } from './ZoneSplitter';
import { normalizeVehicleOrientationAndScale } from './CadNormalizer';
import {
  ALL_SIGNATURE_PLACEMENTS,
  buildAllSignatureDecalMeshes,
  HoodSignatureTextureController,
  type SignatureDecalMap,
} from './HoodSignatureDecal';
import { buildProceduralFallbackCar } from './ProceduralFallbackCar';
import { fetchModelBufferWithCache } from '../services/modelRepository';

export interface StudioEngineCallbacks {
  onZonePicked?: (zone: PaintZone) => void;
  onLoadingChange?: (loading: boolean, text?: string, progress?: number) => void;
  onModelReady?: (model: ModelId, fileName: string, isFallback: boolean) => void;
  onContextLostChange?: (lost: boolean) => void;
  onSignatureDrag?: (placement: SignaturePlacement, x: number, y: number, commit: boolean) => void;
  onSignatureDraggingChange?: (dragging: boolean, placement?: SignaturePlacement) => void;
}

interface LoadedModelEntry {
  group: THREE.Group;
  decals: SignatureDecalMap;
  fileName: string;
  isFallback: boolean;
}

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function hasLayerContent(layer: SignatureZoneLayer | undefined): boolean {
  if (!layer) return false;
  return (
    (layer.mode === 'type' && layer.text.trim().length > 0) ||
    (layer.mode === 'draw' && layer.strokes.length > 0)
  );
}

/**
 * Engine WebGL 3D chống khựng giật (Zero-Jank Architecture) cho 200+ người dùng đồng thời:
 * - Hỗ trợ đặt ĐỒNG THỜI 4 chữ/nét vẽ độc lập trên Nắp Capo, Cửa Trái, Cửa Phải và Cốp Sau
 * - Độ nét in vinyl (maxAnisotropy + texture gốc 3072x1024 cho cửa & 2048x2048 cho capo)
 * - Kéo thả trực tiếp chữ trên bất kỳ vùng nào đang hiện trên xe 3D bằng chuột / ngón tay
 * - Xuất PNG trong suốt chuẩn Full HD (tối thiểu 1920x1080) giữ nguyên góc xoay khách chọn
 */
export class Studio3DEngine {
  private container: HTMLElement;
  private callbacks: StudioEngineCallbacks;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private gltfLoader: GLTFLoader;
  private dracoLoader: DRACOLoader;

  private lightingRig: StudioLightingRig;
  private sharedMaterials: SharedCadMaterials;
  private paintManager: PaintMaterialManager;
  private emblems: EmblemMaterials;
  private sigController: HoodSignatureTextureController;

  private loadedGroups: Partial<Record<ModelId, LoadedModelEntry>> = {};
  private activeCarRoot: THREE.Group | null = null;
  private activeDecals: SignatureDecalMap = {};
  private activeModel: ModelId = 'V23';
  private activeTab: CustomTab = 'paint';
  private dragSignatureLock = false;
  private panMode = false;
  private currentSig: SignatureState | null = null;
  private loadSeq = 0;

  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();
  private downPt = { x: 0, y: 0 };

  // Direct 3D multi-zone signature drag state
  private isDraggingSig = false;
  private dragPlacement: SignaturePlacement = 'hood';
  private dragPointerId: number | null = null;
  private dragStartCanvas = { x: 0, y: 0 };
  private dragStartOffset = { x: 0, y: 0 };
  private dragLatestOffset = { x: 0, y: 0 };
  private lastHoverCheckAt = 0;

  private prevCamPos = new THREE.Vector3();
  private prevTarget = new THREE.Vector3();

  private camTween = {
    active: false,
    pos: new THREE.Vector3(),
    target: new THREE.Vector3(),
  };

  private rafId: number | null = null;
  private lastTickTime = 0;
  private isInViewport = true;
  private isTabVisible = true;
  private isContextLost = false;
  private needsRender = true;
  private controlsActive = false;
  private disposed = false;
  private prefetchedAlternate = false;

  private resizeObserver: ResizeObserver;
  private intersectionObserver: IntersectionObserver;

  constructor(container: HTMLElement, callbacks: StudioEngineCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    const w = container.clientWidth || 960;
    const h = container.clientHeight || 640;

    this.scene = new THREE.Scene();
    this.scene.background = null;

    this.camera = new THREE.PerspectiveCamera(35, w / h, 0.1, 100);
    this.camera.position.set(5.0, 2.0, 5.4);

    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.shadowMap.enabled = false;

    container.appendChild(this.renderer.domElement);

    this.lightingRig = setupStudioLighting(this.scene, this.renderer);
    this.sharedMaterials = createSharedCadMaterials();
    this.paintManager = new PaintMaterialManager();
    this.emblems = createAuthenticEmblemMaterials(this.renderer, () => {
      this.requestRender();
    });
    this.sigController = new HoodSignatureTextureController(this.renderer.capabilities.getMaxAnisotropy());

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = true;
    this.controls.panSpeed = 0.9;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.85;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.02;
    this.controls.minDistance = 2.0;
    this.controls.maxDistance = 13.5;
    this.controls.autoRotateSpeed = 1.4;
    this.controls.target.set(0, 0.9, 0);

    this.controls.addEventListener('start', () => {
      this.camTween.active = false;
      this.controlsActive = true;
      this.requestRender();
    });
    this.controls.addEventListener('change', () => {
      this.requestRender();
    });
    this.controls.addEventListener('end', () => {
      this.controlsActive = false;
      this.requestRender();
    });

    this.gltfLoader = new GLTFLoader();
    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath('/draco/');
    this.dracoLoader.setWorkerLimit(2);
    this.dracoLoader.preload();
    this.gltfLoader.setDRACOLoader(this.dracoLoader);

    this.bindEvents();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        this.isInViewport = entries[0]?.isIntersecting ?? true;
        if (this.isInViewport) {
          this.lastTickTime = performance.now();
          this.requestRender();
        }
      },
      { threshold: 0.02 }
    );
    this.intersectionObserver.observe(container);

    this.startLoop();
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown, true);
    dom.addEventListener('pointermove', this.onPointerMove, { passive: true });
    dom.addEventListener('pointerup', this.onPointerUp, { passive: true });
    dom.addEventListener('pointercancel', this.onPointerUp, { passive: true });
    dom.addEventListener('webglcontextlost', this.onContextLost, false);
    dom.addEventListener('webglcontextrestored', this.onContextRestored, false);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  private raycastVisibleDecals(
    clientX: number,
    clientY: number,
    specificPlacement?: SignaturePlacement
  ): { hit: THREE.Intersection; placement: SignaturePlacement } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const meshes: THREE.Object3D[] = [];
    if (specificPlacement) {
      const surf = this.activeDecals[specificPlacement];
      if (surf && surf.mesh.visible) meshes.push(surf.mesh);
    } else {
      ALL_SIGNATURE_PLACEMENTS.forEach((p) => {
        const surf = this.activeDecals[p];
        if (surf && surf.mesh.visible) meshes.push(surf.mesh);
      });
    }
    if (meshes.length === 0) return null;

    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(meshes, false);
    for (const h of hits) {
      const p = h.object.userData.signaturePlacement as SignaturePlacement | undefined;
      if (p && h.uv) {
        return { hit: h, placement: p };
      }
    }
    return null;
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.downPt.x = e.clientX;
    this.downPt.y = e.clientY;

    if (!this.panMode && !e.shiftKey && this.activeTab === 'sign' && this.currentSig && e.button === 0) {
      const targetPlacement = this.dragSignatureLock ? this.currentSig.placement : undefined;
      const found = this.raycastVisibleDecals(e.clientX, e.clientY, targetPlacement);
      if (found && found.hit.uv) {
        const { placement } = found;
        const uv = found.hit.uv;
        const layer = this.currentSig.zones?.[placement];
        if (!hasLayerContent(layer)) return;

        const padRatio = e.pointerType === 'touch' ? 0.12 : 0.075;
        const canGrab =
          this.dragSignatureLock ||
          this.sigController.isUvNearSignature(placement, uv.x, uv.y, padRatio);

        if (canGrab && layer) {
          const spec = this.sigController.getActiveFrameSpec(placement);
          this.isDraggingSig = true;
          this.dragPlacement = placement;
          this.dragPointerId = e.pointerId;
          this.controls.enabled = false;
          this.camTween.active = false;
          this.dragStartCanvas.x = uv.x * spec.texW;
          this.dragStartCanvas.y = uv.y * spec.texH;
          this.dragStartOffset.x = layer.x;
          this.dragStartOffset.y = layer.y;
          this.dragLatestOffset.x = layer.x;
          this.dragLatestOffset.y = layer.y;
          this.renderer.domElement.style.cursor = 'grabbing';
          try {
            this.renderer.domElement.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
          e.stopImmediatePropagation();
          e.preventDefault();
          this.callbacks.onSignatureDraggingChange?.(true, placement);
          return;
        }
      }
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.isDraggingSig && this.currentSig) {
      const found = this.raycastVisibleDecals(e.clientX, e.clientY, this.dragPlacement);
      if (!found || !found.hit.uv) return;

      const spec = this.sigController.getActiveFrameSpec(this.dragPlacement);
      const curCanvasX = found.hit.uv.x * spec.texW;
      const curCanvasY = found.hit.uv.y * spec.texH;

      const deltaX = (curCanvasX - this.dragStartCanvas.x) / spec.offsetScaleX;
      const deltaY = -(curCanvasY - this.dragStartCanvas.y) / spec.offsetScaleY;

      const nextX = Math.round(clamp(this.dragStartOffset.x + deltaX, -160, 160));
      const nextY = Math.round(clamp(this.dragStartOffset.y + deltaY, -150, 150));

      if (nextX !== this.dragLatestOffset.x || nextY !== this.dragLatestOffset.y) {
        this.dragLatestOffset.x = nextX;
        this.dragLatestOffset.y = nextY;
        const prevLayer = this.currentSig.zones[this.dragPlacement];
        const nextLayer: SignatureZoneLayer = { ...prevLayer, x: nextX, y: nextY };
        this.currentSig = {
          ...this.currentSig,
          zones: { ...this.currentSig.zones, [this.dragPlacement]: nextLayer },
          ...(this.currentSig.placement === this.dragPlacement ? { x: nextX, y: nextY } : {}),
        };
        this.sigController.scheduleRedrawZone(this.dragPlacement, nextLayer, () => this.requestRender());
        this.callbacks.onSignatureDrag?.(this.dragPlacement, nextX, nextY, false);
      }
      return;
    }

    if (!this.panMode && e.pointerType === 'mouse' && this.activeTab === 'sign' && this.currentSig) {
      const now = performance.now();
      if (now - this.lastHoverCheckAt < 45) return;
      this.lastHoverCheckAt = now;

      const found = this.raycastVisibleDecals(e.clientX, e.clientY);
      const hoveringSig = Boolean(
        found &&
          found.hit.uv &&
          hasLayerContent(this.currentSig.zones?.[found.placement]) &&
          (this.dragSignatureLock ||
            this.sigController.isUvNearSignature(found.placement, found.hit.uv.x, found.hit.uv.y, 0.075))
      );
      this.renderer.domElement.style.cursor = hoveringSig ? 'move' : '';
    } else if (this.renderer.domElement.style.cursor) {
      this.renderer.domElement.style.cursor = '';
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (this.isDraggingSig) {
      const placement = this.dragPlacement;
      this.isDraggingSig = false;
      this.controls.enabled = true;
      this.renderer.domElement.style.cursor = '';
      if (this.dragPointerId !== null) {
        try {
          this.renderer.domElement.releasePointerCapture(this.dragPointerId);
        } catch {
          // ignore
        }
        this.dragPointerId = null;
      }
      if (this.currentSig) {
        const layer = this.currentSig.zones[placement];
        if (layer) {
          this.sigController.redrawZoneHiResNow(placement, layer);
          this.requestRender();
        }
      }
      this.callbacks.onSignatureDrag?.(placement, this.dragLatestOffset.x, this.dragLatestOffset.y, true);
      this.callbacks.onSignatureDraggingChange?.(false, placement);
      return;
    }

    if (Math.hypot(e.clientX - this.downPt.x, e.clientY - this.downPt.y) > 5 || !this.activeCarRoot) {
      return;
    }

    if (this.activeTab === 'sign') return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObject(this.activeCarRoot, true);
    for (const hit of hits) {
      if (!hit.object.visible) continue;
      const z = hit.object.userData.paintZone as PaintZone | undefined;
      if (z) {
        this.callbacks.onZonePicked?.(z);
        break;
      }
    }
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.isContextLost = true;
    this.callbacks.onContextLostChange?.(true);
  };

  private onContextRestored = (): void => {
    this.isContextLost = false;
    this.callbacks.onContextLostChange?.(false);
    this.requestRender();
  };

  private onVisibilityChange = (): void => {
    this.isTabVisible = !document.hidden;
    if (this.isTabVisible) {
      this.lastTickTime = performance.now();
      this.requestRender();
    }
  };

  private lastSize = { w: 0, h: 0 };

  private handleResize(): void {
    if (this.disposed) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    if (Math.abs(w - this.lastSize.w) < 2 && Math.abs(h - this.lastSize.h) < 2) return;
    this.lastSize.w = w;
    this.lastSize.h = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.requestRender();
  }

  requestRender(): void {
    this.needsRender = true;
  }

  private startLoop(): void {
    let settleFrames = 0;
    this.lastTickTime = performance.now();

    const tick = (now: number) => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);

      if (!this.isTabVisible || !this.isInViewport || this.isContextLost) {
        this.lastTickTime = now;
        return;
      }

      const dt = Math.min(Math.max((now - this.lastTickTime) / 1000, 0.001), 0.05);
      this.lastTickTime = now;

      let activeMotion = false;

      if (this.camTween.active) {
        const alpha = 1 - Math.exp(-8.5 * dt);
        this.camera.position.lerp(this.camTween.pos, alpha);
        this.controls.target.lerp(this.camTween.target, alpha);
        activeMotion = true;

        if (
          this.camera.position.distanceToSquared(this.camTween.pos) < 0.0004 &&
          this.controls.target.distanceToSquared(this.camTween.target) < 0.0004
        ) {
          this.camera.position.copy(this.camTween.pos);
          this.controls.target.copy(this.camTween.target);
          this.camTween.active = false;
        }
      }

      if (this.controls.autoRotate || this.controlsActive || this.needsRender || activeMotion || settleFrames > 0) {
        this.prevCamPos.copy(this.camera.position);
        this.prevTarget.copy(this.controls.target);

        this.controls.update();

        // Giữ tâm xoay/dịch chuyển nằm gọn quanh thân xe để kéo khung hình thoải mái mà không bị lạc mất xe
        const cx = clamp(this.controls.target.x, -2.4, 2.4);
        const cy = clamp(this.controls.target.y, 0.3, 2.2);
        const cz = clamp(this.controls.target.z, -2.8, 2.8);
        if (
          cx !== this.controls.target.x ||
          cy !== this.controls.target.y ||
          cz !== this.controls.target.z
        ) {
          this.camera.position.x += cx - this.controls.target.x;
          this.camera.position.y += cy - this.controls.target.y;
          this.camera.position.z += cz - this.controls.target.z;
          this.controls.target.set(cx, cy, cz);
        }

        const moved =
          this.prevCamPos.distanceToSquared(this.camera.position) > 1e-9 ||
          this.prevTarget.distanceToSquared(this.controls.target) > 1e-9;

        if (moved || activeMotion || this.controls.autoRotate || this.controlsActive) {
          settleFrames = 45;
        } else if (settleFrames > 0) {
          settleFrames--;
        }

        this.renderer.render(this.scene, this.camera);
        this.needsRender = false;
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private scheduleAlternatePrefetch(currentModel: ModelId): void {
    if (this.prefetchedAlternate || this.disposed) return;
    this.prefetchedAlternate = true;

    // Không tự tải ngầm xe còn lại khi mạng chậm / tiết kiệm dữ liệu (tránh nghẽn Wi-Fi sự kiện 200+ khách)
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (conn?.saveData || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '3g') {
      return;
    }

    const alt: ModelId = currentModel === 'V23' ? 'V27' : 'V23';
    globalThis.setTimeout(() => {
      if (this.disposed || this.loadedGroups[alt]) return;
      const run = () => {
        if (this.disposed || this.loadedGroups[alt]) return;
        void fetchModelBufferWithCache(alt);
      };
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(run, { timeout: 4000 });
      } else {
        run();
      }
    }, 8000);
  }

  async loadModel(
    modelCode: ModelId,
    paint: CarPaintConfig,
    finish: FinishType,
    sig: SignatureState
  ): Promise<void> {
    this.activeModel = modelCode;
    this.currentSig = sig;
    const mySeq = ++this.loadSeq;

    const cached = this.loadedGroups[modelCode];
    if (cached) {
      this.attachGroup(cached, modelCode, paint, finish, sig);
      return;
    }

    this.callbacks.onLoadingChange?.(true, `Đang tải mô hình 3D iCAUR ${modelCode}...`, 15);

    const paintZones = this.paintManager.ensureForModel(modelCode, paint, finish);
    const meta = VEHICLE_CATALOG[modelCode];

    try {
      const fetched = await fetchModelBufferWithCache(modelCode, (pct) => {
        if (mySeq === this.loadSeq) {
          this.callbacks.onLoadingChange?.(true, `Đang tải mô hình ${modelCode} (${pct}%)...`, pct);
        }
      });

      if (mySeq !== this.loadSeq || this.disposed) return;

      if (fetched) {
        this.callbacks.onLoadingChange?.(true, `Đang hoàn thiện bề mặt sơn ${modelCode}...`, 92);
        await nextFrame();

        const safeBuffer = fetched.buffer.slice(0);
        const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
          this.gltfLoader.parse(safeBuffer, '', resolve, reject);
        });

        if (mySeq !== this.loadSeq || this.disposed) return;

        await nextFrame();
        const { group: prepared, decals } = this.prepareGltfScene(
          gltf.scene,
          modelCode,
          paintZones,
          meta.realLengthMeters
        );

        this.scene.add(prepared);
        this.renderer.compile(this.scene, this.camera);
        this.scene.remove(prepared);

        if (mySeq !== this.loadSeq || this.disposed) return;

        const entry: LoadedModelEntry = {
          group: prepared,
          decals,
          fileName: fetched.fileName,
          isFallback: false,
        };
        this.loadedGroups[modelCode] = entry;
        this.attachGroup(entry, modelCode, paint, finish, sig);
        this.callbacks.onLoadingChange?.(false, '', 100);
        this.scheduleAlternatePrefetch(modelCode);
        return;
      }
    } catch (err) {
      console.warn(`[Studio3DEngine] Fallback triggered for ${modelCode}:`, err);
    }

    if (mySeq !== this.loadSeq || this.disposed) return;

    const fallback = buildProceduralFallbackCar(
      modelCode,
      paintZones,
      this.sharedMaterials,
      this.sigController.materials
    );
    const label = `${modelCode} · Mẫu 3D Dự Phòng`;
    const entry: LoadedModelEntry = {
      group: fallback.group,
      decals: fallback.decals,
      fileName: label,
      isFallback: true,
    };
    this.loadedGroups[modelCode] = entry;
    this.attachGroup(entry, modelCode, paint, finish, sig);
    this.callbacks.onLoadingChange?.(false, '', 100);
  }

  private prepareGltfScene(
    gltfScene: THREE.Group,
    modelCode: ModelId,
    paintZones: ReturnType<PaintMaterialManager['ensureForModel']>,
    realLengthMeters: number
  ): { group: THREE.Group; decals: SignatureDecalMap } {
    const wrapper = new THREE.Group();
    wrapper.name = `Wrapper_${modelCode}`;

    const assignedZones = assignPaintZonesForGltfScene(gltfScene, modelCode, paintZones, this.sharedMaterials);
    normalizeVehicleOrientationAndScale(gltfScene, assignedZones.hoodMeshes, realLengthMeters);
    wrapper.add(gltfScene);

    stripUnwantedBadgesInWrapperSpace(wrapper, modelCode);
    attachAuthenticEmblemsToWrapper(wrapper, modelCode, this.emblems);

    const decals = buildAllSignatureDecalMeshes(wrapper, assignedZones, this.sigController.materials);
    Object.values(decals).forEach((d) => {
      if (d) wrapper.add(d.mesh);
    });

    return { group: wrapper, decals };
  }

  /** Bật hiển thị ĐỒNG THỜI tất cả các vùng hiện đang có chữ hoặc hình vẽ! */
  private syncDecalVisibilities(sig: SignatureState): void {
    this.sigController.setSurfaceAspects(this.activeDecals);
    ALL_SIGNATURE_PLACEMENTS.forEach((p) => {
      const surf = this.activeDecals[p];
      if (!surf) return;
      const layer = sig.zones?.[p] || (p === sig.placement ? sig : undefined);
      surf.mesh.visible = hasLayerContent(layer);
    });
  }

  private attachGroup(
    entry: LoadedModelEntry,
    modelCode: ModelId,
    paint: CarPaintConfig,
    finish: FinishType,
    sig: SignatureState
  ): void {
    if (this.activeCarRoot) {
      this.scene.remove(this.activeCarRoot);
    }
    this.activeCarRoot = entry.group;
    this.activeDecals = entry.decals;
    this.currentSig = sig;
    this.scene.add(entry.group);
    this.paintManager.applyPaint(modelCode, paint, finish);
    this.syncDecalVisibilities(sig);
    this.sigController.redrawAllHiResNow(sig);
    this.callbacks.onModelReady?.(modelCode, entry.fileName, entry.isFallback);
    this.requestRender();
  }

  setInteractionMode(activeTab: CustomTab, dragLock: boolean): void {
    this.activeTab = activeTab;
    this.dragSignatureLock = dragLock;
    if (!this.isDraggingSig) {
      this.controls.enabled = true;
    }
    if (activeTab !== 'sign' && this.renderer.domElement.style.cursor) {
      this.renderer.domElement.style.cursor = '';
    }
  }

  /** Bật/tắt chế độ kéo dịch khung hình bằng chuột trái / 1 ngón tay (chuột phải & 2 ngón luôn kéo dịch được) */
  setPanMode(enabled: boolean): void {
    this.panMode = enabled;
    this.controls.mouseButtons.LEFT = enabled ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    this.controls.touches.ONE = enabled ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    this.controls.enabled = true;
    this.renderer.domElement.style.cursor = enabled ? 'grab' : '';
    this.requestRender();
  }

  updatePaint(modelCode: ModelId, paint: CarPaintConfig, finish: FinishType): void {
    this.paintManager.applyPaint(modelCode, paint, finish);
    this.requestRender();
  }

  updateSignature(sig: SignatureState): void {
    this.currentSig = sig;
    this.syncDecalVisibilities(sig);
    this.sigController.scheduleRedrawAll(sig, () => this.requestRender());
  }

  updateLiveZoneSignature(placement: SignaturePlacement, draftLayer: SignatureZoneLayer): void {
    if (this.currentSig) {
      this.currentSig = {
        ...this.currentSig,
        zones: { ...this.currentSig.zones, [placement]: draftLayer },
        ...(this.currentSig.placement === placement ? draftLayer : {}),
      };
      this.syncDecalVisibilities(this.currentSig);
    }
    this.sigController.scheduleRedrawZone(placement, draftLayer, () => this.requestRender());
  }

  setAutoRotate(enabled: boolean): void {
    this.controls.autoRotate = enabled;
    this.requestRender();
  }

  setCameraPreset(view: CameraPresetId, model: ModelId = this.activeModel): void {
    const pose = getCameraPresetPose(view, model);
    this.controls.enabled = true;
    this.camTween.pos.set(pose.pos[0], pose.pos[1], pose.pos[2]);
    this.camTween.target.set(pose.target[0], pose.target[1], pose.target[2]);
    this.camTween.active = true;
    this.requestRender();
  }

  setCameraPoseImmediate(pose: CameraPose): void {
    this.camTween.active = false;
    this.camera.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
    this.controls.target.set(pose.target[0], pose.target[1], pose.target[2]);
    this.controls.update();
    this.requestRender();
  }

  hasActiveModel(): boolean {
    return this.activeCarRoot !== null;
  }

  getCameraPose(): CameraPose {
    return {
      pos: [this.camera.position.x, this.camera.position.y, this.camera.position.z],
      target: [this.controls.target.x, this.controls.target.y, this.controls.target.z],
    };
  }

  async capturePureTransparentCarPNG(
    modelCode: ModelId,
    paint: CarPaintConfig,
    finish: FinishType,
    sig: SignatureState
  ): Promise<{ dataUrl: string; blob: Blob }> {
    this.currentSig = sig;
    this.paintManager.applyPaint(modelCode, paint, finish);
    this.syncDecalVisibilities(sig);
    this.sigController.redrawAllHiResNow(sig);
    this.controls.update();

    const prevSize = new THREE.Vector2();
    this.renderer.getSize(prevSize);
    const prevPixelRatio = this.renderer.getPixelRatio();
    const prevAspect = this.camera.aspect;

    // Chuẩn Full HD sắc nét (1920 × 1080) — giảm ~45% dung lượng upload trên Wi-Fi đông người mà vẫn đảm bảo >= 1920x1080
    const finalW = 1920;
    const finalH = 1080;

    let blob: Blob;
    try {
      this.scene.background = null;
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(finalW, finalH, false);
      this.camera.aspect = finalW / finalH;
      this.camera.updateProjectionMatrix();
      this.renderer.render(this.scene, this.camera);

      const srcCanvas = this.renderer.domElement;
      // Chỉ mã hóa PNG 1 lần duy nhất bất đồng bộ (tránh nhân đôi CPU & RAM như toDataURL + toBlob)
      blob = await new Promise<Blob>((resolve, reject) => {
        srcCanvas.toBlob((b) => {
          if (b) resolve(b);
          else reject(new Error('Không thể kết xuất tệp PNG'));
        }, 'image/png');
      });
    } finally {
      this.renderer.setPixelRatio(prevPixelRatio);
      this.renderer.setSize(prevSize.x, prevSize.y, false);
      this.camera.aspect = prevAspect;
      this.camera.updateProjectionMatrix();
      this.renderer.render(this.scene, this.camera);
    }

    const dataUrl = URL.createObjectURL(blob);
    return { dataUrl, blob };
  }

  dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);

    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown, true);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointercancel', this.onPointerUp);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);

    this.controls.dispose();
    this.dracoLoader.dispose();
    this.lightingRig.dispose();
    this.sharedMaterials.dispose();
    this.paintManager.dispose();
    this.emblems.dispose();
    this.sigController.dispose();

    Object.values(this.loadedGroups).forEach((entry) => {
      entry?.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.geometry) {
          obj.geometry.dispose();
        }
      });
    });
    this.loadedGroups = {};

    this.renderer.dispose();
    if (dom.parentElement) dom.parentElement.removeChild(dom);
  }
}
