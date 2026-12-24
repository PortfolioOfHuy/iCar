import type { CameraPose, CarPaintConfig, FinishType, ModelId, SignatureState } from '../domain/types';
import { buildFallbackDesignHashParams } from '../domain/urlHashCodec';

/**
 * Luôn sử dụng chính domain hiện tại (window.location.origin) để tạo đường dẫn mã QR hiển thị & tải ảnh:
 * - Khi có URL ảnh trên Host: trỏ tới `${origin}/download?img=...&m=...&fn=...`
 * - Khi chưa có URL Host riêng: trỏ tới `${origin}/#qr_dl=1&...` để tự hiển thị & tải đúng bản Custom
 */
export function buildQrDownloadTargetUrl(params: {
  hostedUrl: string | null;
  fileName: string;
  model: ModelId;
  paint: CarPaintConfig;
  finish: FinishType;
  sig: SignatureState;
  camera?: CameraPose | null;
}): string {
  const origin = window.location.origin.replace(/\/$/, '');

  if (params.hostedUrl && /^https?:\/\//i.test(params.hostedUrl)) {
    const q = new URLSearchParams();
    q.set('img', params.hostedUrl);
    q.set('m', params.model);
    q.set('fn', params.fileName);
    return `${origin}/download?${q.toString()}`;
  }

  const hashParams = buildFallbackDesignHashParams({
    model: params.model,
    paint: params.paint,
    finish: params.finish,
    sig: params.sig,
    camera: params.camera,
  });
  return `${origin}/#${hashParams.toString()}`;
}

/**
 * Lazy-load thư viện qrcode chỉ khi cần vẽ mã QR (208x208, EC Level L)
 */
export async function generateQrDataUrl(text: string): Promise<string> {
  const QRCode = await import('qrcode');
  return QRCode.toDataURL(text, {
    width: 208,
    margin: 1,
    errorCorrectionLevel: 'L',
    color: {
      dark: '#111111',
      light: '#ffffff',
    },
  });
}
