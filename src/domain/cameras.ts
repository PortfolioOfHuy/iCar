import type { CameraPose, CameraPresetId, ModelId } from './types';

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
  { id: 'rear34', label: 'Góc 3/4 Sau' },
];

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
    case 'rear34':
      return { pos: [-5.0, 2.05, -5.4], target: [0, 0.92, 0] };
    case 'front34':
    default:
      return { pos: [5.0, 2.0, 5.4], target: [0, 0.92, 0] };
  }
}
