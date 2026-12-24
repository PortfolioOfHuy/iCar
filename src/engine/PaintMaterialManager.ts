import * as THREE from 'three';
import type { CarPaintConfig, FinishType, ModelId, PaintZone } from '../domain/types';

export type ZoneMaterialMap = Record<PaintZone, THREE.MeshPhysicalMaterial>;

export interface SharedCadMaterials {
  automotiveGlass: THREE.MeshPhysicalMaterial;
  darkSunroofGlass: THREE.MeshPhysicalMaterial;
  tireRubber: THREE.MeshStandardMaterial;
  satinBlackTrim: THREE.MeshPhysicalMaterial;
  alloySilver: THREE.MeshPhysicalMaterial;
  cabinDark: THREE.MeshStandardMaterial;
  redTailLamp: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

/**
 * Tham số PBR chuẩn màu thực tế trên Three.js r170 + NeutralToneMapping:
 * Giữ màu gốc sâu và trung thực (không bị trắng bệt hay cháy sáng),
 * đồng đều giữa Nắp Capo (ngang) và Cửa Xe / Thân Xe (đứng).
 */
const CALIBRATED_FINISH_PBR: Record<
  FinishType,
  {
    metalness: number;
    roughness: number;
    clearcoat: number;
    clearcoatRoughness: number;
    envMapIntensity: number;
  }
> = {
  metallic: {
    metalness: 0.14,
    roughness: 0.24,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.64,
  },
  satin: {
    metalness: 0.12,
    roughness: 0.38,
    clearcoat: 0.36,
    clearcoatRoughness: 0.24,
    envMapIntensity: 0.56,
  },
  matte: {
    metalness: 0.06,
    roughness: 0.6,
    clearcoat: 0.04,
    clearcoatRoughness: 0.45,
    envMapIntensity: 0.48,
  },
};

export function createSharedCadMaterials(): SharedCadMaterials {
  const automotiveGlass = new THREE.MeshPhysicalMaterial({
    name: 'Mat_Automotive_Smoked_Glass',
    color: new THREE.Color('#0c131c'),
    metalness: 0.08,
    roughness: 0.05,
    clearcoat: 0.9,
    clearcoatRoughness: 0.04,
    reflectivity: 0.9,
    envMapIntensity: 1.15,
    transparent: true,
    opacity: 0.72,
    premultipliedAlpha: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const darkSunroofGlass = new THREE.MeshPhysicalMaterial({
    name: 'Mat_Dark_Privacy_Glass',
    color: new THREE.Color('#090b0f'),
    metalness: 0.1,
    roughness: 0.06,
    clearcoat: 0.9,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.1,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });

  const tireRubber = new THREE.MeshStandardMaterial({
    name: 'Mat_CAD_Tire_Rubber',
    color: new THREE.Color('#1d1f23'),
    roughness: 0.82,
    metalness: 0.04,
    envMapIntensity: 0.45,
    side: THREE.DoubleSide,
  });

  const satinBlackTrim = new THREE.MeshPhysicalMaterial({
    name: 'Mat_CAD_Satin_Black_Trim',
    color: new THREE.Color('#1c1f24'),
    roughness: 0.38,
    metalness: 0.12,
    clearcoat: 0.25,
    clearcoatRoughness: 0.28,
    envMapIntensity: 0.55,
    side: THREE.DoubleSide,
  });

  const alloySilver = new THREE.MeshPhysicalMaterial({
    name: 'Mat_CAD_Alloy_Silver',
    color: new THREE.Color('#c2c8d1'),
    roughness: 0.24,
    metalness: 0.82,
    clearcoat: 0.5,
    envMapIntensity: 0.9,
    side: THREE.DoubleSide,
  });

  const cabinDark = new THREE.MeshStandardMaterial({
    name: 'Mat_CAD_Cabin_Interior',
    color: new THREE.Color('#1f2228'),
    roughness: 0.7,
    metalness: 0.06,
    envMapIntensity: 0.4,
    side: THREE.DoubleSide,
  });

  const redTailLamp = new THREE.MeshPhysicalMaterial({
    name: 'Mat_CAD_Red_TailLamp',
    color: new THREE.Color('#b81414'),
    emissive: new THREE.Color('#240202'),
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 0.9,
    envMapIntensity: 0.7,
    side: THREE.DoubleSide,
  });

  return {
    automotiveGlass,
    darkSunroofGlass,
    tireRubber,
    satinBlackTrim,
    alloySilver,
    cabinDark,
    redTailLamp,
    dispose: () => {
      [
        automotiveGlass,
        darkSunroofGlass,
        tireRubber,
        satinBlackTrim,
        alloySilver,
        cabinDark,
        redTailLamp,
      ].forEach((m) => m.dispose());
    },
  };
}

export class PaintMaterialManager {
  private byModel: Partial<Record<ModelId, ZoneMaterialMap>> = {};

  ensureForModel(model: ModelId, initialPaint: CarPaintConfig, finish: FinishType): ZoneMaterialMap {
    const existing = this.byModel[model];
    if (existing) {
      this.applyPaint(model, initialPaint, finish);
      return existing;
    }

    const p = CALIBRATED_FINISH_PBR[finish];
    const zones = {} as ZoneMaterialMap;
    (['hood', 'doors', 'body'] as PaintZone[]).forEach((z) => {
      zones[z] = new THREE.MeshPhysicalMaterial({
        name: `CAD_Lacquer_${model}_${z}`,
        color: new THREE.Color(initialPaint[z].hex),
        metalness: p.metalness,
        roughness: p.roughness,
        clearcoat: p.clearcoat,
        clearcoatRoughness: p.clearcoatRoughness,
        reflectivity: 0.85,
        envMapIntensity: p.envMapIntensity,
        side: THREE.DoubleSide,
      });
    });

    this.byModel[model] = zones;
    return zones;
  }

  applyPaint(model: ModelId, paint: CarPaintConfig, finish: FinishType): void {
    const zones = this.byModel[model];
    if (!zones) return;
    const p = CALIBRATED_FINISH_PBR[finish];
    (['hood', 'doors', 'body'] as PaintZone[]).forEach((z) => {
      const mat = zones[z];
      mat.color.set(paint[z].hex);
      mat.metalness = p.metalness;
      mat.roughness = p.roughness;
      mat.clearcoat = p.clearcoat;
      mat.clearcoatRoughness = p.clearcoatRoughness;
      mat.envMapIntensity = p.envMapIntensity;
    });
  }

  dispose(): void {
    Object.values(this.byModel).forEach((zones) => {
      if (!zones) return;
      zones.hood.dispose();
      zones.doors.dispose();
      zones.body.dispose();
    });
    this.byModel = {};
  }
}
