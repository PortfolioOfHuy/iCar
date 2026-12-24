import * as THREE from 'three';
import type { SignatureState } from '../domain/types';

/**
 * Tạo lưới decal Car_Hood_Decal_Auto ôm sát mặt cong Nắp Capo
 * (trích tam giác faceN.y >= 0.45, đẩy nổi +1.5mm theo pháp tuyến).
 */
export function buildAutoHoodDecalMesh(
  carWrapper: THREE.Group,
  hoodMeshes: THREE.Mesh[],
  decalMaterial: THREE.Material
): THREE.Mesh | null {
  if (!hoodMeshes || hoodMeshes.length === 0) return null;
  carWrapper.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(carWrapper.matrixWorld).invert();

  const topPositions: number[] = [];
  const topNormals: number[] = [];
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const nA = new THREE.Vector3();
  const nB = new THREE.Vector3();
  const nC = new THREE.Vector3();
  const faceN = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();

  hoodMeshes.forEach((hm) => {
    const geo = hm.geometry;
    if (!geo || !geo.attributes.position) return;
    const pos = geo.attributes.position;
    const nrm = geo.attributes.normal;
    const idx = geo.index;
    const matToWrapper = new THREE.Matrix4().multiplyMatrices(invRoot, hm.matrixWorld);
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
      if (faceN.y < 0.45) continue;

      if (nrm) {
        nA.fromBufferAttribute(nrm, i0).applyMatrix3(normalMat).normalize();
        nB.fromBufferAttribute(nrm, i1).applyMatrix3(normalMat).normalize();
        nC.fromBufferAttribute(nrm, i2).applyMatrix3(normalMat).normalize();
        if (nA.y < 0.25 && nB.y < 0.25 && nC.y < 0.25) continue;
      } else {
        nA.copy(faceN);
        nB.copy(faceN);
        nC.copy(faceN);
      }

      const verts: Array<[THREE.Vector3, THREE.Vector3]> = [
        [vA, nA],
        [vB, nB],
        [vC, nC],
      ];
      for (const [v, n] of verts) {
        topPositions.push(v.x + n.x * 0.0015, v.y + n.y * 0.0015, v.z + n.z * 0.0015);
        topNormals.push(n.x, n.y, n.z);
      }
    }
  });

  if (topPositions.length === 0) return null;

  let minX = 1e9;
  let maxX = -1e9;
  let minZ = 1e9;
  let maxZ = -1e9;
  for (let i = 0; i < topPositions.length; i += 3) {
    const x = topPositions[i];
    const z = topPositions[i + 2];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  const spanX = Math.max(maxX - minX, 0.01);
  const spanZ = Math.max(maxZ - minZ, 0.01);
  const uvs = new Float32Array((topPositions.length / 3) * 2);

  for (let i = 0, u = 0; i < topPositions.length; i += 3, u += 2) {
    // Nhìn từ trước đầu xe (+Z nhìn về -Z): bên Trái màn hình là -X (minX -> u=0), bên Phải là +X (maxX -> u=1)
    uvs[u] = (topPositions[i] - minX) / spanX;
    uvs[u + 1] = (topPositions[i + 2] - minZ) / spanZ;
  }

  const decalGeo = new THREE.BufferGeometry();
  decalGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(topPositions), 3));
  decalGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(topNormals), 3));
  decalGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

  const decalMesh = new THREE.Mesh(decalGeo, decalMaterial);
  decalMesh.name = 'Car_Hood_Decal_Auto';
  decalMesh.renderOrder = 3;
  decalMesh.userData.paintZone = 'hood';
  return decalMesh;
}

/**
 * Dual-Resolution Adaptive Signature Texture Controller:
 * - Khi đang vẽ tay hoặc kéo thanh trượt liên tục: render trên 1024x1024 (nhanh gấp 4 lần -> 60 FPS không khựng!).
 * - Sau khi dừng thao tác 180ms hoặc lúc chụp PNG xuất ảnh: tự nâng lên sắc nét 2048x2048.
 */
export class HoodSignatureTextureController {
  private liveCanvas: HTMLCanvasElement;
  private liveCtx: CanvasRenderingContext2D | null;
  private liveTexture: THREE.CanvasTexture;

  private hiResCanvas: HTMLCanvasElement;
  private hiResCtx: CanvasRenderingContext2D | null;
  private hiResTexture: THREE.CanvasTexture;

  readonly material: THREE.MeshPhysicalMaterial;

  private pendingRaf: number | null = null;
  private hiResTimer: number | null = null;
  private latestSig: SignatureState | null = null;

  constructor() {
    this.liveCanvas = document.createElement('canvas');
    this.liveCanvas.width = 1024;
    this.liveCanvas.height = 1024;
    this.liveCtx = this.liveCanvas.getContext('2d');
    this.liveTexture = new THREE.CanvasTexture(this.liveCanvas);
    this.liveTexture.flipY = false;
    this.liveTexture.colorSpace = THREE.SRGBColorSpace;
    this.liveTexture.generateMipmaps = false;
    this.liveTexture.minFilter = THREE.LinearFilter;

    this.hiResCanvas = document.createElement('canvas');
    this.hiResCanvas.width = 2048;
    this.hiResCanvas.height = 2048;
    this.hiResCtx = this.hiResCanvas.getContext('2d');
    this.hiResTexture = new THREE.CanvasTexture(this.hiResCanvas);
    this.hiResTexture.flipY = false;
    this.hiResTexture.colorSpace = THREE.SRGBColorSpace;

    this.material = new THREE.MeshPhysicalMaterial({
      name: 'Mat_Signature_Decal',
      color: 0xffffff,
      map: this.hiResTexture,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      roughness: 0.22,
      metalness: 0.06,
      clearcoat: 0.65,
      envMapIntensity: 0.52,
      side: THREE.DoubleSide,
    });
  }

  private drawToCanvas(ctx: CanvasRenderingContext2D, size: number, s: SignatureState): void {
    const scaleFactor = size / 2048;
    ctx.clearRect(0, 0, size, size);

    const hasDrawn = s.mode === 'draw' && s.strokes.length > 0;
    const hasTyped = s.mode === 'type' && s.text.trim().length > 0;
    if (!hasDrawn && !hasTyped) return;

    // Khung phẳng trung tâm Nắp Capo (nằm gọn giữa 2 đường gân nổi trái/phải & mép trên/dưới trên canvas 2048x2048)
    const FRAME_X = 468;
    const FRAME_Y = 380;
    const FRAME_W = 1112;
    const FRAME_H = 1320;
    const SAFE_TEXT_MAX_W = 1000;

    ctx.save();
    ctx.scale(scaleFactor, scaleFactor);

    // Clip mềm theo đúng dáng khung bo góc giữa Nắp Capo để chữ/nét vẽ không bao giờ tràn ra gân nổi hay ra ngoài xe
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(FRAME_X, FRAME_Y, FRAME_W, FRAME_H, 92);
    } else {
      ctx.rect(FRAME_X, FRAME_Y, FRAME_W, FRAME_H);
    }
    ctx.clip();

    const frameCenterX = FRAME_X + FRAME_W / 2;
    const frameCenterY = FRAME_Y + FRAME_H / 2;
    const cx = frameCenterX + s.x * 2.2;
    const cy = frameCenterY - s.y * 2.6;
    ctx.translate(cx, cy);
    ctx.rotate((s.rot * Math.PI) / 180);

    ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;

    if (hasDrawn) {
      ctx.scale(s.scale, s.scale);
      const padW = 480;
      const padH = 165;
      // Scale 2.05 giúp toàn bộ bảng vẽ 480px nằm gọn đẹp (~984px) trong khung trung tâm Nắp Capo
      ctx.scale(2.05, 2.05);
      for (const st of s.strokes) {
        if (st.points.length < 2) continue;
        ctx.beginPath();
        ctx.strokeStyle = st.color;
        ctx.lineWidth = st.width * 1.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const p0 = st.points[0];
        ctx.moveTo(p0.x - padW / 2, p0.y - padH / 2);
        // Quadratic Bezier smoothing for organic calligraphy strokes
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
    } else if (hasTyped) {
      const label = s.text.trim();
      const baseFontSize = 240;
      ctx.font = `${baseFontSize}px "${s.fontFamily}", cursive`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Đo cả bề rộng thực tế lẫn đuôi nét chữ ký (swash) để tự động co giãn vừa khít trong khung Capo
      const m = ctx.measureText(label);
      const visualW = Math.max(
        m.width,
        (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || 0),
        1
      );
      const desiredW = visualW * s.scale;
      const maxAllowedW = s.scale > 1 ? Math.min(FRAME_W - 56, SAFE_TEXT_MAX_W * 1.05) : SAFE_TEXT_MAX_W;
      const fitRatio = desiredW > maxAllowedW ? maxAllowedW / desiredW : 1;
      const effectiveScale = s.scale * fitRatio;

      ctx.scale(effectiveScale, effectiveScale);
      ctx.fillStyle = s.color;

      const extraStroke = Math.max(0, (s.width - 2) * 1.8);
      if (extraStroke > 0.2) {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = extraStroke;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.miterLimit = 2;
        ctx.strokeText(label, 0, 0);
        // Disable shadow on inner fill pass so the outer stroke casts one clean shadow
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
      }
      ctx.fillText(label, 0, 0);
    }

    ctx.restore();
  }

  /** Cập nhật tốc độ cao 60 FPS khi đang vẽ tay / kéo slider (dùng 1024x1024 rồi tự nét lại 2048x2048 sau 180ms). */
  scheduleRedraw(sig: SignatureState, onUpdated?: () => void): void {
    this.latestSig = sig;
    if (this.hiResTimer !== null) {
      window.clearTimeout(this.hiResTimer);
      this.hiResTimer = null;
    }

    if (this.pendingRaf === null) {
      this.pendingRaf = requestAnimationFrame(() => {
        this.pendingRaf = null;
        if (!this.latestSig || !this.liveCtx) return;
        this.drawToCanvas(this.liveCtx, 1024, this.latestSig);
        this.liveTexture.needsUpdate = true;
        if (this.material.map !== this.liveTexture) {
          this.material.map = this.liveTexture;
          this.material.needsUpdate = true;
        }
        onUpdated?.();
      });
    }

    this.hiResTimer = window.setTimeout(() => {
      this.hiResTimer = null;
      if (!this.latestSig) return;
      this.redrawHiResNow(this.latestSig);
      onUpdated?.();
    }, 180);
  }

  /** Render độ nét tối đa 2048x2048 (dùng khi hoàn tất thao tác & chụp PNG). */
  redrawHiResNow(s: SignatureState): void {
    if (!this.hiResCtx) return;
    this.drawToCanvas(this.hiResCtx, 2048, s);
    this.hiResTexture.needsUpdate = true;
    if (this.material.map !== this.hiResTexture) {
      this.material.map = this.hiResTexture;
      this.material.needsUpdate = true;
    }
  }

  dispose(): void {
    if (this.pendingRaf !== null) {
      cancelAnimationFrame(this.pendingRaf);
      this.pendingRaf = null;
    }
    if (this.hiResTimer !== null) {
      window.clearTimeout(this.hiResTimer);
      this.hiResTimer = null;
    }
    this.liveTexture.dispose();
    this.hiResTexture.dispose();
    this.material.dispose();
  }
}
