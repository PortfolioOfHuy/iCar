import { Fragment, type ReactNode } from 'react';

interface WordmarkProps {
  className?: string;
  header?: boolean;
}

export function IcaurWordmark({ className = '', header = false }: WordmarkProps) {
  return (
    <span
      className={`${header ? 'icaur-header-logo' : 'icaur-wordmark'} ${className}`.trim()}
      role="img"
      aria-label="iCAUR"
    >
      <span className="sr-only">iCAUR</span>
    </span>
  );
}

/**
 * Thay thế mọi chữ "iCAUR" trong chuỗi bằng Logo Wordmark chính hãng kế thừa màu/cỡ chữ
 * và giữ văn bản ẩn cho trình đọc màn hình (giống 1:1 hàm formatWithIcaurLogo Ver 23).
 */
export function formatWithIcaurLogo(text: string): ReactNode {
  if (!text.includes('iCAUR')) return text;
  const parts = text.split('iCAUR');
  return parts.map((part, idx) => (
    <Fragment key={idx}>
      {part}
      {idx < parts.length - 1 && <IcaurWordmark className="mx-0.5" />}
    </Fragment>
  ));
}
