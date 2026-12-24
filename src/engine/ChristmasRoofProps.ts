import * as THREE from 'three';
import type { ChristmasRoofPropId, ModelId, PlacedRoofProp } from '../domain/types';

export interface RoofAnchor {
  roofY: number;
  centerZ: number;
  halfW: number;
  halfLen: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Tự động đo chính xác chiều cao mặt nóc / giá nóc và diện tích mặt nóc của từng xe (.glb V23 / V27 & mẫu dự phòng)
 * trong không gian wrapper đã chuẩn hóa (bánh xe ở y = 0, mũi xe hướng +Z).
 */
export function computeRoofAnchor(carWrapper: THREE.Group, modelCode: ModelId): RoofAnchor {
  carWrapper.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(carWrapper.matrixWorld).invert();

  const fullBox = new THREE.Box3();
  const v = new THREE.Vector3();
  const meshVerts: Array<{ x: number; y: number; z: number }> = [];

  carWrapper.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.userData.signaturePlacement || obj.name.includes('Decal') || obj.name.includes('Emblem')) return;
    const pos = obj.geometry?.attributes?.position;
    if (!pos) return;

    const mat = new THREE.Matrix4().multiplyMatrices(invRoot, obj.matrixWorld);
    const step = Math.max(1, Math.floor(pos.count / 1200));
    for (let i = 0; i < pos.count; i += step) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mat);
      fullBox.expandByPoint(v);
      meshVerts.push({ x: v.x, y: v.y, z: v.z });
    }
  });

  const isV27 = modelCode === 'V27';
  const fallback: RoofAnchor = isV27
    ? { roofY: 1.88, centerZ: -0.35, halfW: 0.68, halfLen: 1.12 }
    : { roofY: 1.84, centerZ: -0.28, halfW: 0.62, halfLen: 0.92 };

  if (!Number.isFinite(fullBox.max.y) || meshVerts.length < 20) {
    return fallback;
  }

  const topThreshold = fullBox.max.y - 0.32;
  const roofBand = meshVerts.filter((p) => p.y >= topThreshold && Math.abs(p.x) <= 0.88);
  if (roofBand.length < 10) return fallback;

  // Lấy phân vị 93% của Y để đặt vừa khít mặt nóc / thanh giá nóc, không bị nhấc lên bởi ăng-ten nhỏ
  const ys = roofBand.map((p) => p.y).sort((a, b) => a - b);
  const roofY = ys[Math.min(ys.length - 1, Math.floor(ys.length * 0.93))];

  const surfacePts = roofBand.filter((p) => p.y >= roofY - 0.16 && p.y <= roofY + 0.06);
  if (surfacePts.length < 6) {
    return { ...fallback, roofY };
  }

  let minX = 1e9;
  let maxX = -1e9;
  let minZ = 1e9;
  let maxZ = -1e9;
  for (const p of surfacePts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }

  const halfW = clamp((maxX - minX) * 0.44, 0.54, 0.76);
  const insetMinZ = minZ + 0.16;
  const insetMaxZ = maxZ - 0.18;
  const centerZ = insetMaxZ > insetMinZ ? (insetMinZ + insetMaxZ) * 0.5 : fallback.centerZ;
  const halfLen = clamp((insetMaxZ - insetMinZ) * 0.46, 0.68, 1.2);

  return { roofY: roofY - 0.015, centerZ, halfW, halfLen };
}

interface SharedChristmasMaterials {
  pineDark: THREE.MeshStandardMaterial;
  pineMid: THREE.MeshStandardMaterial;
  pineBright: THREE.MeshStandardMaterial;
  trunk: THREE.MeshStandardMaterial;
  crimson: THREE.MeshStandardMaterial;
  crimsonDeep: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  goldGlow: THREE.MeshStandardMaterial;
  snowWhite: THREE.MeshStandardMaterial;
  furWhite: THREE.MeshStandardMaterial;
  antler: THREE.MeshStandardMaterial;
  carrot: THREE.MeshStandardMaterial;
  coal: THREE.MeshStandardMaterial;
  wireDark: THREE.MeshStandardMaterial;
  bulbRed: THREE.MeshStandardMaterial;
  bulbGold: THREE.MeshStandardMaterial;
  bulbGreen: THREE.MeshStandardMaterial;
  bulbIce: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createChristmasMaterials(): SharedChristmasMaterials {
  const mats = {
    pineDark: new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.78, metalness: 0.05 }),
    pineMid: new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.74, metalness: 0.05 }),
    pineBright: new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7, metalness: 0.05 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x6b3a19, roughness: 0.88, metalness: 0.02 }),
    crimson: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.12 }),
    crimsonDeep: new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.48, metalness: 0.08 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.24, metalness: 0.82 }),
    goldGlow: new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: new THREE.Color(0xf59e0b),
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.6,
    }),
    snowWhite: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.82, metalness: 0.02 }),
    furWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94, metalness: 0.0 }),
    antler: new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.58, metalness: 0.12 }),
    carrot: new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6, metalness: 0.04 }),
    coal: new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35, metalness: 0.15 }),
    wireDark: new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.7, metalness: 0.2 }),
    bulbRed: new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: new THREE.Color(0xef4444),
      emissiveIntensity: 1.1,
      roughness: 0.18,
    }),
    bulbGold: new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: new THREE.Color(0xfbbf24),
      emissiveIntensity: 1.15,
      roughness: 0.18,
    }),
    bulbGreen: new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: new THREE.Color(0x22c55e),
      emissiveIntensity: 0.95,
      roughness: 0.18,
    }),
    bulbIce: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.0,
      roughness: 0.18,
    }),
  };

  return {
    ...mats,
    dispose: () => {
      Object.values(mats).forEach((m) => m.dispose());
    },
  };
}

function buildGiftBoxMesh(
  w: number,
  h: number,
  d: number,
  boxMat: THREE.Material,
  ribbonMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
  body.position.y = h / 2;
  g.add(body);

  // Nắp hộp hơi rộng hơn tạo khối thật
  const lid = new THREE.Mesh(new THREE.BoxGeometry(w * 1.05, h * 0.22, d * 1.05), boxMat);
  lid.position.y = h * 0.92;
  g.add(lid);

  // Dây ruy-băng chữ thập 3D nổi
  const rib1 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.18, h * 1.06, d * 1.07), ribbonMat);
  rib1.position.y = h * 0.52;
  g.add(rib1);

  const rib2 = new THREE.Mesh(new THREE.BoxGeometry(w * 1.07, h * 1.06, d * 0.18), ribbonMat);
  rib2.position.y = h * 0.52;
  g.add(rib2);

  // Nơ 3D trên nắp
  const bowGeo = new THREE.TorusGeometry(w * 0.18, w * 0.055, 8, 16);
  const bowL = new THREE.Mesh(bowGeo, ribbonMat);
  bowL.position.set(-w * 0.15, h * 1.09, 0);
  bowL.rotation.set(0.25, 0.3, 0.45);
  g.add(bowL);

  const bowR = new THREE.Mesh(bowGeo, ribbonMat);
  bowR.position.set(w * 0.15, h * 1.09, 0);
  bowR.rotation.set(0.25, -0.3, -0.45);
  g.add(bowR);

  const knot = new THREE.Mesh(new THREE.SphereGeometry(w * 0.09, 10, 8), ribbonMat);
  knot.position.y = h * 1.06;
  g.add(knot);

  return g;
}

function buildChristmasRoofPropMesh(
  propId: ChristmasRoofPropId,
  anchor: RoofAnchor,
  mats: SharedChristmasMaterials
): THREE.Group {
  const group = new THREE.Group();
  group.name = `RoofProp_${propId}`;

  switch (propId) {
    case 'tree3d': {
      // Đế đỏ + thân gỗ chắc chắn
      const baseSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.06, 16), mats.crimsonDeep);
      baseSkirt.position.y = 0.03;
      group.add(baseSkirt);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.18, 10), mats.trunk);
      trunk.position.y = 0.12;
      group.add(trunk);

      // 4 tầng tán thông 3D nổi khối
      const tiers = [
        { y: 0.34, r: 0.34, h: 0.34, mat: mats.pineDark },
        { y: 0.52, r: 0.27, h: 0.30, mat: mats.pineMid },
        { y: 0.68, r: 0.20, h: 0.26, mat: mats.pineMid },
        { y: 0.82, r: 0.13, h: 0.22, mat: mats.pineBright },
      ];
      const baubleGeo = new THREE.SphereGeometry(0.034, 10, 8);
      tiers.forEach((t, ti) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 12), t.mat);
        cone.position.y = t.y;
        group.add(cone);

        // Quả châu đỏ / vàng gắn quanh mỗi tầng
        if (ti < 3) {
          const count = 6 - ti;
          for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2 + ti * 0.6;
            const bx = Math.cos(a) * (t.r * 0.82);
            const bz = Math.sin(a) * (t.r * 0.82);
            const b = new THREE.Mesh(baubleGeo, (i + ti) % 2 === 0 ? mats.crimson : mats.goldGlow);
            b.position.set(bx, t.y - t.h * 0.32, bz);
            group.add(b);
          }
        }
      });

      // Ngôi sao 3D phát sáng đỉnh cây
      const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), mats.goldGlow);
      starCore.position.y = 0.98;
      starCore.scale.set(1.0, 1.25, 0.42);
      group.add(starCore);

      const starCross = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), mats.goldGlow);
      starCross.position.y = 0.98;
      starCross.rotation.z = Math.PI / 4;
      starCross.scale.set(0.95, 0.95, 0.36);
      group.add(starCross);
      break;
    }

    case 'gifts3d': {
      const box1 = buildGiftBoxMesh(0.42, 0.30, 0.36, mats.crimson, mats.gold);
      box1.position.set(-0.14, 0, 0.04);
      box1.rotation.y = 0.16;
      group.add(box1);

      const box2 = buildGiftBoxMesh(0.32, 0.24, 0.30, mats.pineMid, mats.crimson);
      box2.position.set(0.24, 0, -0.04);
      box2.rotation.y = -0.26;
      group.add(box2);

      const box3 = buildGiftBoxMesh(0.24, 0.19, 0.24, mats.gold, mats.crimson);
      box3.position.set(-0.08, 0.30, 0.02);
      box3.rotation.y = -0.35;
      group.add(box3);
      break;
    }

    case 'antlers3d': {
      // Cặp sừng Tuần lộc 3D đối xứng gắn 2 bên mép nóc xe
      const mountHalfX = Math.max(0.48, anchor.halfW * 0.88);
      const buildOneAntler = (side: 1 | -1) => {
        const aGroup = new THREE.Group();
        aGroup.position.set(side * mountHalfX, 0, 0);

        // Đế nhung đỏ + chuông vàng nhỏ
        const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.05, 12), mats.crimson);
        mount.position.y = 0.025;
        aGroup.add(mount);

        const bell = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), mats.goldGlow);
        bell.position.set(side * 0.03, 0.06, 0.075);
        aGroup.add(bell);

        // Nhánh chính vươn lên & tỏa ra ngoài
        const mainStem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.04, 0.56, 10), mats.antler);
        mainStem.position.set(side * 0.10, 0.28, -0.02);
        mainStem.rotation.z = -side * 0.36;
        aGroup.add(mainStem);

        // Các nhánh sừng rẽ đẹp mắt
        const tines: Array<[number, number, number, number, number, number]> = [
          [side * 0.07, 0.24, 0.08, 0.22, -side * 0.15, 0.55],
          [side * 0.18, 0.38, 0.04, 0.24, -side * 0.72, 0.25],
          [side * 0.16, 0.52, -0.04, 0.22, -side * 0.18, -0.25],
          [side * 0.24, 0.56, -0.02, 0.20, -side * 0.65, -0.15],
        ];
        for (const [tx, ty, tz, len, rz, rx] of tines) {
          const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, len, 8), mats.antler);
          tine.position.set(tx, ty, tz);
          tine.rotation.set(rx, 0, rz);
          aGroup.add(tine);
        }
        return aGroup;
      };

      group.add(buildOneAntler(1));
      group.add(buildOneAntler(-1));
      break;
    }

    case 'santa_hat3d': {
      // Vành bông trắng dày 3D
      const brim = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.085, 12, 24), mats.furWhite);
      brim.rotation.x = Math.PI / 2;
      brim.position.y = 0.075;
      group.add(brim);

      // Thân mũ nhung đỏ cong duyên dáng (3 đốt liền mạch)
      const lowerCone = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.29, 0.30, 18), mats.crimson);
      lowerCone.position.set(-0.02, 0.24, -0.02);
      lowerCone.rotation.set(-0.18, 0, 0.12);
      group.add(lowerCone);

      const midCone = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.18, 0.26, 16), mats.crimson);
      midCone.position.set(-0.09, 0.44, -0.11);
      midCone.rotation.set(-0.58, 0, 0.38);
      group.add(midCone);

      const tipCone = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.26, 14), mats.crimson);
      tipCone.position.set(-0.22, 0.48, -0.24);
      tipCone.rotation.set(-1.35, 0, 0.78);
      group.add(tipCone);

      // Quả bông trắng tròn mềm ở đầu chóp
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), mats.furWhite);
      pom.position.set(-0.32, 0.41, -0.32);
      group.add(pom);
      break;
    }

    case 'snowman3d': {
      // Bụng tuyết dưới + ngực + đầu
      const bottom = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), mats.snowWhite);
      bottom.position.y = 0.22;
      bottom.scale.set(1, 0.9, 1);
      group.add(bottom);

      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), mats.snowWhite);
      torso.position.y = 0.49;
      group.add(torso);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), mats.snowWhite);
      head.position.y = 0.72;
      group.add(head);

      // Khăn choàng đỏ 3D
      const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.036, 10, 18), mats.crimson);
      scarfRing.rotation.x = Math.PI / 2;
      scarfRing.position.y = 0.61;
      group.add(scarfRing);

      const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.18, 0.03), mats.crimson);
      scarfTail.position.set(0.09, 0.50, 0.15);
      scarfTail.rotation.set(-0.25, 0, -0.2);
      group.add(scarfTail);

      // Mắt than, khuy áo & mũi cà rốt 3D hướng về phía trước (+Z)
      const dotGeo = new THREE.SphereGeometry(0.022, 8, 8);
      const eyeL = new THREE.Mesh(dotGeo, mats.coal);
      eyeL.position.set(-0.052, 0.75, 0.13);
      const eyeR = new THREE.Mesh(dotGeo, mats.coal);
      eyeR.position.set(0.052, 0.75, 0.13);
      const btn1 = new THREE.Mesh(dotGeo, mats.coal);
      btn1.position.set(0, 0.53, 0.185);
      const btn2 = new THREE.Mesh(dotGeo, mats.coal);
      btn2.position.set(0, 0.44, 0.18);
      group.add(eyeL, eyeR, btn1, btn2);

      const carrot = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.13, 10), mats.carrot);
      carrot.rotation.x = Math.PI / 2;
      carrot.position.set(0, 0.71, 0.19);
      group.add(carrot);

      // Tay cành cây 2 bên
      const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.28, 6), mats.trunk);
      armL.position.set(-0.26, 0.54, 0.02);
      armL.rotation.z = 1.05;
      const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.28, 6), mats.trunk);
      armR.position.set(0.26, 0.54, 0.02);
      armR.rotation.z = -1.05;
      group.add(armL, armR);

      // Mũ chóp đen + ruy-băng đỏ
      const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.025, 16), mats.coal);
      hatBrim.position.y = 0.84;
      const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.045, 16), mats.crimson);
      hatBand.position.y = 0.875;
      const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.122, 0.16, 16), mats.coal);
      hatTop.position.y = 0.96;
      group.add(hatBrim, hatBand, hatTop);
      break;
    }

    case 'wreath3d': {
      // Vòng nguyệt quế 3D dựng nổi trên chân đế (nghiêng nhẹ hướng về trước +Z)
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.18), mats.crimsonDeep);
      stand.position.y = 0.025;
      group.add(stand);

      const wreathPivot = new THREE.Group();
      wreathPivot.position.set(0, 0.38, 0);
      wreathPivot.rotation.x = -0.15;

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.085, 12, 24), mats.pineDark);
      wreathPivot.add(ring);

      const berryGeo = new THREE.SphereGeometry(0.032, 8, 8);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const bx = Math.cos(a) * 0.29;
        const by = Math.sin(a) * 0.29;
        const b = new THREE.Mesh(berryGeo, i % 2 === 0 ? mats.crimson : mats.goldGlow);
        b.position.set(bx, by, 0.075);
        wreathPivot.add(b);
      }

      // Nơ đỏ 3D ở đỉnh vòng
      const bowGeo = new THREE.TorusGeometry(0.085, 0.028, 8, 14);
      const bowL = new THREE.Mesh(bowGeo, mats.crimson);
      bowL.position.set(-0.08, 0.34, 0.05);
      bowL.rotation.z = 0.3;
      const bowR = new THREE.Mesh(bowGeo, mats.crimson);
      bowR.position.set(0.08, 0.34, 0.05);
      bowR.rotation.z = -0.3;
      wreathPivot.add(bowL, bowR);

      // Chuông vàng treo giữa vòng
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.14, 12), mats.goldGlow);
      bell.position.set(0, 0.10, 0.02);
      wreathPivot.add(bell);

      group.add(wreathPivot);
      break;
    }

    case 'lights3d': {
      // Dây đèn lễ hội 36 bóng phát sáng giăng quanh toàn bộ viền nóc xe
      const hw = anchor.halfW * 1.04;
      const hl = anchor.halfLen * 1.04;
      const corners: Array<[number, number]> = [
        [-hw, hl],
        [hw, hl],
        [hw, -hl],
        [-hw, -hl],
      ];
      const bulbGeo = new THREE.SphereGeometry(0.034, 10, 8);
      const bulbMats = [mats.bulbGold, mats.bulbRed, mats.bulbGreen, mats.bulbIce];

      let bulbIdx = 0;
      const wirePts: THREE.Vector3[] = [];
      for (let side = 0; side < 4; side++) {
        const [x0, z0] = corners[side];
        const [x1, z1] = corners[(side + 1) % 4];
        const segs = side % 2 === 0 ? 7 : 11;
        for (let k = 0; k < segs; k++) {
          const t = k / segs;
          const px = x0 + (x1 - x0) * t;
          const pz = z0 + (z1 - z0) * t;
          const sag = Math.sin(t * Math.PI * 3) * 0.022;
          const py = 0.055 + sag;
          wirePts.push(new THREE.Vector3(px, py + 0.015, pz));

          const bulb = new THREE.Mesh(bulbGeo, bulbMats[bulbIdx % bulbMats.length]);
          bulb.position.set(px, py, pz);
          group.add(bulb);
          bulbIdx++;
        }
      }
      const curve = new THREE.CatmullRomCurve3(wirePts, true);
      const wireMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 72, 0.009, 6, true), mats.wireDark);
      group.add(wireMesh);
      break;
    }
  }

  return group;
}

function disposeGroupGeometries(group: THREE.Object3D): void {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry) {
      obj.geometry.dispose();
    }
  });
}

/**
 * Bộ quản lý phụ kiện Giáng Sinh 3D nổi khối trên nóc xe:
 * - Gắn trực tiếp vào `carWrapper`, tự động bám chuẩn chiều cao nóc/giá nóc của V23 và V27.
 * - Tái sử dụng Mesh khi kéo thả (0 cấp phát bộ nhớ ở 60 FPS), hỗ trợ xuất ảnh PNG 1920x1080 Full HD.
 */
export class ChristmasRoofPropsManager {
  readonly rootGroup: THREE.Group;
  private mats: SharedChristmasMaterials;
  private entries = new Map<string, { propId: ChristmasRoofPropId; group: THREE.Group }>();
  private anchor: RoofAnchor = { roofY: 1.84, centerZ: -0.28, halfW: 0.62, halfLen: 0.92 };

  constructor() {
    this.rootGroup = new THREE.Group();
    this.rootGroup.name = 'Christmas_Roof_Props_Root';
    this.mats = createChristmasMaterials();
  }

  attachToCar(carWrapper: THREE.Group, anchor: RoofAnchor, roofProps: PlacedRoofProp[]): void {
    this.anchor = anchor;
    if (this.rootGroup.parent !== carWrapper) {
      this.rootGroup.parent?.remove(this.rootGroup);
      carWrapper.add(this.rootGroup);
    }
    // Rebuild perimeter/width-dependent props cleanly when switching V23 <-> V27
    for (const [id, entry] of this.entries.entries()) {
      if (entry.propId === 'lights3d' || entry.propId === 'antlers3d') {
        this.rootGroup.remove(entry.group);
        disposeGroupGeometries(entry.group);
        this.entries.delete(id);
      }
    }
    this.sync(roofProps);
  }

  getAnchor(): RoofAnchor {
    return this.anchor;
  }

  hasAnimatedLights(): boolean {
    for (const entry of this.entries.values()) {
      if (entry.propId === 'lights3d' || entry.propId === 'tree3d') return true;
    }
    return false;
  }

  updateTwinkle(nowMs: number): void {
    const t = nowMs * 0.003;
    this.mats.bulbGold.emissiveIntensity = 0.95 + Math.sin(t) * 0.35;
    this.mats.bulbRed.emissiveIntensity = 0.95 + Math.sin(t + 1.5) * 0.35;
    this.mats.bulbGreen.emissiveIntensity = 0.85 + Math.sin(t + 3.0) * 0.3;
    this.mats.bulbIce.emissiveIntensity = 0.9 + Math.sin(t + 4.5) * 0.3;
  }

  sync(roofProps: PlacedRoofProp[]): void {
    const list = Array.isArray(roofProps) ? roofProps : [];
    const aliveIds = new Set(list.map((p) => p.id));

    for (const [id, entry] of this.entries.entries()) {
      if (!aliveIds.has(id)) {
        this.rootGroup.remove(entry.group);
        disposeGroupGeometries(entry.group);
        this.entries.delete(id);
      }
    }

    for (const prop of list) {
      let entry = this.entries.get(prop.id);
      if (!entry || entry.propId !== prop.propId) {
        if (entry) {
          this.rootGroup.remove(entry.group);
          disposeGroupGeometries(entry.group);
        }
        const g = buildChristmasRoofPropMesh(prop.propId, this.anchor, this.mats);
        g.traverse((obj) => {
          obj.userData.roofPropId = prop.id;
        });
        this.rootGroup.add(g);
        entry = { propId: prop.propId, group: g };
        this.entries.set(prop.id, entry);
      }

      const isLights = prop.propId === 'lights3d';
      const isAntlers = prop.propId === 'antlers3d';

      const worldX = isLights || isAntlers ? 0 : (prop.x / 100) * this.anchor.halfW * 0.85;
      const worldZ = isLights
        ? this.anchor.centerZ
        : this.anchor.centerZ + (prop.z / 100) * this.anchor.halfLen * 0.88;

      entry.group.position.set(worldX, this.anchor.roofY, worldZ);
      entry.group.rotation.set(0, (prop.rot * Math.PI) / 180, 0);
      const s = isLights ? 1.0 : clamp(prop.scale, 0.45, 1.8);
      entry.group.scale.set(s, s, s);
    }
  }

  dispose(): void {
    for (const entry of this.entries.values()) {
      this.rootGroup.remove(entry.group);
      disposeGroupGeometries(entry.group);
    }
    this.entries.clear();
    this.rootGroup.parent?.remove(this.rootGroup);
    this.mats.dispose();
  }
}
