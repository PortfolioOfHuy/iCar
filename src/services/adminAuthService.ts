const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || '').replace(/\/$/, '');

export interface AdminUserInfo {
  id: string;
  username: string;
  role: string;
}

let cachedUser: AdminUserInfo | null = null;

export async function loginAdmin(
  username: string,
  password: string
): Promise<{ ok: boolean; user?: AdminUserInfo; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ username: username.trim(), password }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      user?: AdminUserInfo;
      error?: string;
    };

    if (!res.ok || !data.ok || !data.user) {
      cachedUser = null;
      return {
        ok: false,
        error: data.error || 'Tên đăng nhập hoặc mật khẩu không đúng.',
      };
    }

    cachedUser = data.user;
    return { ok: true, user: data.user };
  } catch {
    return {
      ok: false,
      error: 'Không kết nối được tới Backend API. Vui lòng kiểm tra server đã khởi động chưa.',
    };
  }
}

export async function checkAdminSession(): Promise<{
  authenticated: boolean;
  user: AdminUserInfo | null;
  serverError?: string;
}> {
  try {
    const res = await fetch(`${API_BASE}/api/admin/me`, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    });

    if (res.status === 401) {
      cachedUser = null;
      return { authenticated: false, user: null };
    }

    const data = (await res.json().catch(() => ({}))) as {
      authenticated?: boolean;
      user?: AdminUserInfo;
      error?: string;
    };

    if (!res.ok || !data.authenticated || !data.user) {
      cachedUser = null;
      return {
        authenticated: false,
        user: null,
        serverError: data.error,
      };
    }

    cachedUser = data.user;
    return { authenticated: true, user: data.user };
  } catch {
    cachedUser = null;
    return {
      authenticated: false,
      user: null,
      serverError: 'Không kết nối được máy chủ Backend API.',
    };
  }
}

export function getAuthenticatedAdminUser(): string {
  return cachedUser?.username || 'admin';
}

export async function logoutAdmin(): Promise<void> {
  cachedUser = null;
  try {
    await fetch(`${API_BASE}/api/admin/logout`, {
      method: 'POST',
      credentials: 'include',
    });
  } catch {
    // ignore network failure on logout
  }
}
