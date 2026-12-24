import type { CameraPose, CameraPresetId, ModelId, SignaturePlacement } from './types';

export interface CameraPresetOption {
  id: CameraPresetId;
  label: string;
  highlight?: boolean;
}

export const CAMERA_PRESET_OPTIONS: CameraPresetOption[] = [
  { id: 'front34', label: 'Góc 3/4 Trước' },
  { id: 'front', label: 'Chính Diện' },
  { id: 'side', label: 'Ngang Hông' },
  { id: 'hood', label: 'Cận Nắp Capo', highlight: true },
  { id: 'roof', label: 'Nóc Xe 3D' },
  { id: 'rear34', label: 'Góc 3/4 Sau' },
];

export const SIGNATURE_PLACEMENT_LABELS: Record<
  SignaturePlacement,
  { label: string; shortLabel: string; cameraView: CameraPresetId }
> = {
  hood: { label: 'Nắp Capo', shortLabel: 'Nắp Capo', cameraView: 'hood' },
  doorLeft: { label: 'Cửa Trái', shortLabel: 'Cửa Trái', cameraView: 'doorLeft' },
  doorRight: { label: 'Cửa Phải', shortLabel: 'Cửa Phải', cameraView: 'doorRight' },
  rear: { label: 'Cốp Sau', shortLabel: 'Cốp Sau', cameraView: 'rear' },
};

export function getCameraPresetPose(view: CameraPresetId, model: ModelId): CameraPose {
  const isV27 = model === 'V27';
  switch (view) {
    case 'front':
      return { pos: [0, 1.65, 7.2], target: [0, 0.92, 0] };
    case 'side':
      return { pos: [6.8, 1.62, 0.05], target: [0, 0.92, 0] };
    case 'hood': {
      const hz = isV27 ? 1.72 : 1.48;
      return { pos: [0, 3.05, hz + 1.85], target: [0, 1.05, hz - 0.1] };
    }
    case 'doorLeft': {
      const dx = isV27 ? 5.15 : 4.7;
      return { pos: [dx, 1.28, 0.12], target: [0, 0.85, -0.15] };
    }
    case 'doorRight': {
      const dx = isV27 ? 5.15 : 4.7;
      return { pos: [-dx, 1.28, 0.12], target: [0, 0.85, -0.15] };
    }
    case 'rear': {
      const rz = isV27 ? -5.35 : -4.85;
      return { pos: [0, 1.42, rz], target: [0, 0.96, -1.0] };
    }
    case 'roof': {
      const dist = isV27 ? 5.25 : 4.65;
      return { pos: [dist * 0.62, 3.65, dist * 0.68], target: [0, 1.82, -0.15] };
    }
    case 'rear34':
      return { pos: [-5.0, 2.05, -5.4], target: [0, 0.92, 0] };
    case 'front34':
    default:
      return { pos: [5.0, 2.0, 5.4], target: [0, 0.92, 0] };
  }
}
