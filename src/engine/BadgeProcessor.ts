import * as THREE from 'three';
import type { ModelId } from '../domain/types';

export interface EmblemMaterials {
  blackIcaurBadge: THREE.MeshPhysicalMaterial;
  silverIcaurBadge: THREE.MeshPhysicalMaterial;
  rearComboBadge: THREE.MeshPhysicalMaterial;
  sideV23Badge: THREE.MeshPhysicalMaterial;
  v23Plate: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

function drawV23EmblemGlyphs(ctx: CanvasRenderingContext2D, fillHex: string): void {
  ctx.fillStyle = fillHex;
  const fp = (pts: Array<[number, number]>) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fill();
  };
  fp([
    [96, 48],
    [332, 48],
    [214, 198],
  ]);
  fp([
    [76, 78],
    [76, 208],
    [182, 208],
  ]);
  fp([
    [352, 78],
    [352, 208],
    [246, 208],
  ]);
  fp([
    [386, 48],
    [638, 48],
    [656, 66],
    [656, 128],
    [638, 145],
    [432, 145],
    [432, 172],
    [656, 172],
    [656, 208],
    [386, 208],
    [386, 124],
    [404, 108],
    [610, 108],
    [610, 84],
    [386, 84],
  ]);
  fp([
    [688, 48],
    [932, 48],
    [950, 66],
    [950, 118],
    [934, 128],
    [950, 138],
    [950, 190],
    [932, 208],
    [688, 208],
    [688, 172],
    [904, 172],
    [904, 144],
    [724, 144],
    [724, 112],
    [904, 112],
    [904, 84],
    [688, 84],
  ]);
}

export function createAuthenticEmblemMaterials(
  renderer: THREE.WebGLRenderer,
  onTextureReady?: () => void
): EmblemMaterials {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const makeDecalMat = (tex: THREE.CanvasTexture, name: string, metal = 0.15, rough = 0.22) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    return new THREE.MeshPhysicalMaterial({
      name,
      color: 0xffffff,
      map: tex,
      transparent: true,
      alphaTest: 0.05,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      roughness: rough,
      metalness: metal,
      clearcoat: 0.9,
      side: THREE.DoubleSide,
    });
  };

  // Biển số Showroom V23
  const cPlate = document.createElement('canvas');
  cPlate.width = 1024;
  cPlate.height = 256;
  const pCtx = cPlate.getContext('2d');
  if (pCtx) {
    pCtx.fillStyle = '#14171c';
    pCtx.fillRect(0, 0, 1024, 256);
    pCtx.lineWidth = 10;
    pCtx.strokeStyle = '#2a303a';
    pCtx.strokeRect(5, 5, 1014, 246);
    pCtx.save();
    pCtx.translate(512, 128);
    pCtx.scale(0.56, 0.56);
    pCtx.translate(-512, -128);
    drawV23EmblemGlyphs(pCtx, '#F4F6FA');
    pCtx.restore();
  }
  const texPlate = new THREE.CanvasTexture(cPlate);
  texPlate.colorSpace = THREE.SRGBColorSpace;
  texPlate.anisotropy = maxAniso;
  const v23Plate = new THREE.MeshPhysicalMaterial({
    name: 'Mat_Showroom_V23_Plate',
    color: 0xffffff,
    map: texPlate,
    roughness: 0.28,
    metalness: 0.1,
    clearcoat: 0.7,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    side: THREE.DoubleSide,
  });

  const cBlack = document.createElement('canvas');
  cBlack.width = 1024;
  cBlack.height = 224;
  const texBlack = new THREE.CanvasTexture(cBlack);
  const blackIcaurBadge = makeDecalMat(texBlack, 'Mat_Authentic_Black_Icaur', 0.14, 0.22);

  const cSilver = document.createElement('canvas');
  cSilver.width = 1024;
  cSilver.height = 224;
  const texSilver = new THREE.CanvasTexture(cSilver);
  const silverIcaurBadge = makeDecalMat(texSilver, 'Mat_Authentic_Silver_Icaur', 0.65, 0.18);

  const cCombo = document.createElement('canvas');
  cCombo.width = 1660;
  cCombo.height = 224;
  const texCombo = new THREE.CanvasTexture(cCombo);
  const rearComboBadge = makeDecalMat(texCombo, 'Mat_Authentic_Rear_Icaur_V23', 0.14, 0.22);

  const cSideV23 = document.createElement('canvas');
  cSideV23.width = 1024;
  cSideV23.height = 256;
  const s23ctx = cSideV23.getContext('2d');
  if (s23ctx) {
    s23ctx.clearRect(0, 0, 1024, 256);
    drawV23EmblemGlyphs(s23ctx, '#111317');
  }
  const texSideV23 = new THREE.CanvasTexture(cSideV23);
  const sideV23Badge = makeDecalMat(texSideV23, 'Mat_Authentic_Side_V23', 0.14, 0.22);

  const img = new Image();
  img.onload = () => {
    const bctx = cBlack.getContext('2d');
    if (bctx) {
      bctx.clearRect(0, 0, 1024, 224);
      bctx.drawImage(img, 0, 0, 1024, 224);
      bctx.globalCompositeOperation = 'source-in';
      bctx.fillStyle = '#111317';
      bctx.fillRect(0, 0, 1024, 224);
      texBlack.needsUpdate = true;
    }

    const sctx = cSilver.getContext('2d');
    if (sctx) {
      sctx.clearRect(0, 0, 1024, 224);
      sctx.drawImage(img, 0, 0, 1024, 224);
      sctx.globalCompositeOperation = 'source-in';
      sctx.fillStyle = '#EFF3FA';
      sctx.fillRect(0, 0, 1024, 224);
      texSilver.needsUpdate = true;
    }

    const cctx = cCombo.getContext('2d');
    if (cctx) {
      cctx.clearRect(0, 0, 1660, 224);
      cctx.drawImage(cBlack, 0, 10, 980, 204);
      cctx.save();
      cctx.translate(1035, 16);
      cctx.scale(0.62, 0.78);
      drawV23EmblemGlyphs(cctx, '#111317');
      cctx.restore();
      texCombo.needsUpdate = true;
    }

    onTextureReady?.();
  };
  img.src = '/assets/icaur-front-logo.png';

  return {
    blackIcaurBadge,
    silverIcaurBadge,
    rearComboBadge,
    sideV23Badge,
    v23Plate,
    dispose: () => {
      [texPlate, texBlack, texSilver, texCombo, texSideV23].forEach((t) => t.dispose());
      [v23Plate, blackIcaurBadge, silverIcaurBadge, rearComboBadge, sideV23Badge].forEach((m) => m.dispose());
    },
  };
}

type QuadDef =
  | [[number, number, number], [number, number, number], [number, number, number], [number, number, number]]
  | {
      q: [[number, number, number], [number, number, number], [number, number, number], [number, number, number]];
      u?: [number, number];
    };

function createDecalQuadMesh(name: string, material: THREE.Material, quadsList: QuadDef[]): THREE.Mesh {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();

  quadsList.forEach((item, qi) => {
    const q = Array.isArray(item) ? item : item.q;
    const u0 = Array.isArray(item) || !item.u ? 0 : item.u[0];
    const u1 = Array.isArray(item) || !item.u ? 1 : item.u[1];

    v0.set(q[0][0], q[0][1], q[0][2]);
    v1.set(q[1][0], q[1][1], q[1][2]);
    v2.set(q[2][0], q[2][1], q[2][2]);
    e1.subVectors(v1, v0);
    e2.subVectors(v2, v0);
    fn.crossVectors(e1, e2).normalize();

    for (let k = 0; k < 4; k++) {
      positions.push(q[k][0], q[k][1], q[k][2]);
      normals.push(fn.x, fn.y, fn.z);
    }
    uvs.push(u0, 0, u1, 0, u1, 1, u0, 1);
    const base = qi * 4;
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(normals), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  geo.setIndex(indices);

  const m = new THREE.Mesh(geo, material);
  m.name = name;
  m.renderOrder = 3;
  return m;
}

interface KillBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

/**
 * Lọc xóa chữ "奇瑞汽车", "iCAR" nội địa cũ, ô decal xám rỗng & biển trắng plate01
 * mà bảo toàn đầy đủ geometry.groups (chính xác 1:1 Ver 23).
 */
export function stripUnwantedBadgesInWrapperSpace(carWrapper: THREE.Group, modelCode: ModelId): void {
  carWrapper.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(carWrapper.matrixWorld).invert();

  const killBoxes: KillBox[] =
    modelCode === 'V23'
      ? [
          { minX: -0.56, maxX: -0.4, minY: 0.77, maxY: 0.83, minZ: -2.02, maxZ: -1.97 },
          { minX: 0.265, maxX: 0.555, minY: 0.77, maxY: 0.83, minZ: -2.02, maxZ: -1.97 },
          { minX: -0.405, maxX: -0.105, minY: 1.105, maxY: 1.225, minZ: -2.15, maxZ: -2.105 },
          { minX: -0.34, maxX: -0.12, minY: 0.84, maxY: 0.905, minZ: 1.968, maxZ: 2.01 },
          { minX: 0.72, maxX: 0.77, minY: 1.33, maxY: 1.46, minZ: -1.65, maxZ: -1.22 },
          { minX: -0.77, maxX: -0.72, minY: 1.33, maxY: 1.46, minZ: -1.65, maxZ: -1.22 },
        ]
      : [
          { minX: -0.4, maxX: -0.175, minY: 0.945, maxY: 1.01, minZ: 2.395, maxZ: 2.455 },
          { minX: -0.515, maxX: -0.36, minY: 0.87, maxY: 0.92, minZ: -2.215, maxZ: -2.17 },
        ];

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();

  carWrapper.traverse((ch) => {
    if (!(ch instanceof THREE.Mesh) || !ch.visible) return;
    if (ch.userData.paintZone || ch.userData.isOfficialEmblem) return;

    const nm = (ch.name || '').toLowerCase();
    const m = Array.isArray(ch.material) ? ch.material[0] : ch.material;
    const mn = (m && 'name' in m ? m.name || '' : '').toLowerCase();

    if (modelCode === 'V23' && (nm === 'skel_high_0_76' || mn.includes('plate01'))) {
      ch.visible = false;
      return;
    }

    const isMergedBase = nm === 'car_base' || nm.startsWith('car_base_');
    const geo = ch.geometry;
    if (!geo || !geo.attributes.position) return;

    const matToWrapper = new THREE.Matrix4().multiplyMatrices(invRoot, ch.matrixWorld);
    const pos = geo.attributes.position;
    const idx = geo.index;
    const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
    if (triCount === 0) return;

    // Fast AABB early-reject: skip meshes whose bounding box doesn't intersect any killBox (~10x faster CAD prep!)
    if (!geo.boundingBox) geo.computeBoundingBox();
    if (geo.boundingBox) {
      const worldBox = geo.boundingBox.clone().applyMatrix4(matToWrapper);
      let intersectsAny = false;
      for (let b = 0; b < killBoxes.length; b++) {
        const kb = killBoxes[b];
        if (
          worldBox.max.x >= kb.minX &&
          worldBox.min.x <= kb.maxX &&
          worldBox.max.y >= kb.minY &&
          worldBox.min.y <= kb.maxY &&
          worldBox.max.z >= kb.minZ &&
          worldBox.min.z <= kb.maxZ
        ) {
          intersectsAny = true;
          break;
        }
      }
      if (!intersectsAny && isMergedBase && modelCode === 'V23') {
        if (
          worldBox.max.x >= 0.08 &&
          worldBox.min.x <= 0.4 &&
          worldBox.max.z >= -2.015 &&
          worldBox.min.z <= -1.97
        ) {
          intersectsAny = true;
        }
      }
      if (!intersectsAny) return;
    }

    let removedCount = 0;
    const keptIndices: number[] = [];

    for (let t = 0; t < triCount; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3;
      const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;

      vA.fromBufferAttribute(pos, i0).applyMatrix4(matToWrapper);
      vB.fromBufferAttribute(pos, i1).applyMatrix4(matToWrapper);
      vC.fromBufferAttribute(pos, i2).applyMatrix4(matToWrapper);

      const cx = (vA.x + vB.x + vC.x) / 3;
      const cy = (vA.y + vB.y + vC.y) / 3;
      const cz = (vA.z + vB.z + vC.z) / 3;

      let kill = false;
      for (let b = 0; b < killBoxes.length; b++) {
        const kb = killBoxes[b];
        if (cx >= kb.minX && cx <= kb.maxX && cy >= kb.minY && cy <= kb.maxY && cz >= kb.minZ && cz <= kb.maxZ) {
          kill = true;
          break;
        }
      }

      if (!kill && isMergedBase && modelCode === 'V23') {
        const maxY = Math.max(vA.y, vB.y, vC.y);
        const minY = Math.min(vA.y, vB.y, vC.y);
        if (
          cx > 0.08 &&
          cx < 0.4 &&
          cz > -2.015 &&
          cz < -1.97 &&
          (maxY > 1.163 || minY < 1.054) &&
          maxY - minY > 0.12
        ) {
          kill = true;
        }
      }

      if (kill) {
        removedCount++;
      } else {
        keptIndices.push(i0, i1, i2);
      }
    }

    if (removedCount > 0) {
      const newGeo = geo.clone();
      newGeo.setIndex(keptIndices);

      if (newGeo.groups && newGeo.groups.length > 1 && idx) {
        const rebuiltIndices: number[] = [];
        const rebuiltGroups: Array<{ start: number; count: number; materialIndex: number }> = [];
        newGeo.clearGroups();
        for (let g = 0; g < geo.groups.length; g++) {
          const grp = geo.groups[g];
          const gStart = rebuiltIndices.length;
          const triStart = Math.floor(grp.start / 3);
          const triEnd = Math.floor((grp.start + grp.count) / 3);
          for (let t = triStart; t < triEnd; t++) {
            const gi0 = idx.getX(t * 3);
            const gi1 = idx.getX(t * 3 + 1);
            const gi2 = idx.getX(t * 3 + 2);
            vA.fromBufferAttribute(pos, gi0).applyMatrix4(matToWrapper);
            vB.fromBufferAttribute(pos, gi1).applyMatrix4(matToWrapper);
            vC.fromBufferAttribute(pos, gi2).applyMatrix4(matToWrapper);
            const cx = (vA.x + vB.x + vC.x) / 3;
            const cy = (vA.y + vB.y + vC.y) / 3;
            const cz = (vA.z + vB.z + vC.z) / 3;
            let kill = false;
            for (let b = 0; b < killBoxes.length; b++) {
              const kb = killBoxes[b];
              if (cx >= kb.minX && cx <= kb.maxX && cy >= kb.minY && cy <= kb.maxY && cz >= kb.minZ && cz <= kb.maxZ) {
                kill = true;
                break;
              }
            }
            if (!kill && isMergedBase && modelCode === 'V23' && grp.materialIndex !== undefined) {
              const matSlot = Array.isArray(ch.material) ? ch.material[grp.materialIndex] : undefined;
              const matNameGrp = (matSlot && 'name' in matSlot ? matSlot.name || '' : '').toLowerCase();
              if (matNameGrp.includes('plate')) kill = true;
            }
            if (!kill) rebuiltIndices.push(gi0, gi1, gi2);
          }
          const gCount = rebuiltIndices.length - gStart;
          if (gCount > 0 && grp.materialIndex !== undefined) {
            rebuiltGroups.push({ start: gStart, count: gCount, materialIndex: grp.materialIndex });
          }
        }
        newGeo.setIndex(rebuiltIndices);
        rebuiltGroups.forEach((rg) => newGeo.addGroup(rg.start, rg.count, rg.materialIndex));
      }
      geo.dispose();
      ch.geometry = newGeo;
    }
  });
}

export function attachAuthenticEmblemsToWrapper(
  carWrapper: THREE.Group,
  modelCode: ModelId,
  emblems: EmblemMaterials
): void {
  if (modelCode === 'V23') {
    const mFrontAndBox = createDecalQuadMesh('Auto_V23_Icaur_Badges', emblems.blackIcaurBadge, [
      [
        [-0.3315, 0.8519, 1.986],
        [-0.1212, 0.8519, 1.9972],
        [-0.1212, 0.8955, 1.9972],
        [-0.3315, 0.8955, 1.986],
      ],
      [
        [-0.1793, 1.0942, -2.1415],
        [-0.4023, 1.0942, -2.1328],
        [-0.4023, 1.1408, -2.1328],
        [-0.1793, 1.1408, -2.1415],
      ],
    ]);
    mFrontAndBox.userData.isOfficialEmblem = true;
    carWrapper.add(mFrontAndBox);

    const mRearCombo = createDecalQuadMesh('Auto_V23_Rear_Combo', emblems.rearComboBadge, [
      [
        [0.5351, 0.7869, -2.0012],
        [0.2763, 0.7869, -2.008],
        [0.2763, 0.818, -2.008],
        [0.5351, 0.818, -2.0012],
      ],
    ]);
    mRearCombo.userData.isOfficialEmblem = true;
    carWrapper.add(mRearCombo);

    const mSideV23 = createDecalQuadMesh('Auto_V23_Side_Pillar_Badges', emblems.sideV23Badge, [
      {
        q: [
          [0.7492, 1.3502, -1.246],
          [0.7487, 1.3502, -1.3317],
          [0.7378, 1.4349, -1.3317],
          [0.738, 1.4349, -1.246],
        ],
        u: [0.0, 0.25],
      },
      {
        q: [
          [0.7487, 1.3502, -1.3317],
          [0.7466, 1.3502, -1.4173],
          [0.7375, 1.4349, -1.4173],
          [0.7378, 1.4349, -1.3317],
        ],
        u: [0.25, 0.5],
      },
      {
        q: [
          [0.7466, 1.3502, -1.4173],
          [0.744, 1.3502, -1.503],
          [0.7353, 1.4349, -1.503],
          [0.7375, 1.4349, -1.4173],
        ],
        u: [0.5, 0.75],
      },
      {
        q: [
          [0.744, 1.3502, -1.503],
          [0.7422, 1.3502, -1.5886],
          [0.7323, 1.4349, -1.5886],
          [0.7353, 1.4349, -1.503],
        ],
        u: [0.75, 1.0],
      },
      {
        q: [
          [-0.7422, 1.3502, -1.5886],
          [-0.744, 1.3502, -1.503],
          [-0.7353, 1.4349, -1.503],
          [-0.7323, 1.4349, -1.5886],
        ],
        u: [0.0, 0.25],
      },
      {
        q: [
          [-0.744, 1.3502, -1.503],
          [-0.7466, 1.3502, -1.4173],
          [-0.7375, 1.4349, -1.4173],
          [-0.7353, 1.4349, -1.503],
        ],
        u: [0.25, 0.5],
      },
      {
        q: [
          [-0.7466, 1.3502, -1.4173],
          [-0.7487, 1.3502, -1.3317],
          [-0.7378, 1.4349, -1.3317],
          [-0.7375, 1.4349, -1.4173],
        ],
        u: [0.5, 0.75],
      },
      {
        q: [
          [-0.7487, 1.3502, -1.3317],
          [-0.7492, 1.3502, -1.246],
          [-0.738, 1.4349, -1.246],
          [-0.7378, 1.4349, -1.3317],
        ],
        u: [0.75, 1.0],
      },
    ]);
    mSideV23.userData.isOfficialEmblem = true;
    carWrapper.add(mSideV23);

    const mPlates = createDecalQuadMesh('Auto_V23_Showroom_Plates', emblems.v23Plate, [
      [
        [0.508, 1.0574, -2.0135],
        [0.0078, 1.0574, -2.0135],
        [0.0078, 1.1611, -2.0135],
        [0.508, 1.1611, -2.0135],
      ],
      [
        [-0.2501, 0.5252, 2.1622],
        [0.2501, 0.5252, 2.1622],
        [0.2501, 0.6289, 2.1622],
        [-0.2501, 0.6289, 2.1622],
      ],
    ]);
    mPlates.userData.isOfficialEmblem = true;
    carWrapper.add(mPlates);
  } else if (modelCode === 'V27') {
    const mV27Badges = createDecalQuadMesh('Auto_V27_Silver_Badges', emblems.silverIcaurBadge, [
      [
        [-0.3837, 0.9588, 2.423],
        [-0.1888, 0.9588, 2.4335],
        [-0.1888, 0.996, 2.4335],
        [-0.3837, 0.996, 2.423],
      ],
      [
        [-0.371, 0.8825, -2.1985],
        [-0.511, 0.8825, -2.1925],
        [-0.511, 0.91, -2.1925],
        [-0.371, 0.91, -2.1985],
      ],
    ]);
    mV27Badges.userData.isOfficialEmblem = true;
    carWrapper.add(mV27Badges);
  }
}
