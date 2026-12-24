import * as THREE from 'three';
import type { ModelId, PaintZone } from '../domain/types';
import type { SharedCadMaterials, ZoneMaterialMap } from './PaintMaterialManager';
import { dequantizeGeometryAttributesIfNeeded, getNodeHierarchyPath } from './CadNormalizer';

interface IslandInfo {
  tris: number[];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  sumNZ: number;
}

/**
 * Thuật toán đồ thị Union-Find tách lưới sơn gộp smallspecmap của file CAD gốc V23.glb
 * thành 3 mesh độc lập (hood / doors / body) theo hộp bao & pháp tuyến (chính xác 1:1 Ver 23).
 */
export function splitV23RawPaintMeshIntoZones(
  mesh: THREE.Mesh,
  paintZones: ZoneMaterialMap
): THREE.Mesh[] {
  const geo = mesh.geometry;
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const idxAttr = geo.index;
  if (!pos || !idxAttr) return [];

  const vCount = pos.count;
  const triCount = Math.floor(idxAttr.count / 3);
  const parentUF = new Int32Array(vCount);
  for (let i = 0; i < vCount; i++) parentUF[i] = i;

  const findUF = (x: number): number => {
    let curr = x;
    while (parentUF[curr] !== curr) {
      parentUF[curr] = parentUF[parentUF[curr]];
      curr = parentUF[curr];
    }
    return curr;
  };

  for (let t = 0; t < triCount; t++) {
    const a = idxAttr.getX(t * 3);
    const b = idxAttr.getX(t * 3 + 1);
    const c = idxAttr.getX(t * 3 + 2);
    const ra = findUF(a);
    const rb = findUF(b);
    const rc = findUF(c);
    if (ra !== rb) parentUF[rb] = ra;
    if (ra !== rc) parentUF[rc] = ra;
  }

  const islands = new Map<number, IslandInfo>();
  for (let t = 0; t < triCount; t++) {
    const r = findUF(idxAttr.getX(t * 3));
    let info = islands.get(r);
    if (!info) {
      info = {
        tris: [],
        minX: 1e9,
        maxX: -1e9,
        minY: 1e9,
        maxY: -1e9,
        minZ: 1e9,
        maxZ: -1e9,
        sumNZ: 0,
      };
      islands.set(r, info);
    }
    info.tris.push(t);
    for (let k = 0; k < 3; k++) {
      const vi = idxAttr.getX(t * 3 + k);
      const vx = pos.getX(vi);
      const vy = pos.getY(vi);
      const vz = pos.getZ(vi);
      if (vx < info.minX) info.minX = vx;
      if (vx > info.maxX) info.maxX = vx;
      if (vy < info.minY) info.minY = vy;
      if (vy > info.maxY) info.maxY = vy;
      if (vz < info.minZ) info.minZ = vz;
      if (vz > info.maxZ) info.maxZ = vz;
      if (nrm) info.sumNZ += nrm.getZ(vi);
    }
  }

  const zoneIndices: Record<PaintZone, number[]> = { hood: [], doors: [], body: [] };
  islands.forEach((info) => {
    const avgNZ = info.sumNZ / (info.tris.length * 3);
    let target: PaintZone = 'body';
    if (
      info.minY > 0.7 &&
      info.maxY < 2.01 &&
      info.minZ > 0.54 &&
      info.maxZ < 0.92 &&
      info.minX < -0.3 &&
      info.maxX > 0.3 &&
      avgNZ > 0.3
    ) {
      target = 'hood';
    } else if (
      (info.minX > 0.63 || info.maxX < -0.63) &&
      info.minY > -1.28 &&
      info.maxY < 0.84 &&
      info.maxZ < 1.375
    ) {
      target = 'doors';
    }
    for (let i = 0; i < info.tris.length; i++) {
      const t = info.tris[i];
      zoneIndices[target].push(idxAttr.getX(t * 3), idxAttr.getX(t * 3 + 1), idxAttr.getX(t * 3 + 2));
    }
  });

  const outMeshes: THREE.Mesh[] = [];
  (['hood', 'doors', 'body'] as PaintZone[]).forEach((z) => {
    const arr = zoneIndices[z];
    if (arr.length === 0) return;
    const subGeo = geo.clone();
    subGeo.setIndex(arr);
    const subMesh = new THREE.Mesh(subGeo, paintZones[z]);
    subMesh.name = `${mesh.name}_${z}`;
    subMesh.position.copy(mesh.position);
    subMesh.quaternion.copy(mesh.quaternion);
    subMesh.scale.copy(mesh.scale);
    subMesh.userData.paintZone = z;
    outMeshes.push(subMesh);
  });

  return outMeshes;
}

const RED_LAMP_SET = new Set(['skel_high_0_36', 'skel_high_0_70']);
const SILVER_SET = new Set(['skel_high_0_34', 'skel_high_0_35', 'skel_high_0_62']);
const BLACK_EXT_SET = new Set([
  'skel_high_0_1',
  'skel_high_0_8',
  'skel_high_0_9',
  'skel_high_0_10',
  'skel_high_0_11',
  'skel_high_0_12',
  'skel_high_0_15',
  'skel_high_0_17',
  'skel_high_0_61',
  'skel_high_0_78',
]);

export interface AssignedZoneMeshes {
  hoodMeshes: THREE.Mesh[];
  doorMeshes: THREE.Mesh[];
  bodyMeshes: THREE.Mesh[];
}

/**
 * Tự động nhận diện và gán vật liệu 3 vùng sơn cho cả 3 cấu trúc GLB:
 * (A) Blender Pipeline v18/v19; (B) CAD gốc V27.glb; (C) CAD gốc V23.glb.
 */
export function assignPaintZonesForGltfScene(
  gltfScene: THREE.Object3D,
  modelCode: ModelId,
  paintZones: ZoneMaterialMap,
  shared: SharedCadMaterials
): AssignedZoneMeshes {
  let hasPreSplitZones = false;
  let isRawV23Cad = false;

  gltfScene.traverse((ch) => {
    if (!(ch instanceof THREE.Mesh)) return;
    dequantizeGeometryAttributesIfNeeded(ch.geometry);
    const nm = (ch.name || '').toLowerCase();
    const m = Array.isArray(ch.material) ? ch.material[0] : ch.material;
    const mn = (m && 'name' in m ? m.name || '' : '').toLowerCase();
    if (nm === 'car_hood' || nm === 'car_doors' || nm === 'car_body') hasPreSplitZones = true;
    if (mn.includes('smallspecmap') || nm.startsWith('skel_high_')) isRawV23Cad = true;
  });

  const hoodMeshes: THREE.Mesh[] = [];
  const doorMeshes: THREE.Mesh[] = [];
  const bodyMeshes: THREE.Mesh[] = [];

  if (hasPreSplitZones) {
    // TRƯỜNG HỢP A: File xuất từ Blender Pipeline (v18/v19) — iCAUR_V23_Ready_v17.glb / iCAUR_V27_Ready_v17.glb
    gltfScene.traverse((ch) => {
      if (!(ch instanceof THREE.Mesh)) return;
      const nm = (ch.name || '').toLowerCase();
      if (nm.includes('hood_decal')) {
        ch.visible = false;
      } else if (
        nm.includes('car_front_logo') ||
        nm.includes('car_silver_icaur_badge') ||
        nm.includes('car_rear_combo_logo') ||
        nm.includes('car_v23_plate')
      ) {
        ch.visible = false;
      } else if (nm.includes('car_glass')) {
        ch.material = shared.automotiveGlass;
        ch.renderOrder = 2;
      } else if (nm.includes('car_hood')) {
        ch.material = paintZones.hood;
        ch.userData.paintZone = 'hood';
        hoodMeshes.push(ch);
      } else if (nm.includes('car_doors')) {
        ch.material = paintZones.doors;
        ch.userData.paintZone = 'doors';
        doorMeshes.push(ch);
      } else if (nm.includes('car_body')) {
        ch.material = paintZones.body;
        ch.userData.paintZone = 'body';
        bodyMeshes.push(ch);
      }
    });
  } else if (modelCode === 'V27' && !isRawV23Cad) {
    // TRƯỜNG HỢP B: File CAD gốc V27.glb
    gltfScene.traverse((ch) => {
      if (!(ch instanceof THREE.Mesh)) return;
      const pathLow = getNodeHierarchyPath(ch).toLowerCase();
      const m = Array.isArray(ch.material) ? ch.material[0] : ch.material;
      const mName = (m && 'name' in m ? m.name || '' : '').toLowerCase();

      if (pathLow.includes('polysurface2230') || pathLow.includes('/v27_trunk_logo/polysurface9/')) {
        ch.visible = false;
        return;
      }

      if (mName === 'carpaint') {
        if (pathLow.includes('/bonnet/') || pathLow.endsWith('/bonnet')) {
          ch.material = paintZones.hood;
          ch.userData.paintZone = 'hood';
          hoodMeshes.push(ch);
        } else if (pathLow.includes('/doors/') || pathLow.includes('/trunkexterior/')) {
          ch.material = paintZones.doors;
          ch.userData.paintZone = 'doors';
          doorMeshes.push(ch);
        } else {
          ch.material = paintZones.body;
          ch.userData.paintZone = 'body';
          bodyMeshes.push(ch);
        }
      } else if (mName === 'glasslight') {
        ch.material = shared.automotiveGlass;
        ch.renderOrder = 2;
      } else if (mName === 'glassdark') {
        ch.material = pathLow.includes('canopenpart') ? shared.darkSunroofGlass : shared.automotiveGlass;
        ch.renderOrder = 2;
      } else if (m && m instanceof THREE.MeshStandardMaterial) {
        m.side = THREE.DoubleSide;
        if (mName.includes('wheel') || mName === 'autologos' || mName === 'metal') {
          m.envMapIntensity = 1.25;
        }
      }
    });
  } else {
    // TRƯỜNG HỢP C: File CAD gốc V23.glb
    const meshesToSplit: THREE.Mesh[] = [];
    gltfScene.traverse((ch) => {
      if (!(ch instanceof THREE.Mesh)) return;
      const nm = (ch.name || '').toLowerCase();
      const m = Array.isArray(ch.material) ? ch.material[0] : ch.material;
      const mName = (m && 'name' in m ? m.name || '' : '').toLowerCase();

      if (nm === 'skel_high_0_76' || mName.includes('plate')) {
        ch.visible = false;
        return;
      }

      if (mName.includes('smallspecmap')) {
        meshesToSplit.push(ch);
      } else if (mName.includes('glass')) {
        ch.material = shared.automotiveGlass;
        ch.renderOrder = 2;
      } else if (nm.startsWith('wheel_')) {
        if (nm.endsWith('_3') || nm.endsWith('_4') || nm.endsWith('_5')) {
          ch.material = shared.tireRubber;
        } else if (nm.endsWith('_0') || nm.endsWith('_6')) {
          ch.material = shared.alloySilver;
        } else {
          ch.material = shared.satinBlackTrim;
        }
      } else if (mName === 'black') {
        ch.material = shared.satinBlackTrim;
      } else if (RED_LAMP_SET.has(nm)) {
        ch.material = shared.redTailLamp;
      } else if (SILVER_SET.has(nm)) {
        ch.material = shared.alloySilver;
      } else if (BLACK_EXT_SET.has(nm)) {
        ch.material = shared.satinBlackTrim;
      } else {
        ch.material = shared.cabinDark;
      }
    });

    meshesToSplit.forEach((pm) => {
      const parent = pm.parent;
      if (!parent) return;
      const splitParts = splitV23RawPaintMeshIntoZones(pm, paintZones);
      if (splitParts.length > 0) {
        pm.visible = false;
        splitParts.forEach((sp) => {
          parent.add(sp);
          if (sp.userData.paintZone === 'hood') hoodMeshes.push(sp);
          else if (sp.userData.paintZone === 'doors') doorMeshes.push(sp);
          else if (sp.userData.paintZone === 'body') bodyMeshes.push(sp);
        });
      } else {
        pm.material = paintZones.body;
        pm.userData.paintZone = 'body';
        bodyMeshes.push(pm);
      }
    });
  }

  return { hoodMeshes, doorMeshes, bodyMeshes };
}
