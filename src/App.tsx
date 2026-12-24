import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { trackPageVisit } from './services/dataHostService';
import { checkAdminSession, type AdminUserInfo } from './services/adminAuthService';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { MobileDownloadPage } from './components/share/MobileDownloadPage';

const StudioPage = lazy(() =>
  import('./components/studio/StudioPage').then((m) => ({ default: m.StudioPage }))
);
const AdminLogin = lazy(() =>
  import('./components/admin/AdminLogin').then((m) => ({ default: m.AdminLogin }))
);
const AdminDashboard = lazy(() =>
  import('./components/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);

type AppRoute = 'studio' | 'download' | 'admin';

function detectRoute(): {
  route: AppRoute;
  downloadParams?: { img: string; model: string; fileName: string };
} {
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash || '';

  if (path.startsWith('/admin') || hash.startsWith('#/admin')) {
    return { route: 'admin' };
  }

  const searchParams = new URLSearchParams(window.location.search);
  const imgUrl = searchParams.get('img');
  if ((path.startsWith('/download') || Boolean(imgUrl)) && imgUrl && /^https?:\/\//i.test(imgUrl)) {
    const model = searchParams.get('m') === 'V27' ? 'V27' : 'V23';
    const fileName = searchParams.get('fn') || `iCAUR-${model}-3D-Custom.png`;
    return { route: 'download', downloadParams: { img: imgUrl, model, fileName } };
  }

  return { route: 'studio' };
}

function FullscreenLoader({
  label = 'Đang khởi tạo iCAUR Studio 3D...',
  light = false,
}: {
  label?: string;
  light?: boolean;
}) {
  return (
    <div
      className={`min-h-screen flex flex-col items-center justify-center gap-3 text-xs ${
        light ? 'bg-[#F4F6FA] text-[#475569]' : 'bg-[#0a0807] text-[#e4d6cd]/75'
      }`}
    >
      <Loader2
        className={`w-8 h-8 animate-spin ${light ? 'text-[#2563EB]' : 'text-[#c49f70]'}`}
        strokeWidth={2.2}
      />
      <span>{label}</span>
    </div>
  );
}

export function App() {
  const [routeInfo, setRouteInfo] = useState(detectRoute);
  const [adminUser, setAdminUser] = useState<AdminUserInfo | null>(null);
  const [checkingAdmin, setCheckingAdmin] = useState(() => detectRoute().route === 'admin');

  useEffect(() => {
    const onPop = () => setRouteInfo(detectRoute());
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onPop);
    };
  }, []);

  // Verify admin session against PostgreSQL backend whenever visiting /admin
  useEffect(() => {
    if (routeInfo.route !== 'admin') return;
    let cancelled = false;
    setCheckingAdmin(true);
    void checkAdminSession().then((res) => {
      if (cancelled) return;
      setAdminUser(res.authenticated ? res.user : null);
      setCheckingAdmin(false);
    });
    return () => {
      cancelled = true;
    };
  }, [routeInfo.route]);

  // Track customer visit non-blocking (exclude /admin)
  useEffect(() => {
    if (routeInfo.route === 'studio' || routeInfo.route === 'download') {
      const timer = window.setTimeout(() => {
        void trackPageVisit(window.location.pathname || '/');
      }, 400);
      return () => window.clearTimeout(timer);
    }
  }, [routeInfo.route]);

  const navigateTo = useCallback((path: string) => {
    window.history.pushState({}, '', path);
    setRouteInfo(detectRoute());
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  if (routeInfo.route === 'admin') {
    return (
      <ErrorBoundary fallbackTitle="Lỗi trang quản trị Admin">
        <Suspense fallback={<FullscreenLoader light label="Đang tải trang quản trị..." />}>
          {checkingAdmin ? (
            <FullscreenLoader light label="Đang kiểm tra phiên đăng nhập..." />
          ) : adminUser ? (
            <AdminDashboard
              adminUsername={adminUser.username}
              onLogout={() => setAdminUser(null)}
              onBackToStudio={() => navigateTo('/')}
            />
          ) : (
            <AdminLogin
              onSuccess={(user) => setAdminUser(user)}
              onBackToStudio={() => navigateTo('/')}
            />
          )}
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (routeInfo.route === 'download' && routeInfo.downloadParams) {
    return (
      <ErrorBoundary fallbackTitle="Lỗi tải ảnh QR">
        <MobileDownloadPage
          imageUrl={routeInfo.downloadParams.img}
          model={routeInfo.downloadParams.model}
          fileName={routeInfo.downloadParams.fileName}
          onGoToStudio={() => navigateTo('/')}
        />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary fallbackTitle="Ứng dụng Studio 3D cần khởi động lại">
      <Suspense fallback={<FullscreenLoader />}>
        <StudioPage />
      </Suspense>
    </ErrorBoundary>
  );
}

export default App;
