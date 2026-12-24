const ADMIN_SESSION_KEY = 'icaur_admin_auth_session_v2';

function getConfiguredCredentials(): { username: string; password: string; isDefault: boolean } {
  const envUser = (import.meta.env.VITE_ADMIN_USERNAME as string | undefined)?.trim();
  const envPass = (import.meta.env.VITE_ADMIN_PASSWORD as string | undefined)?.trim();

  const username = envUser || 'admin';
  const password = envPass || 'icaur2026';
  const isDefault = !envUser || !envPass;
  return { username, password, isDefault };
}

export function isUsingDefaultAdminCredentials(): boolean {
  return getConfiguredCredentials().isDefault;
}

export function loginAdmin(username: string, password: string): boolean {
  const cfg = getConfiguredCredentials();
  if (username.trim() === cfg.username && password === cfg.password) {
    try {
      sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({ user: cfg.username, at: Date.now() }));
    } catch {
      // ignore
    }
    return true;
  }
  return false;
}

export function isAdminAuthenticated(): boolean {
  try {
    const raw = sessionStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { user?: string; at?: number };
    if (!parsed.user || !parsed.at) return false;
    // Expire after 12 hours
    if (Date.now() - parsed.at > 12 * 60 * 60 * 1000) {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function getAuthenticatedAdminUser(): string {
  try {
    const raw = sessionStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return 'admin';
    const parsed = JSON.parse(raw) as { user?: string };
    return parsed.user || 'admin';
  } catch {
    return 'admin';
  }
}

export function logoutAdmin(): void {
  try {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    // ignore
  }
}
