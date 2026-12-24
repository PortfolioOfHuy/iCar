import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, ShieldCheck, User } from 'lucide-react';
import { loginAdmin, type AdminUserInfo } from '../../services/adminAuthService';
import { IcaurWordmark } from '../common/IcaurWordmark';

interface AdminLoginProps {
  onSuccess: (user: AdminUserInfo) => void;
  onBackToStudio: () => void;
}

export function AdminLogin({ onSuccess, onBackToStudio }: AdminLoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const result = await loginAdmin(username, password);
      if (result.ok && result.user) {
        onSuccess(result.user);
      } else {
        setError(result.error || 'Tên đăng nhập hoặc mật khẩu không đúng.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-[#0F172A] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[420px] bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 shadow-[0_14px_38px_rgba(15,23,42,0.08)] space-y-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <IcaurWordmark header className="!h-[20px] !bg-[#0F172A]" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[11px] uppercase tracking-[0.14em] text-[#1D4ED8] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Cổng Quản Trị</span>
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-[#0F172A] tracking-tight">Đăng nhập hệ thống quản trị</h1>
            <p className="text-[13px] text-[#64748B] leading-relaxed">
              Theo dõi lượt truy cập và quản lý danh sách khách hàng đăng ký tại sự kiện
            </p>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor="adminUser" className="block text-[13px] font-semibold text-[#334155] mb-1.5">
              Tên đăng nhập
            </label>
            <div className="relative">
              <User
                className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.8}
              />
              <input
                id="adminUser"
                type="text"
                autoComplete="username"
                required
                disabled={submitting}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nhập tên đăng nhập"
                className="w-full h-[46px] pl-10 pr-3.5 rounded-xl bg-white border border-[#CBD5E1] focus:border-[#2563EB] focus:ring-3 focus:ring-[#2563EB]/15 focus:outline-none text-[16px] sm:text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all disabled:bg-[#F8FAFC]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="adminPass" className="block text-[13px] font-semibold text-[#334155] mb-1.5">
              Mật khẩu
            </label>
            <div className="relative">
              <Lock
                className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.8}
              />
              <input
                id="adminPass"
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                required
                disabled={submitting}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                className="w-full h-[46px] pl-10 pr-11 rounded-xl bg-white border border-[#CBD5E1] focus:border-[#2563EB] focus:ring-3 focus:ring-[#2563EB]/15 focus:outline-none text-[16px] sm:text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-all disabled:bg-[#F8FAFC]"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] flex items-center justify-center transition-colors"
              >
                {showPass ? <EyeOff className="w-4 h-4" strokeWidth={1.8} /> : <Eye className="w-4 h-4" strokeWidth={1.8} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[12.5px] text-[#B91C1C] leading-relaxed">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-[46px] px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-[13.5px] shadow-xs transition-all inline-flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2.2} />
                <span>Đang đăng nhập...</span>
              </>
            ) : (
              <span>Đăng nhập</span>
            )}
          </button>
        </form>

        <div className="pt-3 border-t border-[#E2E8F0] text-center">
          <button
            type="button"
            onClick={onBackToStudio}
            className="text-[13px] text-[#64748B] hover:text-[#2563EB] font-medium transition-colors inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={2} />
            <span>Quay lại trang Showroom 3D</span>
          </button>
        </div>
      </div>
    </div>
  );
}
