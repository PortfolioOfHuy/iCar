import * as THREE from 'three';
import type { PaintZone, SignaturePlacement, SignatureState, SignatureZoneLayer } from '../domain/types';
import { drawChristmasSticker } from '../domain/christmasStickers';

export const ALL_SIGNATURE_PLACEMENTS: SignaturePlacement[] = ['hood', 'doorLeft', 'doorRight', 'rear'];

export interface SignatureDecalSurface {
  mesh: THREE.Mesh;
  placement: SignaturePlacement;
  aspect: number; // physical width / physical height in meters
}

export type SignatureDecalMap = Partial<Record<SignaturePlacement, SignatureDecalSurface>>;

export interface SurfaceFrameSpec {
  texW: number;
  texH: number;
  liveW: number;
  liveH: number;
  frameX: number;
  frameY: number;
  frameW: number;
  frameH: number;
  radius: number;
  offsetScaleX: number;
  offsetScaleY: number;
  xStretchComp: number;
  baseFontSize: number;
  drawPadScale: number;
}

export function getPlacementFrameSpec(placement: SignaturePlacement, aspect = 1): SurfaceFrameSpec {
  if (placement === 'hood') {
    return {
      texW: 2048,
      texH: 2048,
      liveW: 1024,
      liveH: 1024,
      frameX: 468,
      frameY: 380,
      frameW: 1112,
      frameH: 1320,
      radius: 92,
      offsetScaleX: 2.2,
      offsetScaleY: 2.6,
      xStretchComp: 1.0,
      baseFontSize: 240,
      drawPadScale: 2.05,
    };
  }
  if (placement === 'doorLeft' || placement === 'doorRight') {
    const texW = 3072;
    const texH = 1024;
    const texAspect = texW / texH; // 3.0
    const comp = Math.max(0.75, Math.min((aspect || 2.9) / texAspect, 1.5));
    return {
      texW,
      texH,
      liveW: 1536,
      liveH: 512,
      // Nằm gọn trên phần thân cửa phẳng bên dưới tay nắm cửa, tràn rộng đều cả cửa trước & cửa sau
      frameX: 150,
      frameY: 240,
      frameW: 2772,
      frameH: 700,
      radius: 48,
      offsetScaleX: 7.4,
      offsetScaleY: 2.1,
      xStretchComp: comp,
      baseFontSize: 270,
      drawPadScale: 2.6,
    };
  }
  // rear (Cốp Sau)
  const texW = 2048;
  const texH = 1024;
  const texAspect = texW / texH; // 2.0
  const comp = Math.max(0.75, Math.min((aspect || 1.9) / texAspect, 1.5));
  return {
    texW,
    texH,
    liveW: 1024,
    liveH: 512,
    frameX: 140,
    frameY: 110,
    frameW: 1768,
    frameH: 804,
    radius: 48,
    offsetScaleX: 4.8,
    offsetScaleY: 2.2,
    xStretchComp: comp,
    baseFontSize: 235,
    drawPadScale: 2.25,
  };
}

interface BuildSurfaceOpts {
  name: string;
  placement: SignaturePlacement;
  paintZone: PaintZone;
  sourceMeshes: THREE.Mesh[];
  decalMaterial: THREE.Material;
  normalOffset: number;
  acceptTri: (
    faceN: THREE.Vector3,
    nA: THREE.Vector3,
    nB: THREE.Vector3,
    nC: THREE.Vector3,
    cx: number,
    cy: number,
    cz: number
  ) => boolean;
  projectAxes: (x: number, y: number, z: number) => [number, number];
  flipU?: boolean;
  flipV?: boolean;
}

function buildProjectedSurfaceDecal(
  carWrapper: THREE.Group,
  opts: BuildSurfaceOpts
): SignatureDecalSurface | null {
  if (!opts.sourceMeshes || opts.sourceMeshes.length === 0) return null;
  carWrapper.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(carWrapper.matrixWorld).invert();

  const outPositions: number[] = [];
  const outNormals: number[] = [];
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const nA = new THREE.Vector3();
  const nB = new THREE.Vector3();
  const nC = new THREE.Vector3();
  const faceN = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();

  opts.sourceMeshes.forEach((srcMesh) => {
    const geo = srcMesh.geometry;
    if (!geo || !geo.attributes.position) return;
    const pos = geo.attributes.position;
    const nrm = geo.attributes.normal;
    const idx = geo.index;
    const matToWrapper = new THREE.Matrix4().multiplyMatrices(invRoot, srcMesh.matrixWorld);
    const normalMat = new THREE.Matrix3().getNormalMatrix(matToWrapper);

    const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
    for (let t = 0; t < triCount; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3;
      const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;

      vA.fromBufferAttribute(pos, i0).applyMatrix4(matToWrapper);
      vB.fromBufferAttribute(pos, i1).applyMatrix4(matToWrapper);
      vC.fromBufferAttribute(pos, i2).applyMatrix4(matToWrapper);

      e1.subVectors(vB, vA);
      e2.subVectors(vC, vA);
      faceN.crossVectors(e1, e2).normalize();

      if (nrm) {
        nA.fromBufferAttribute(nrm, i0).applyMatrix3(normalMat).normalize();
        nB.fromBufferAttribute(nrm, i1).applyMatrix3(normalMat).normalize();
        nC.fromBufferAttribute(nrm, i2).applyMatrix3(normalMat).normalize();
      } else {
        nA.copy(faceN);
        nB.copy(faceN);
        nC.copy(faceN);
      }

      const cx = (vA.x + vB.x + vC.x) / 3;
      const cy = (vA.y + vB.y + vC.y) / 3;
      const cz = (vA.z + vB.z + vC.z) / 3;

      if (!opts.acceptTri(faceN, nA, nB, nC, cx, cy, cz)) continue;

      const verts: Array<[THREE.Vector3, THREE.Vector3]> = [
        [vA, nA],
        [vB, nB],
        [vC, nC],
      ];
      for (const [v, n] of verts) {
        outPositions.push(
          v.x + n.x * opts.normalOffset,
          v.y + n.y * opts.normalOffset,
          v.z + n.z * opts.normalOffset
        );
        outNormals.push(n.x, n.y, n.z);
      }
    }
  });

  if (outPositions.length === 0) return null;

  let minH = 1e9;
  let maxH = -1e9;
  let minV = 1e9;
  let maxV = -1e9;

  for (let i = 0; i < outPositions.length; i += 3) {
    const [h, v] = opts.projectAxes(outPositions[i], outPositions[i + 1], outPositions[i + 2]);
    if (h < minH) minH = h;
    if (h > maxH) maxH = h;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }

  const spanH = Math.max(maxH - minH, 0.01);
  const spanV = Math.max(maxV - minV, 0.01);
  const uvs = new Float32Array((outPositions.length / 3) * 2);

  for (let i = 0, u = 0; i < outPositions.length; i += 3, u += 2) {
    const [h, v] = opts.projectAxes(outPositions[i], outPositions[i + 1], outPositions[i + 2]);
    uvs[u] = opts.flipU ? (maxH - h) / spanH : (h - minH) / spanH;
    uvs[u + 1] = opts.flipV ? (maxV - v) / spanV : (v - minV) / spanV;
  }

  const decalGeo = new THREE.BufferGeometry();
  decalGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(outPositions), 3));
  decalGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(outNormals), 3));
  decalGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

  const aspect = spanH / spanV;
  const decalMesh = new THREE.Mesh(decalGeo, opts.decalMaterial);
  decalMesh.name = opts.name;
  decalMesh.renderOrder = 4;
  decalMesh.visible = false;
  decalMesh.userData.paintZone = opts.paintZone;
  decalMesh.userData.signaturePlacement = opts.placement;
  decalMesh.userData.surfaceAspect = aspect;

  return { mesh: decalMesh, placement: opts.placement, aspect };
}

function computeMeshesWrapperBox(carWrapper: THREE.Group, meshes: THREE.Mesh[]): THREE.Box3 {
  carWrapper.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(carWrapper.matrixWorld).invert();
  const box = new THREE.Box3();
  const v = new THREE.Vector3();

  for (const m of meshes) {
    const pos = m.geometry?.attributes?.position;
    if (!pos) continue;
    const matToWrapper = new THREE.Matrix4().multiplyMatrices(invRoot, m.matrixWorld);
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    if (m.geometry.boundingBox) {
      const bb = m.geometry.boundingBox;
      const xs = [bb.min.x, bb.max.x];
      const ys = [bb.min.y, bb.max.y];
      const zs = [bb.min.z, bb.max.z];
      for (const x of xs) {
        for (const y of ys) {
          for (const z of zs) {
            v.set(x, y, z).applyMatrix4(matToWrapper);
            box.expandByPoint(v);
          }
        }
      }
    }
  }
  return box;
}

/**
 * Tự động tạo đầy đủ 4 lưới decal độc lập ôm sát bề mặt 3D của xe:
 * - hood (Nắp Capo)
 * - doorLeft (Cửa Trái · bên lái +X)
 * - doorRight (Cửa Phải · bên phụ -X)
 * - rear (Cốp Sau · đuôi xe -Z)
 */
export function buildAllSignatureDecalMeshes(
  carWrapper: THREE.Group,
  zones: { hoodMeshes: THREE.Mesh[]; doorMeshes: THREE.Mesh[]; bodyMeshes: THREE.Mesh[] },
  materialsByPlacement: Record<SignaturePlacement, THREE.Material>
): SignatureDecalMap {
  const decals: SignatureDecalMap = {};
  const allPaintMeshes = [...zones.hoodMeshes, ...zones.doorMeshes, ...zones.bodyMeshes];
  const carBox = computeMeshesWrapperBox(carWrapper, allPaintMeshes);
  const carMinY = Number.isFinite(carBox.min.y) ? carBox.min.y : 0;
  const carMaxY = Number.isFinite(carBox.max.y) ? carBox.max.y : 1.75;
  const carH = Math.max(carMaxY - carMinY, 1.0);

  if (zones.hoodMeshes.length > 0) {
    const hoodDecal = buildProjectedSurfaceDecal(carWrapper, {
      name: 'Car_Hood_Decal_Auto',
      placement: 'hood',
      paintZone: 'hood',
      sourceMeshes: zones.hoodMeshes,
      decalMaterial: materialsByPlacement.hood,
      normalOffset: 0.0018,
      acceptTri: (faceN, nA, nB, nC) =>
        faceN.y >= 0.45 && !(nA.y < 0.25 && nB.y < 0.25 && nC.y < 0.25),
      projectAxes: (x, _y, z) => [x, z],
      flipU: false,
      flipV: false,
    });
    if (hoodDecal) decals.hood = hoodDecal;
  }

  const doorSources = zones.doorMeshes.length > 0 ? zones.doorMeshes : zones.bodyMeshes;
  if (doorSources.length > 0) {
    const doorBox = computeMeshesWrapperBox(carWrapper, doorSources);
    const doorMinY = carMinY + carH * 0.14;
    const doorMaxY = carMinY + carH * 0.62;

    const leftDecal = buildProjectedSurfaceDecal(carWrapper, {
      name: 'Car_DoorLeft_Decal_Auto',
      placement: 'doorLeft',
      paintZone: 'doors',
      sourceMeshes: doorSources,
      decalMaterial: materialsByPlacement.doorLeft,
      normalOffset: 0.0022,
      acceptTri: (faceN, _nA, _nB, _nC, cx, cy) =>
        faceN.x >= 0.62 && cx >= doorBox.max.x - 0.18 && cy >= doorMinY && cy <= doorMaxY,
      projectAxes: (_x, y, z) => [z, y],
      flipU: true,
      flipV: true,
    });
    if (leftDecal) decals.doorLeft = leftDecal;

    const rightDecal = buildProjectedSurfaceDecal(carWrapper, {
      name: 'Car_DoorRight_Decal_Auto',
      placement: 'doorRight',
      paintZone: 'doors',
      sourceMeshes: doorSources,
      decalMaterial: materialsByPlacement.doorRight,
      normalOffset: 0.0022,
      acceptTri: (faceN, _nA, _nB, _nC, cx, cy) =>
        faceN.x <= -0.62 && cx <= doorBox.min.x + 0.18 && cy >= doorMinY && cy <= doorMaxY,
      projectAxes: (_x, y, z) => [z, y],
      flipU: false,
      flipV: true,
    });
    if (rightDecal) decals.doorRight = rightDecal;
  }

  const rearSources = [...zones.doorMeshes, ...zones.bodyMeshes];
  if (rearSources.length > 0) {
    const rearBox = computeMeshesWrapperBox(carWrapper, rearSources);
    const rearMinY = carMinY + carH * 0.2;
    const rearMaxY = carMinY + carH * 0.72;

    const rearDecal = buildProjectedSurfaceDecal(carWrapper, {
      name: 'Car_Rear_Decal_Auto',
      placement: 'rear',
      paintZone: 'body',
      sourceMeshes: rearSources,
      decalMaterial: materialsByPlacement.rear,
      normalOffset: 0.0025,
      acceptTri: (faceN, _nA, _nB, _nC, _cx, cy, cz) =>
        faceN.z <= -0.62 && cz <= rearBox.min.z + 0.36 && cy >= rearMinY && cy <= rearMaxY,
      projectAxes: (x, y) => [x, y],
      flipU: true,
      flipV: true,
    });
    if (rearDecal) decals.rear = rearDecal;
  }

  return decals;
}

export interface CanvasBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

interface StickerHitBound extends CanvasBounds {
  id: string;
}

interface ZoneTextureSlot {
  material: THREE.MeshPhysicalMaterial;
  liveCanvas: HTMLCanvasElement | null;
  liveCtx: CanvasRenderingContext2D | null;
  liveTexture: THREE.CanvasTexture | null;
  hiResCanvas: HTMLCanvasElement | null;
  hiResCtx: CanvasRenderingContext2D | null;
  hiResTexture: THREE.CanvasTexture | null;
  aspect: number;
  lastBounds: CanvasBounds | null;
  stickerBounds: StickerHitBound[];
  lastLayerRef: SignatureZoneLayer | null;
  pendingRaf: number | null;
  hiResTimer: number | null;
  latestLayer: SignatureZoneLayer | null;
}

function layerHasContent(layer: SignatureZoneLayer | null | undefined): boolean {
  if (!layer) return false;
  return (
    (layer.mode === 'type' && layer.text.trim().length > 0) ||
    (layer.mode === 'draw' && layer.strokes.length > 0) ||
    (Array.isArray(layer.stickers) && layer.stickers.length > 0)
  );
}

/**
 * Multi-Zone Razor-Sharp Signature Texture Controller:
 * - Quản lý đồng thời 4 vùng độc lập (Nắp Capo, Cửa Trái, Cửa Phải, Cốp Sau) với cấp phát texture lười (Lazy VRAM).
 * - Độ phân giải gốc theo tỉ lệ bề mặt (2048×2048 Capo, 3072×1024 Cửa, 2048×1024 Cốp) + lọc Anisotropy tối đa (16x)
 *   + bỏ bóng nhòe & thêm tự sáng viền mực (emissiveMap) giúp chữ trắng/vàng/cam/đen sắc nét như tem in thật.
 */
export class HoodSignatureTextureController {
  private maxAniso: number;
  private slots: Record<SignaturePlacement, ZoneTextureSlot>;
  readonly materials: Record<SignaturePlacement, THREE.MeshPhysicalMaterial>;

  constructor(maxAnisotropy = 8) {
    this.maxAniso = Math.max(1, maxAnisotropy);

    const makeSlot = (placement: SignaturePlacement): ZoneTextureSlot => ({
      material: new THREE.MeshPhysicalMaterial({
        name: `Mat_Signature_${placement}`,
        color: 0xffffff,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.24,
        transparent: true,
        alphaTest: 0.025,
        opacity: 1.0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        roughness: 0.2,
        metalness: 0.0,
        clearcoat: 0.35,
        clearcoatRoughness: 0.14,
        envMapIntensity: 0.42,
        side: THREE.DoubleSide,
      }),
      liveCanvas: null,
      liveCtx: null,
      liveTexture: null,
      hiResCanvas: null,
      hiResCtx: null,
      hiResTexture: null,
      aspect: placement === 'hood' ? 1.0 : placement === 'rear' ? 1.9 : 2.9,
      lastBounds: null,
      stickerBounds: [],
      lastLayerRef: null,
      pendingRaf: null,
      hiResTimer: null,
      latestLayer: null,
    });

    this.slots = {
      hood: makeSlot('hood'),
      doorLeft: makeSlot('doorLeft'),
      doorRight: makeSlot('doorRight'),
      rear: makeSlot('rear'),
    };

    this.materials = {
      hood: this.slots.hood.material,
      doorLeft: this.slots.doorLeft.material,
      doorRight: this.slots.doorRight.material,
      rear: this.slots.rear.material,
    };
  }

  setSurfaceAspects(decals: SignatureDecalMap): void {
    ALL_SIGNATURE_PLACEMENTS.forEach((p) => {
      const d = decals[p];
      if (d && Number.isFinite(d.aspect) && d.aspect > 0.2) {
        this.slots[p].aspect = d.aspect;
      }
    });
  }

  getActiveFrameSpec(placement: SignaturePlacement): SurfaceFrameSpec {
    return getPlacementFrameSpec(placement, this.slots[placement].aspect);
  }

  isUvNearSignature(placement: SignaturePlacement, u: number, v: number, padRatio = 0.08): boolean {
    const slot = this.slots[placement];
    if (!slot.lastBounds) return false;
    const spec = getPlacementFrameSpec(placement, slot.aspect);
    const px = u * spec.texW;
    const py = v * spec.texH;
    const padX = spec.texW * padRatio;
    const padY = spec.texH * padRatio;
    return (
      px >= slot.lastBounds.minX - padX &&
      px <= slot.lastBounds.maxX + padX &&
      py >= slot.lastBounds.minY - padY &&
      py <= slot.lastBounds.maxY + padY
    );
  }

  /** Tìm họa tiết Giáng Sinh nằm trên cùng tại tọa độ UV khi khách chạm/kéo trực tiếp lên xe 3D */
  pickStickerAtUv(placement: SignaturePlacement, u: number, v: number, padRatio = 0.045): string | null {
    const slot = this.slots[placement];
    if (slot.stickerBounds.length === 0) return null;
    const spec = getPlacementFrameSpec(placement, slot.aspect);
    const px = u * spec.texW;
    const py = v * spec.texH;
    const padX = spec.texW * padRatio;
    const padY = spec.texH * padRatio;
    for (let i = slot.stickerBounds.length - 1; i >= 0; i--) {
      const b = slot.stickerBounds[i];
      if (px >= b.minX - padX && px <= b.maxX + padX && py >= b.minY - padY && py <= b.maxY + padY) {
        return b.id;
      }
    }
    return null;
  }

  private ensureSlotCanvases(placement: SignaturePlacement, isHiRes: boolean): {
    ctx: CanvasRenderingContext2D | null;
    tex: THREE.CanvasTexture;
    w: number;
    h: number;
  } {
    const slot = this.slots[placement];
    const spec = getPlacementFrameSpec(placement, slot.aspect);

    if (isHiRes) {
      if (!slot.hiResCanvas || !slot.hiResTexture) {
        const c = document.createElement('canvas');
        c.width = spec.texW;
        c.height = spec.texH;
        const tex = new THREE.CanvasTexture(c);
        tex.flipY = false;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = this.maxAniso;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        slot.hiResCanvas = c;
        slot.hiResCtx = c.getContext('2d');
        slot.hiResTexture = tex;
      }
      return { ctx: slot.hiResCtx, tex: slot.hiResTexture, w: spec.texW, h: spec.texH };
    }

    if (!slot.liveCanvas || !slot.liveTexture) {
      const c = document.createElement('canvas');
      c.width = spec.liveW;
      c.height = spec.liveH;
      const tex = new THREE.CanvasTexture(c);
      tex.flipY = false;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = this.maxAniso;
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      slot.liveCanvas = c;
      slot.liveCtx = c.getContext('2d');
      slot.liveTexture = tex;
    }
    return { ctx: slot.liveCtx, tex: slot.liveTexture, w: spec.liveW, h: spec.liveH };
  }

  private bindTextureToSlot(slot: ZoneTextureSlot, tex: THREE.CanvasTexture): void {
    if (slot.material.map !== tex || slot.material.emissiveMap !== tex) {
      slot.material.map = tex;
      slot.material.emissiveMap = tex;
      slot.material.needsUpdate = true;
    }
  }

  private drawLayerToCanvas(
    placement: SignaturePlacement,
    ctx: CanvasRenderingContext2D,
    canvasW: number,
    canvasH: number,
    layer: SignatureZoneLayer
  ): void {
    const slot = this.slots[placement];
    const spec = getPlacementFrameSpec(placement, slot.aspect);
    const scaleX = canvasW / spec.texW;
    const scaleY = canvasH / spec.texH;

    ctx.clearRect(0, 0, canvasW, canvasH);

    const hasDrawn = layer.mode === 'draw' && layer.strokes.length > 0;
    const hasTyped = layer.mode === 'type' && layer.text.trim().length > 0;
    const stickers = Array.isArray(layer.stickers) ? layer.stickers : [];
    const hasStickers = stickers.length > 0;

    if (!hasDrawn && !hasTyped && !hasStickers) {
      slot.lastBounds = null;
      slot.stickerBounds = [];
      return;
    }

    const safeCanvasW = spec.frameW - 110;
    const safeCanvasH = spec.frameH - 110;
    const safeTextUncompressedW = safeCanvasW * spec.xStretchComp;

    ctx.save();
    ctx.scale(scaleX, scaleY);

    // Clip gọn trong khung phẳng của vùng đang chọn
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(spec.frameX, spec.frameY, spec.frameW, spec.frameH, spec.radius);
    } else {
      ctx.rect(spec.frameX, spec.frameY, spec.frameW, spec.frameH);
    }
    ctx.clip();

    const frameCenterX = spec.frameX + spec.frameW / 2;
    const frameCenterY = spec.frameY + spec.frameH / 2;

    // 1. Vẽ toàn bộ họa tiết trang trí Giáng Sinh (nằm gọn trong khung bề mặt, bù tỉ lệ trục X để không bị dẹt!)
    const nextStickerBounds: StickerHitBound[] = [];
    if (hasStickers) {
      const baseDiameter = placement === 'hood' ? 460 : placement === 'rear' ? 420 : 410;
      for (const st of stickers) {
        const sx = frameCenterX + st.x * spec.offsetScaleX;
        const sy = frameCenterY - st.y * spec.offsetScaleY;
        const size = baseDiameter * Math.max(0.3, Math.min(2.0, st.scale));

        ctx.save();
        ctx.translate(sx, sy);
        if (spec.xStretchComp !== 1.0) {
          ctx.scale(1 / spec.xStretchComp, 1);
        }
        ctx.rotate((st.rot * Math.PI) / 180);
        drawChristmasSticker(ctx, st.stickerId, size, st.tintColor || 'original');
        ctx.restore();

        const halfW = size / (2 * spec.xStretchComp);
        const halfH = size / 2;
        nextStickerBounds.push({
          id: st.id,
          minX: sx - halfW,
          maxX: sx + halfW,
          minY: sy - halfH,
          maxY: sy + halfH,
        });
      }
    }
    slot.stickerBounds = nextStickerBounds;

    if (!hasDrawn && !hasTyped) {
      slot.lastBounds = null;
      ctx.restore();
      return;
    }

    const cx = frameCenterX + layer.x * spec.offsetScaleX;
    const cy = frameCenterY - layer.y * spec.offsetScaleY;
    ctx.translate(cx, cy);

    if (spec.xStretchComp !== 1.0) {
      ctx.scale(1 / spec.xStretchComp, 1);
    }
    ctx.rotate((layer.rot * Math.PI) / 180);

    // Không dùng shadowBlur lớn (gây mờ chữ); chỉ dùng nét vector siêu sắc nét như decal in vinyl thật
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    if (hasDrawn) {
      const padW = 480;
      const padH = 165;
      const effScale = layer.scale * spec.drawPadScale;
      ctx.scale(effScale, effScale);

      let minPX = padW;
      let maxPX = 0;
      let minPY = padH;
      let maxPY = 0;

      for (const st of layer.strokes) {
        if (st.points.length < 2) continue;
        ctx.beginPath();
        ctx.strokeStyle = st.color;
        ctx.lineWidth = st.width * 1.45;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const p0 = st.points[0];
        ctx.moveTo(p0.x - padW / 2, p0.y - padH / 2);
        for (const pt of st.points) {
          if (pt.x < minPX) minPX = pt.x;
          if (pt.x > maxPX) maxPX = pt.x;
          if (pt.y < minPY) minPY = pt.y;
          if (pt.y > maxPY) maxPY = pt.y;
        }
        for (let i = 1; i < st.points.length - 1; i++) {
          const curr = st.points[i];
          const next = st.points[i + 1];
          const midX = (curr.x + next.x) * 0.5 - padW / 2;
          const midY = (curr.y + next.y) * 0.5 - padH / 2;
          ctx.quadraticCurveTo(curr.x - padW / 2, curr.y - padH / 2, midX, midY);
        }
        const last = st.points[st.points.length - 1];
        ctx.lineTo(last.x - padW / 2, last.y - padH / 2);
        ctx.stroke();
      }

      const halfW = (Math.max(maxPX - minPX, 80) * effScale) / (2 * spec.xStretchComp);
      const halfH = (Math.max(maxPY - minPY, 60) * effScale) / 2;
      slot.lastBounds = {
        minX: cx - halfW,
        maxX: cx + halfW,
        minY: cy - halfH,
        maxY: cy + halfH,
      };
    } else if (hasTyped) {
      const label = layer.text.trim();
      const baseFontSize = spec.baseFontSize;
      const lineHeight = baseFontSize * 1.18;

      ctx.font = `${baseFontSize}px "${layer.fontFamily}", cursive`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const measureVisualW = (str: string): number => {
        const m = ctx.measureText(str);
        return Math.max(
          m.width,
          (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || 0),
          1
        );
      };

      // Tự động xuống dòng theo khoảng trắng khi chữ chạm khung
      const maxLineWUnscaled = safeTextUncompressedW / Math.max(layer.scale, 0.4);
      const words = label.split(/\s+/).filter(Boolean);
      const lines: string[] = [];

      if (words.length <= 1) {
        lines.push(label);
      } else {
        let currentLine = words[0];
        for (let i = 1; i < words.length; i++) {
          const candidate = `${currentLine} ${words[i]}`;
          if (measureVisualW(candidate) <= maxLineWUnscaled) {
            currentLine = candidate;
          } else {
            lines.push(currentLine);
            currentLine = words[i];
          }
        }
        lines.push(currentLine);
      }

      let maxRenderedLineW = 1;
      for (const ln of lines) {
        const w = measureVisualW(ln);
        if (w > maxRenderedLineW) maxRenderedLineW = w;
      }
      const totalBlockH = (lines.length - 1) * lineHeight + baseFontSize * 1.05;

      const widthFit = safeTextUncompressedW / (maxRenderedLineW * layer.scale);
      const heightFit = safeCanvasH / (totalBlockH * layer.scale);
      const fitRatio = Math.min(1, widthFit, heightFit);
      const effectiveScale = layer.scale * fitRatio;

      ctx.scale(effectiveScale, effectiveScale);
      ctx.fillStyle = layer.color;

      const startY = -((lines.length - 1) * lineHeight) / 2;
      const strokeFactor = baseFontSize / 240;
      const extraStroke = Math.max(0, (layer.width - 2) * 1.9 * strokeFactor);

      if (extraStroke > 0.2) {
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = extraStroke;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.miterLimit = 2;
        lines.forEach((ln, idx) => {
          ctx.strokeText(ln, 0, startY + idx * lineHeight);
        });
      }

      lines.forEach((ln, idx) => {
        ctx.fillText(ln, 0, startY + idx * lineHeight);
      });

      const halfW = (maxRenderedLineW * effectiveScale) / (2 * spec.xStretchComp);
      const halfH = (totalBlockH * effectiveScale) / 2;
      slot.lastBounds = {
        minX: cx - halfW,
        maxX: cx + halfW,
        minY: cy - halfH,
        maxY: cy + halfH,
      };
    }

    ctx.restore();
  }

  /** Cập nhật tốc độ cao 60 FPS cho đúng vùng thay đổi (không vẽ lại thừa các vùng khác!). */
  scheduleRedrawAll(sig: SignatureState, onUpdated?: () => void): void {
    ALL_SIGNATURE_PLACEMENTS.forEach((p) => {
      const layer = sig.zones?.[p] || (p === sig.placement ? sig : null);
      if (!layer) return;
      const slot = this.slots[p];
      if (slot.lastLayerRef === layer) return;
      slot.lastLayerRef = layer;
      this.scheduleRedrawZone(p, layer, onUpdated);
    });
  }

  scheduleRedrawZone(
    placement: SignaturePlacement,
    layer: SignatureZoneLayer,
    onUpdated?: () => void
  ): void {
    const slot = this.slots[placement];
    slot.latestLayer = layer;
    slot.lastLayerRef = layer;

    if (slot.hiResTimer !== null) {
      window.clearTimeout(slot.hiResTimer);
      slot.hiResTimer = null;
    }

    if (!layerHasContent(layer)) {
      slot.lastBounds = null;
      slot.stickerBounds = [];
      if (slot.liveCtx && slot.liveCanvas) {
        slot.liveCtx.clearRect(0, 0, slot.liveCanvas.width, slot.liveCanvas.height);
        if (slot.liveTexture) slot.liveTexture.needsUpdate = true;
      }
      if (slot.hiResCtx && slot.hiResCanvas) {
        slot.hiResCtx.clearRect(0, 0, slot.hiResCanvas.width, slot.hiResCanvas.height);
        if (slot.hiResTexture) slot.hiResTexture.needsUpdate = true;
      }
      onUpdated?.();
      return;
    }

    if (slot.pendingRaf === null) {
      slot.pendingRaf = requestAnimationFrame(() => {
        slot.pendingRaf = null;
        if (!slot.latestLayer) return;
        const { ctx, tex, w, h } = this.ensureSlotCanvases(placement, false);
        if (!ctx) return;
        this.drawLayerToCanvas(placement, ctx, w, h, slot.latestLayer);
        tex.needsUpdate = true;
        this.bindTextureToSlot(slot, tex);
        onUpdated?.();
      });
    }

    slot.hiResTimer = window.setTimeout(() => {
      slot.hiResTimer = null;
      if (!slot.latestLayer) return;
      this.redrawZoneHiResNow(placement, slot.latestLayer);
      onUpdated?.();
    }, 120);
  }

  redrawZoneHiResNow(placement: SignaturePlacement, layer: SignatureZoneLayer): void {
    const slot = this.slots[placement];
    slot.latestLayer = layer;
    slot.lastLayerRef = layer;

    if (!layerHasContent(layer)) {
      slot.lastBounds = null;
      slot.stickerBounds = [];
      return;
    }

    const { ctx, tex, w, h } = this.ensureSlotCanvases(placement, true);
    if (!ctx) return;
    this.drawLayerToCanvas(placement, ctx, w, h, layer);
    tex.needsUpdate = true;
    this.bindTextureToSlot(slot, tex);
  }

  /** Render độ nét tối đa toàn bộ các vùng đang có nội dung (khi nạp xe & trước khi xuất PNG Full HD). */
  redrawAllHiResNow(sig: SignatureState): void {
    ALL_SIGNATURE_PLACEMENTS.forEach((p) => {
      const layer = sig.zones?.[p] || (p === sig.placement ? sig : null);
      if (layer) {
        this.redrawZoneHiResNow(p, layer);
      }
    });
  }

  dispose(): void {
    ALL_SIGNATURE_PLACEMENTS.forEach((p) => {
      const slot = this.slots[p];
      if (slot.pendingRaf !== null) cancelAnimationFrame(slot.pendingRaf);
      if (slot.hiResTimer !== null) window.clearTimeout(slot.hiResTimer);
      slot.liveTexture?.dispose();
      slot.hiResTexture?.dispose();
      slot.material.dispose();
    });
  }
}
