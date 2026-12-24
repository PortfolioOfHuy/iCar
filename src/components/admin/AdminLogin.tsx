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
    <div className="min-h-screen bg-[#0a0807] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-[#120f0e] border border-[#e4d6cd]/18 rounded-2xl p-5 sm:p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2.5">
          <div className="flex justify-center">
            <IcaurWordmark header className="!h-[22px]" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#c49f70]/12 border border-[#c49f70]/35 text-[10.5px] uppercase tracking-[0.2em] text-[#c49f70] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Admin Console · PostgreSQL</span>
          </div>
          <h1 className="text-xl font-bold text-white">Đăng Nhập Quản Trị Sự Kiện</h1>
          <p className="text-xs text-[#e4d6cd]/75 leading-relaxed">
            Xác thực bảo mật qua máy chủ Backend &amp; PostgreSQL — theo dõi lượt truy cập và danh sách khách hàng
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor="adminUser" className="block text-xs font-semibold text-[#e4d6cd] mb-1.5">
              Tên đăng nhập
            </label>
            <div className="relative">
              <User
                className="w-4 h-4 text-[#c49f70]/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                placeholder="Nhập tên tài khoản quản trị"
                className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-[#1a1411] border border-[#e4d6cd]/18 focus:border-[#c49f70] focus:outline-none text-[16px] sm:text-sm text-white placeholder:text-[#e4d6cd]/40 disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label htmlFor="adminPass" className="block text-xs font-semibold text-[#e4d6cd] mb-1.5">
              Mật khẩu
            </label>
            <div className="relative">
              <Lock
                className="w-4 h-4 text-[#c49f70]/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                placeholder="Nhập mật khẩu quản trị"
                className="w-full min-h-[44px] pl-10 pr-11 rounded-xl bg-[#1a1411] border border-[#e4d6cd]/18 focus:border-[#c49f70] focus:outline-none text-[16px] sm:text-sm text-white placeholder:text-[#e4d6cd]/40 disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-[#e4d6cd]/65 hover:text-[#c49f70] flex items-center justify-center"
              >
                {showPass ? <EyeOff className="w-4 h-4" strokeWidth={1.8} /> : <Eye className="w-4 h-4" strokeWidth={1.8} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#7f1d1d]/30 border border-[#f87171]/40 text-xs text-[#fca5a5] leading-relaxed">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full cta-primary min-h-[46px] rounded-xl text-[13px] inline-flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2.2} />
                <span>Đang xác thực...</span>
              </>
            ) : (
              <span>Đăng Nhập Quản Trị</span>
            )}
          </button>
        </form>

        <div className="pt-2 border-t border-white/10 text-center">
          <button
            type="button"
            onClick={onBackToStudio}
            className="text-xs text-[#e4d6cd]/70 hover:text-[#c49f70] font-medium transition-colors inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={2} />
            <span>Quay lại Studio 3D</span>
          </button>
        </div>
      </div>
    </div>
  );
}
