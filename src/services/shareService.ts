import type { CarPaintConfig, FinishType, ModelId } from '../domain/types';

export function triggerDownloadFromDataUrl(dataUrl: string, fileName: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function triggerDownloadFromUrl(url: string, fileName: string): Promise<boolean> {
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) throw new Error('Fetch failed');
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    triggerDownloadFromDataUrl(objectUrl, fileName);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
    return true;
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer');
    return false;
  }
}

export async function copyPngToClipboardWithFallback(
  blob: Blob,
  dataUrl: string,
  fileName: string
): Promise<'copied' | 'downloaded'> {
  try {
    if (navigator.clipboard && typeof window.ClipboardItem !== 'undefined') {
      await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
      return 'copied';
    }
  } catch {
    // fallback below
  }
  triggerDownloadFromDataUrl(dataUrl, fileName);
  return 'downloaded';
}

export async function nativeWebSharePng(
  blob: Blob,
  dataUrl: string,
  model: ModelId,
  paint: CarPaintConfig,
  fileName: string
): Promise<'shared' | 'downloaded'> {
  const text = `Bản Custom 3D iCAUR ${model} — Capo: ${paint.hood.name}, Cửa: ${paint.doors.name}, Thân: ${paint.body.name}`;
  try {
    if (navigator.share) {
      const file = new File([blob], fileName, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `iCAUR ${model} Bespoke 3D Custom`,
          text,
          files: [file],
        });
        return 'shared';
      }
    }
  } catch {
    // user cancelled or unsupported
  }
  triggerDownloadFromDataUrl(dataUrl, fileName);
  return 'downloaded';
}

/** Hàm mở rộng Ver 23 (ẩn trên UI mặc định, sẵn sàng kích hoạt) */
export function shareSocialPlatform(
  platform: 'facebook' | 'twitter' | 'zalo',
  model: ModelId,
  paint: CarPaintConfig,
  dataUrl: string
): void {
  const desc = `Bản độ 3D độc bản iCAUR ${model} | Nắp Capo: ${paint.hood.name} · Cửa xe: ${paint.doors.name} · Thân xe: ${paint.body.name}.`;
  const shareUrl = `https://icaur.vn/${model.toLowerCase()}`;
  if (platform === 'facebook') {
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(desc)}`,
      '_blank',
      'width=680,height=520'
    );
  } else if (platform === 'twitter') {
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(desc)}&url=${encodeURIComponent(shareUrl)}`,
      '_blank',
      'width=680,height=520'
    );
  } else if (platform === 'zalo') {
    triggerDownloadFromDataUrl(dataUrl, `iCAUR-${model}-3D-Custom.png`);
  }
}

export function handleEmailCustomDesign(params: {
  toEmail: string;
  senderName?: string;
  note?: string;
  model: ModelId;
  paint: CarPaintConfig;
  finish: FinishType;
  dataUrl: string;
}): void {
  const sender = params.senderName?.trim() || 'Khách hàng iCAUR Việt Nam';
  triggerDownloadFromDataUrl(params.dataUrl, `iCAUR-${params.model}-3D-Custom.png`);
  const subject = `[iCAUR Việt Nam] Bản thiết kế 3D Custom iCAUR ${params.model} - ${sender}`;
  const body = [
    'Xin chào,',
    '',
    `${sender} gửi đến bạn cấu hình tùy biến mẫu xe 3D CAD iCAUR ${params.model}:`,
    `• Mẫu xe: iCAUR ${params.model}`,
    `• Màu Nắp Capo: ${params.paint.hood.name} (${params.paint.hood.hex})`,
    `• Màu Cửa xe: ${params.paint.doors.name} (${params.paint.doors.hex})`,
    `• Màu Thân xe: ${params.paint.body.name} (${params.paint.body.hex})`,
    `• Hoàn thiện bề mặt: ${params.finish.toUpperCase()}`,
    params.note ? `• Lời nhắn: "${params.note}"` : '',
  ]
    .filter(Boolean)
    .join('\n');

  window.location.href = `mailto:${encodeURIComponent(params.toEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
