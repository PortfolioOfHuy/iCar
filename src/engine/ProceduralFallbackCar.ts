import * as THREE from 'three';
import type { ModelId, SignaturePlacement } from '../domain/types';
import type { SharedCadMaterials, ZoneMaterialMap } from './PaintMaterialManager';
import { buildAllSignatureDecalMeshes, type SignatureDecalMap } from './HoodSignatureDecal';

/**
 * Mô hình SUV khối hộp dự phòng có đầy đủ 3 vùng sơn (Car_Hood, Car_Doors, Car_Body)
 * và 4 lưới decal chữ ký độc lập (Nắp Capo, Cửa Trái, Cửa Phải, Cốp Sau).
 */
export function buildProceduralFallbackCar(
  modelCode: ModelId,
  paintZones: ZoneMaterialMap,
  shared: SharedCadMaterials,
  sigMaterialsByPlacement: Record<SignaturePlacement, THREE.Material>
): { group: THREE.Group; decals: SignatureDecalMap } {
  const isV27 = modelCode === 'V27';
  const len = isV27 ? 4.85 : 4.22;
  const width = isV27 ? 1.94 : 1.88;
  const wrapper = new THREE.Group();
  wrapper.name = `Fallback_${modelCode}`;

  const body = new THREE.Mesh(new THREE.BoxGeometry(width, 0.72, len * 0.94), paintZones.body);
  body.position.set(0, 0.76, 0);
  body.name = 'Car_Body';
  body.userData.paintZone = 'body';
  wrapper.add(body);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(width * 0.9, 0.74, len * 0.56), paintZones.body);
  cabin.position.set(0, 1.46, -len * 0.14);
  cabin.name = 'Car_Body_Roof';
  cabin.userData.paintZone = 'body';
  wrapper.add(cabin);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, 0.12, len * 0.31), paintZones.hood);
  hood.position.set(0, 1.15, len * 0.28);
  hood.name = 'Car_Hood';
  hood.userData.paintZone = 'hood';
  wrapper.add(hood);

  const doorL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.64, len * 0.46), paintZones.doors);
  doorL.position.set(width / 2 + 0.01, 0.78, -len * 0.05);
  doorL.name = 'Car_Doors_L';
  doorL.userData.paintZone = 'doors';
  wrapper.add(doorL);

  const doorR = doorL.clone();
  doorR.position.x = -(width / 2 + 0.01);
  doorR.name = 'Car_Doors_R';
  doorR.userData.paintZone = 'doors';
  wrapper.add(doorR);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(width * 0.84, 0.62, 0.06), shared.automotiveGlass);
  windshield.position.set(0, 1.44, len * 0.14);
  windshield.rotation.x = -0.22;
  wrapper.add(windshield);

  const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.28, 28);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.3, 20);
  rimGeo.rotateZ(Math.PI / 2);

  const wheelCoords: Array<[number, number]> = [
    [width * 0.48, len * 0.31],
    [-width * 0.48, len * 0.31],
    [width * 0.48, -len * 0.31],
    [-width * 0.48, -len * 0.31],
  ];
  wheelCoords.forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(wheelGeo, shared.tireRubber);
    tire.position.set(wx, 0.4, wz);
    const rim = new THREE.Mesh(rimGeo, shared.alloySilver);
    rim.position.set(wx, 0.4, wz);
    wrapper.add(tire, rim);
  });

  const bumperF = new THREE.Mesh(new THREE.BoxGeometry(width * 1.02, 0.26, 0.18), shared.satinBlackTrim);
  bumperF.position.set(0, 0.42, len * 0.48);
  wrapper.add(bumperF);

  const decals = buildAllSignatureDecalMeshes(
    wrapper,
    { hoodMeshes: [hood], doorMeshes: [doorL, doorR], bodyMeshes: [body, cabin] },
    sigMaterialsByPlacement
  );
  Object.values(decals).forEach((d) => {
    if (d) wrapper.add(d.mesh);
  });

  return { group: wrapper, decals };
}
