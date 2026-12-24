import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react';
import { isUsingDefaultAdminCredentials, loginAdmin } from '../../services/adminAuthService';
import { IcaurWordmark } from '../common/IcaurWordmark';

interface AdminLoginProps {
  onSuccess: () => void;
  onBackToStudio: () => void;
}

export function AdminLogin({ onSuccess, onBackToStudio }: AdminLoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (loginAdmin(username, password)) {
      onSuccess();
    } else {
      setError('Tên đăng nhập hoặc mật khẩu không đúng (kiểm tra cấu hình trong file .env).');
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f7f5] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-white border border-black/[0.08] rounded-3xl p-6 sm:p-8 shadow-[0_20px_60px_rgba(20,18,16,0.08)] space-y-6">
        <div className="text-center space-y-2.5">
          <div className="flex justify-center">
            <IcaurWordmark header className="!h-[22px]" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fbf8f3] border border-[#b68d57]/35 text-[10.5px] uppercase tracking-[0.2em] text-[#b68d57] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Admin Console</span>
          </div>
          <h1 className="text-xl font-bold text-[#141210]">Đăng Nhập Quản Trị Sự Kiện</h1>
          <p className="text-xs text-[#5c564f]">
            Theo dõi lượt truy cập &amp; danh sách thông tin khách hàng tùy biến iCAUR 3D
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="adminUser" className="block text-xs font-semibold text-[#141210] mb-1.5">
              Tên đăng nhập
            </label>
            <div className="relative">
              <User
                className="w-4 h-4 text-[#8a837b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.8}
              />
              <input
                id="adminUser"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nhập VITE_ADMIN_USERNAME"
                className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-[#f7f7f5] border border-black/12 focus:border-[#141210] focus:bg-white focus:outline-none text-[16px] sm:text-sm text-[#141210] placeholder:text-[#8a837b]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="adminPass" className="block text-xs font-semibold text-[#141210] mb-1.5">
              Mật khẩu
            </label>
            <div className="relative">
              <Lock
                className="w-4 h-4 text-[#8a837b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.8}
              />
              <input
                id="adminPass"
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập VITE_ADMIN_PASSWORD"
                className="w-full min-h-[44px] pl-10 pr-11 rounded-xl bg-[#f7f7f5] border border-black/12 focus:border-[#141210] focus:bg-white focus:outline-none text-[16px] sm:text-sm text-[#141210] placeholder:text-[#8a837b]"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-[#5c564f] hover:text-[#141210] flex items-center justify-center"
              >
                {showPass ? <EyeOff className="w-4 h-4" strokeWidth={1.8} /> : <Eye className="w-4 h-4" strokeWidth={1.8} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#fef2f2] border border-[#fecaca] text-xs text-[#dc2626]">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full cta-primary min-h-[44px] rounded-md text-[13px]"
          >
            Đăng Nhập Quản Trị
          </button>
        </form>

        {isUsingDefaultAdminCredentials() && (
          <div className="p-3 rounded-xl bg-[#fffbeb] border border-[#fde68a] text-[11px] text-[#92400e] leading-relaxed">
            Đang dùng tài khoản mặc định mẫu (<code className="font-mono font-semibold">admin</code> /{' '}
            <code className="font-mono font-semibold">icaur2026</code>). Hãy đặt{' '}
            <code className="font-mono">VITE_ADMIN_USERNAME</code> &amp;{' '}
            <code className="font-mono">VITE_ADMIN_PASSWORD</code> trong <code className="font-mono">.env.local</code> trước khi mở sự kiện.
          </div>
        )}

        <div className="pt-2 border-t border-black/[0.07] text-center">
          <button
            type="button"
            onClick={onBackToStudio}
            className="text-xs text-[#5c564f] hover:text-[#141210] font-medium transition-colors inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={2} />
            <span>Quay lại Studio 3D</span>
          </button>
        </div>
      </div>
    </div>
  );
}
