import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Lỗi không xác định' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="min-h-[320px] flex items-center justify-center p-6 bg-[#120f0e] border border-[#e4d6cd]/15 rounded-xl text-center shadow-xl">
        <div className="max-w-md space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#f37021]/15 text-[#f37021] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" strokeWidth={1.8} />
          </div>
          <h3 className="text-base font-semibold text-white">
            {this.props.fallbackTitle || 'Không thể hiển thị khu vực này'}
          </h3>
          <p className="text-xs text-[#e4d6cd]/70 leading-relaxed">
            Trình duyệt vừa gặp sự cố tạm thời ({this.state.message}). Nhấn tải lại để khôi phục ngay.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="cta-primary px-5 py-2.5 rounded-md text-xs inline-flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" strokeWidth={2} />
            <span>Tải lại trang</span>
          </button>
        </div>
      </div>
    );
  }
}
