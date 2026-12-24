import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import type {
  CameraPose,
  CameraPresetId,
  CarPaintConfig,
  FinishType,
  ModelId,
  PaintZone,
  SignatureState,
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
import { buildAutoHoodDecalMesh, HoodSignatureTextureController } from './HoodSignatureDecal';
import { buildProceduralFallbackCar } from './ProceduralFallbackCar';
import { fetchModelBufferWithCache } from '../services/modelRepository';

export interface StudioEngineCallbacks {
  onZonePicked?: (zone: PaintZone) => void;
  onLoadingChange?: (loading: boolean, text?: string, progress?: number) => void;
  onModelReady?: (model: ModelId, fileName: string, isFallback: boolean) => void;
  onContextLostChange?: (lost: boolean) => void;
}

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/**
 * Engine WebGL 3D chống khựng giật (Zero-Jank Architecture) cho 200+ người dùng đồng thời:
 * - Zero-allocation render loop (không tạo Vector3 trong rAF -> 0 GC micro-stutters)
 * - Frame-rate independent exponential camera easing (mượt đều trên 60Hz, 120Hz, 144Hz)
 * - Exact velocity-based settle detection (không bị khựng đột ngột khi OrbitControls dừng quán tính)
 * - Pre-compile WebGL shaders trước khi hiển thị xe (triệt tiêu giật frame đầu khi đổi V23/V27)
 * - Dual-res signature texture (1024px realtime -> 2048px sắc nét khi dừng)
 * - Tự động tải sẵn ngầm tệp .glb thứ 2 lúc trình duyệt rảnh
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

  private loadedGroups: Partial<Record<ModelId, { group: THREE.Group; fileName: string; isFallback: boolean }>> = {};
  private activeCarRoot: THREE.Group | null = null;
  private activeModel: ModelId = 'V23';
  private loadSeq = 0;

  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();
  private downPt = { x: 0, y: 0 };

  // Scratch vectors reused in rAF (ZERO per-frame heap allocations!)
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
    // Khronos PBR Neutral preserves true-to-swatch car paint hue & saturation with zero color burning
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
    this.sigController = new HoodSignatureTextureController();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.85;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.02;
    this.controls.minDistance = 2.7;
    this.controls.maxDistance = 11.2;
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
    dom.addEventListener('pointerdown', this.onPointerDown, { passive: true });
    dom.addEventListener('pointerup', this.onPointerUp, { passive: true });
    dom.addEventListener('webglcontextlost', this.onContextLost, false);
    dom.addEventListener('webglcontextrestored', this.onContextRestored, false);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.downPt.x = e.clientX;
    this.downPt.y = e.clientY;
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (Math.hypot(e.clientX - this.downPt.x, e.clientY - this.downPt.y) > 5 || !this.activeCarRoot) {
      return;
    }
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
        // Frame-rate independent exponential smoothing (silky on 60Hz, 120Hz, 144Hz!)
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
    const alt: ModelId = currentModel === 'V23' ? 'V27' : 'V23';
    const run = () => {
      if (this.disposed || this.loadedGroups[alt]) return;
      void fetchModelBufferWithCache(alt);
    };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(run, { timeout: 3000 });
    } else {
      globalThis.setTimeout(run, 1800);
    }
  }

  async loadModel(
    modelCode: ModelId,
    paint: CarPaintConfig,
    finish: FinishType,
    sig: SignatureState
  ): Promise<void> {
    this.activeModel = modelCode;
    const mySeq = ++this.loadSeq;

    const cached = this.loadedGroups[modelCode];
    if (cached) {
      this.attachGroup(cached.group, modelCode, cached.fileName, cached.isFallback, paint, finish, sig);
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

        // Slice buffer so DRACOLoader worker transfer never detaches a shared inFlightLoads buffer
        const safeBuffer = fetched.buffer.slice(0);
        const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
          this.gltfLoader.parse(safeBuffer, '', resolve, reject);
        });

        if (mySeq !== this.loadSeq || this.disposed) return;

        await nextFrame();
        const prepared = this.prepareGltfScene(gltf.scene, modelCode, paintZones, meta.realLengthMeters);

        // Pre-compile shaders off-frame to eliminate first-frame stutter when switching models!
        this.scene.add(prepared);
        this.renderer.compile(this.scene, this.camera);
        this.scene.remove(prepared);

        if (mySeq !== this.loadSeq || this.disposed) return;

        this.loadedGroups[modelCode] = { group: prepared, fileName: fetched.fileName, isFallback: false };
        this.attachGroup(prepared, modelCode, fetched.fileName, false, paint, finish, sig);
        this.callbacks.onLoadingChange?.(false, '', 100);
        this.scheduleAlternatePrefetch(modelCode);
        return;
      }
    } catch (err) {
      console.warn(`[Studio3DEngine] Fallback triggered for ${modelCode}:`, err);
    }

    if (mySeq !== this.loadSeq || this.disposed) return;

    const fallbackGroup = buildProceduralFallbackCar(
      modelCode,
      paintZones,
      this.sharedMaterials,
      this.sigController.material
    );
    const label = `${modelCode} · Mẫu 3D Dự Phòng`;
    this.loadedGroups[modelCode] = { group: fallbackGroup, fileName: label, isFallback: true };
    this.attachGroup(fallbackGroup, modelCode, label, true, paint, finish, sig);
    this.callbacks.onLoadingChange?.(false, '', 100);
  }

  private prepareGltfScene(
    gltfScene: THREE.Group,
    modelCode: ModelId,
    paintZones: ReturnType<PaintMaterialManager['ensureForModel']>,
    realLengthMeters: number
  ): THREE.Group {
    const wrapper = new THREE.Group();
    wrapper.name = `Wrapper_${modelCode}`;

    const hoodMeshes = assignPaintZonesForGltfScene(gltfScene, modelCode, paintZones, this.sharedMaterials);
    normalizeVehicleOrientationAndScale(gltfScene, hoodMeshes, realLengthMeters);
    wrapper.add(gltfScene);

    stripUnwantedBadgesInWrapperSpace(wrapper, modelCode);
    attachAuthenticEmblemsToWrapper(wrapper, modelCode, this.emblems);

    if (hoodMeshes.length > 0) {
      const autoDecal = buildAutoHoodDecalMesh(wrapper, hoodMeshes, this.sigController.material);
      if (autoDecal) wrapper.add(autoDecal);
    }

    return wrapper;
  }

  private attachGroup(
    group: THREE.Group,
    modelCode: ModelId,
    fileName: string,
    isFallback: boolean,
    paint: CarPaintConfig,
    finish: FinishType,
    sig: SignatureState
  ): void {
    if (this.activeCarRoot) {
      this.scene.remove(this.activeCarRoot);
    }
    this.activeCarRoot = group;
    this.scene.add(group);
    this.paintManager.applyPaint(modelCode, paint, finish);
    this.sigController.redrawHiResNow(sig);
    this.callbacks.onModelReady?.(modelCode, fileName, isFallback);
    this.requestRender();
  }

  updatePaint(modelCode: ModelId, paint: CarPaintConfig, finish: FinishType): void {
    this.paintManager.applyPaint(modelCode, paint, finish);
    this.requestRender();
  }

  updateSignature(sig: SignatureState): void {
    this.sigController.scheduleRedraw(sig, () => this.requestRender());
  }

  setAutoRotate(enabled: boolean): void {
    this.controls.autoRotate = enabled;
    this.requestRender();
  }

  setCameraPreset(view: CameraPresetId, model: ModelId = this.activeModel): void {
    const pose = getCameraPresetPose(view, model);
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
    this.paintManager.applyPaint(modelCode, paint, finish);
    this.sigController.redrawHiResNow(sig);
    this.controls.update();
    this.scene.background = null;
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.render(this.scene, this.camera);

    const srcCanvas = this.renderer.domElement;
    // 1280px wide preserves crisp retina quality while cutting PNG upload payload ~35% on event 4G
    const maxW = 1280;
    let outCanvas: HTMLCanvasElement = srcCanvas;

    if (srcCanvas.width > maxW) {
      const ratio = maxW / srcCanvas.width;
      const resized = document.createElement('canvas');
      resized.width = maxW;
      resized.height = Math.round(srcCanvas.height * ratio);
      const rCtx = resized.getContext('2d');
      if (rCtx) {
        rCtx.imageSmoothingEnabled = true;
        rCtx.imageSmoothingQuality = 'high';
        rCtx.drawImage(srcCanvas, 0, 0, resized.width, resized.height);
        outCanvas = resized;
      }
    }

    const dataUrl = outCanvas.toDataURL('image/png');
    const blob = await new Promise<Blob>((resolve, reject) => {
      outCanvas.toBlob((b) => {
        if (b) resolve(b);
        else reject(new Error('Không thể kết xuất tệp PNG'));
      }, 'image/png');
    });

    return { dataUrl, blob };
  }

  dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);

    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerup', this.onPointerUp);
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
