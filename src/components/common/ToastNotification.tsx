import { useEffect } from 'react';
import { AlertCircle, Check, Info, TriangleAlert } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { formatWithIcaurLogo } from './IcaurWordmark';

export function ToastNotification() {
  const toast = useStudioStore((s) => s.toast);
  const dismissToast = useStudioStore((s) => s.dismissToast);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      dismissToast();
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [toast, dismissToast]);

  const iconEl = (() => {
    switch (toast?.kind) {
      case 'error':
        return <AlertCircle className="w-4 h-4 text-[#f87171]" strokeWidth={2} />;
      case 'warning':
        return <TriangleAlert className="w-4 h-4 text-[#fbbf24]" strokeWidth={2} />;
      case 'info':
        return <Info className="w-4 h-4 text-[#c49f70]" strokeWidth={2} />;
      default:
        return <Check className="w-4 h-4 text-[#34d399]" strokeWidth={2.4} />;
    }
  })();

  return (
    <div
      id="icaurToast"
      role="status"
      aria-live="polite"
      className={`fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-6 right-3 sm:right-6 z-[70] max-w-[92vw] sm:max-w-md transition-all duration-300 pointer-events-none ${
        toast ? 'translate-y-0 opacity-100' : 'translate-y-12 opacity-0'
      }`}
    >
      <div className="bg-[#1a1411] text-[#e4d6cd] border border-[#c49f70]/45 px-4 py-3 rounded-xl shadow-[0_14px_38px_rgba(0,0,0,0.55)] flex items-center gap-3">
        <span className="w-7 h-7 rounded-full bg-[#231815] border border-[#e4d6cd]/15 flex items-center justify-center shrink-0">
          {iconEl}
        </span>
        <span className="text-xs font-medium text-white leading-snug inline-flex flex-wrap items-center gap-1">
          {toast ? formatWithIcaurLogo(toast.text) : ''}
        </span>
      </div>
    </div>
  );
}
