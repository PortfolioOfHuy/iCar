import * as THREE from 'three';

/**
 * Giải mã thuộc tính normal / uv nén số nguyên (Int16 / Int8 / Uint16) về Float32Array
 * để thuật toán tách vùng & sinh lưới decal Nắp Capo hoạt động chính xác trên mọi tệp CAD GLB.
 */
export function dequantizeGeometryAttributesIfNeeded(geometry: THREE.BufferGeometry): void {
  if (!geometry || geometry.userData._dequantChecked) return;
  geometry.userData._dequantChecked = true;

  const nrm = geometry.attributes.normal;
  if (nrm && nrm.normalized && !(nrm.array instanceof Float32Array)) {
    const arr = nrm.array as Int16Array | Int8Array | Uint16Array | Uint8Array;
    const fArr = new Float32Array(arr.length);
    const div = arr instanceof Int16Array ? 32767.0 : arr instanceof Int8Array ? 127.0 : 1.0;
    for (let i = 0; i < arr.length; i++) {
      fArr[i] = arr[i] / div;
    }
    geometry.setAttribute('normal', new THREE.BufferAttribute(fArr, nrm.itemSize));
  }

  const uv = geometry.attributes.uv;
  if (uv && !(uv.array instanceof Float32Array)) {
    const arr = uv.array as Int16Array | Int8Array | Uint16Array | Uint8Array;
    const fUv = new Float32Array(arr.length);
    let maxV = 0;
    for (let i = 0; i < arr.length; i++) {
      if (arr[i] > maxV) maxV = arr[i];
    }
    const div = uv.normalized ? 65535.0 : maxV <= 4096 ? 4095.0 : 65535.0;
    for (let i = 0; i < arr.length; i++) {
      fUv[i] = arr[i] / div;
    }
    geometry.setAttribute('uv', new THREE.BufferAttribute(fUv, uv.itemSize));
  }
}

export function getNodeHierarchyPath(obj: THREE.Object3D): string {
  const parts: string[] = [];
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (cur.name) parts.unshift(cur.name);
    cur = cur.parent;
  }
  return parts.join('/');
}

/**
 * Xoay đầu xe đồng nhất về +Z, chuẩn hóa chiều dài thực (V23: 4.32m; V27: 5.05m)
 * và đặt đáy bánh xe chạm chính xác sàn Y = 0.
 */
export function normalizeVehicleOrientationAndScale(
  gltfScene: THREE.Object3D,
  hoodMeshes: THREE.Mesh[],
  realLengthMeters: number
): void {
  gltfScene.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(gltfScene);
  const rawSize = new THREE.Vector3();
  rawBox.getSize(rawSize);

  if (rawSize.x > rawSize.z * 1.15) {
    gltfScene.rotation.y += Math.PI / 2;
    gltfScene.updateMatrixWorld(true);
  } else if (hoodMeshes.length > 0) {
    const carCenter = new THREE.Vector3();
    rawBox.getCenter(carCenter);
    const hoodBox = new THREE.Box3();
    hoodMeshes.forEach((hm) => hoodBox.expandByObject(hm));
    const hoodCenter = new THREE.Vector3();
    hoodBox.getCenter(hoodCenter);
    if (hoodCenter.z < carCenter.z) {
      gltfScene.rotation.y += Math.PI;
      gltfScene.updateMatrixWorld(true);
    }
  }

  const box = new THREE.Box3().setFromObject(gltfScene);
  const size = new THREE.Vector3();
  box.getSize(size);
  const maxHorizSpan = Math.max(size.z, size.x, 0.001);
  const scaleFactor = realLengthMeters / maxHorizSpan;

  gltfScene.scale.multiplyScalar(scaleFactor);
  gltfScene.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(gltfScene);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);

  gltfScene.position.x -= scaledCenter.x;
  gltfScene.position.z -= scaledCenter.z;
  gltfScene.position.y -= scaledBox.min.y;
  gltfScene.updateMatrixWorld(true);
}
