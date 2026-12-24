import type { CustomerLeadRecord } from '../domain/types';

function escapeCsvCell(value: string | number): string {
  const s = String(value ?? '').replace(/\r?\n/g, ' ');
  if (s.includes(',') || s.includes('"') || s.includes(';')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Xuất danh sách khách hàng ra file CSV có UTF-8 BOM để Microsoft Excel hiển thị chuẩn tiếng Việt có dấu.
 */
export function exportLeadsToCsv(leads: CustomerLeadRecord[]): void {
  const headers = [
    'STT',
    'Thời gian',
    'Họ và tên',
    'Số điện thoại',
    'Email',
    'Mẫu xe',
    'Màu Nắp Capo',
    'Màu Cửa Xe',
    'Màu Thân Xe',
    'Chất liệu sơn',
    'Chữ ký Nắp Capo',
    'Số lần tải',
    'Link ảnh trên Host',
  ];

  const rows = leads.map((l, idx) => [
    idx + 1,
    new Date(l.createdAt).toLocaleString('vi-VN'),
    l.fullName,
    `'${l.phone}`,
    l.email,
    `iCAUR ${l.selectedModel}`,
    `${l.paintConfig?.hood?.name || ''} (${l.paintConfig?.hood?.hex || ''})`,
    `${l.paintConfig?.doors?.name || ''} (${l.paintConfig?.doors?.hex || ''})`,
    `${l.paintConfig?.body?.name || ''} (${l.paintConfig?.body?.hex || ''})`,
    l.finish.toUpperCase(),
    l.signatureText || 'Không có',
    l.downloadCount,
    l.latestImageUrl && l.latestImageUrl.startsWith('http') ? l.latestImageUrl : 'Local Preview',
  ]);

  const csvContent =
    '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.download = `iCAUR-Khach-Hang-Studio3D-${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
