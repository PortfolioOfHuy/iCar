import type {
  AdminStatsSummary,
  CarPaintConfig,
  CustomerLeadRecord,
  CustomerProfile,
  ExportRecord,
  FinishType,
  ModelId,
  SignatureState,
  VisitRecord,
} from '../domain/types';

export class AdminUnauthorizedError extends Error {
  constructor(message = 'Phiên đăng nhập quản trị đã hết hạn.') {
    super(message);
    this.name = 'AdminUnauthorizedError';
  }
}

const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || '').replace(/\/$/, '');

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

// ============================================================================
// Session & Visitor Identifiers (chịu tải cao, chống đếm trùng F5)
// ============================================================================
const VISITOR_ID_KEY = 'icaur_visitor_uid_v2';
const SESSION_ID_KEY = 'icaur_session_uid_v2';
const VISIT_LOGGED_KEY = 'icaur_visit_logged_v2';

function randomToken(len = 12): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const arr = new Uint8Array(len);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  let out = '';
  for (let i = 0; i < len; i++) out += chars[arr[i] % chars.length];
  return out;
}

export function getVisitorId(): string {
  try {
    let id = localStorage.getItem(VISITOR_ID_KEY);
    if (!id) {
      id = `vis_${Date.now().toString(36)}_${randomToken(8)}`;
      localStorage.setItem(VISITOR_ID_KEY, id);
    }
    return id;
  } catch {
    return `vis_${randomToken(10)}`;
  }
}

export function getSessionId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_ID_KEY);
    if (!id) {
      id = `ses_${Date.now().toString(36)}_${randomToken(8)}`;
      sessionStorage.setItem(SESSION_ID_KEY, id);
    }
    return id;
  } catch {
    return `ses_${randomToken(10)}`;
  }
}

function detectDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  const w = window.innerWidth;
  if (w < 640) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

// ============================================================================
// Validation cho Form Thu Thập Thông Tin Khi Tải Ảnh (Họ tên, SĐT, Email)
// ============================================================================
export interface LeadValidationErrors {
  fullName?: string;
  phone?: string;
  email?: string;
}

export function validateCustomerForm(input: {
  fullName: string;
  phone: string;
  email: string;
}): LeadValidationErrors {
  const errors: LeadValidationErrors = {};
  const name = input.fullName.trim();
  const phoneClean = input.phone.replace(/[\s.-]/g, '');
  const email = input.email.trim();

  if (name.length < 2) {
    errors.fullName = 'Vui lòng nhập họ và tên (tối thiểu 2 ký tự).';
  }

  if (!/^(\+84|84|0)[0-9]{8,10}$/.test(phoneClean)) {
    errors.phone = 'Số điện thoại chưa đúng định dạng Việt Nam (VD: 0912345678).';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    errors.email = 'Vui lòng nhập địa chỉ email hợp lệ.';
  }

  return errors;
}

const PLACEMENT_TEXT: Record<SignatureState['placement'], string> = {
  hood: 'Nắp Capo',
  doorLeft: 'Cửa Trái',
  doorRight: 'Cửa Phải',
  rear: 'Cốp Sau',
};

export function formatSignatureSummary(sig: SignatureState): string {
  const parts: string[] = [];
  const roofCnt = sig.roofProps?.length || 0;
  if (roofCnt > 0) {
    parts.push(`Nóc 3D: ${roofCnt} phụ kiện Noel`);
  }
  const zones = sig.zones;
  if (zones) {
    (['hood', 'doorLeft', 'doorRight', 'rear'] as Array<SignatureState['placement']>).forEach((key) => {
      const layer = zones[key];
      if (!layer) return;
      const zName = PLACEMENT_TEXT[key];
      const pieces: string[] = [];
      if (layer.mode === 'type' && layer.text.trim()) {
        pieces.push(`"${layer.text.trim()}"`);
      } else if (layer.mode === 'draw' && layer.strokes.length > 0) {
        pieces.push(`Ký tay (${layer.strokes.length} nét)`);
      }
      const stickerCnt = layer.stickers?.length || 0;
      if (stickerCnt > 0) {
        pieces.push(`${stickerCnt} decor Noel`);
      }
      if (pieces.length > 0) {
        parts.push(`${zName}: ${pieces.join(' + ')}`);
      }
    });
  }
  if (parts.length > 0) return parts.join(' · ');

  const zoneLabel = PLACEMENT_TEXT[sig.placement || 'hood'] || 'Nắp Capo';
  if (sig.mode === 'type' && sig.text.trim()) {
    return `${zoneLabel}: "${sig.text.trim()}"`;
  }
  if (sig.mode === 'draw' && sig.strokes.length > 0) {
    return `${zoneLabel}: Ký tay (${sig.strokes.length} nét)`;
  }
  return 'Không có';
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms);
    promise.then(
      (res) => {
        window.clearTimeout(timer);
        resolve(res);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

// ============================================================================
// 1. Track Page Visit (Fire-and-Forget, Non-Blocking)
// ============================================================================
export async function trackPageVisit(pagePath = '/'): Promise<void> {
  try {
    if (sessionStorage.getItem(VISIT_LOGGED_KEY) === '1') return;
    sessionStorage.setItem(VISIT_LOGGED_KEY, '1');
  } catch {
    // proceed
  }

  const record: VisitRecord = {
    id: `v_${Date.now().toString(36)}_${randomToken(6)}`,
    sessionId: getSessionId(),
    visitorId: getVisitorId(),
    pagePath,
    deviceType: detectDeviceType(),
    createdAt: new Date().toISOString(),
  };

  try {
    await fetch(apiUrl('/api/visits'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
      keepalive: true,
    });
  } catch {
    // ignore non-blocking telemetry failure
  }
}

// ============================================================================
// 2. Upload Exported Transparent PNG for QR Download
// ============================================================================
export interface UploadImageResult {
  hostedUrl: string | null;
  fileName: string;
}

export async function uploadExportedPngToHost(blob: Blob, modelCode: ModelId): Promise<UploadImageResult> {
  const stamp = `${Date.now().toString(36)}-${randomToken(5)}`;
  const fileName = `iCAUR-${modelCode}-3D-Custom-${stamp}.png`;
  const UPLOAD_TIMEOUT_MS = 25000;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const form = new FormData();
      form.append('model', modelCode);
      form.append('file', blob, fileName);

      const res = await withTimeout(
        fetch(apiUrl(`/api/upload?model=${encodeURIComponent(modelCode)}`), {
          method: 'POST',
          body: form,
        }),
        UPLOAD_TIMEOUT_MS
      );

      if (res.ok) {
        const data = (await res.json()) as { url?: string; fileName?: string };
        if (data.url) {
          return {
            hostedUrl: data.url,
            fileName: data.fileName || fileName,
          };
        }
      }
      if (res.status >= 400 && res.status < 500 && res.status !== 429) break;
    } catch (err) {
      if (attempt === 1) console.warn('[upload] Image upload failed:', err);
    }
    if (attempt === 0) {
      await new Promise((r) => window.setTimeout(r, 800));
    }
  }

  return {
    hostedUrl: null,
    fileName,
  };
}

// ============================================================================
// 3. Save Customer Lead + Export Record
// ============================================================================
export interface SubmitLeadAndExportInput {
  profile: CustomerProfile;
  model: ModelId;
  paint: CarPaintConfig;
  finish: FinishType;
  sig: SignatureState;
  blob: Blob;
  hostedUrl: string | null;
  fileName: string;
}

export async function saveLeadAndExportRecord(
  input: SubmitLeadAndExportInput
): Promise<{ leadId: string; saved: boolean }> {
  const sessionId = getSessionId();
  const signatureText = formatSignatureSummary(input.sig);

  const payload = JSON.stringify({
    leadId: input.profile.leadId,
    sessionId,
    fullName: input.profile.fullName.trim(),
    phone: input.profile.phone.trim(),
    email: input.profile.email.trim(),
    selectedModel: input.model,
    paintConfig: input.paint,
    finish: input.finish,
    signatureText,
    imageUrl: input.hostedUrl || '',
    fileName: input.fileName,
    fileSizeBytes: input.blob.size,
  });

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await withTimeout(
        fetch(apiUrl('/api/leads'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
        }),
        15000
      );

      if (res.ok) {
        const data = (await res.json()) as { id?: string };
        return {
          leadId: data.id || input.profile.leadId || `lead_${randomToken(8)}`,
          saved: true,
        };
      }
      if (res.status >= 400 && res.status < 500 && res.status !== 429) break;
    } catch (err) {
      if (attempt === 1) console.warn('[saveLead] API error:', err);
    }
    if (attempt === 0) {
      await new Promise((r) => window.setTimeout(r, 800));
    }
  }

  return {
    leadId: input.profile.leadId || `lead_${Date.now().toString(36)}_${randomToken(6)}`,
    saved: false,
  };
}

// ============================================================================
// 4. Fetch Admin Analytics & Leads Dashboard
// ============================================================================
export async function fetchAdminAnalytics(): Promise<AdminStatsSummary> {
  const res = await fetch(apiUrl('/api/admin/stats'), {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
  });

  if (res.status === 401) {
    throw new AdminUnauthorizedError();
  }

  const data = (await res.json().catch(() => ({}))) as Partial<AdminStatsSummary> & { error?: string };

  if (!res.ok) {
    throw new Error(data.error || `Không thể tải dữ liệu quản trị (HTTP ${res.status}).`);
  }

  const leads: CustomerLeadRecord[] = Array.isArray(data.leads) ? data.leads : [];
  const recentExports: ExportRecord[] = Array.isArray(data.recentExports) ? data.recentExports : [];

  return {
    totalVisits: data.totalVisits || 0,
    todayVisits: data.todayVisits || 0,
    uniqueVisitors: data.uniqueVisitors || 0,
    totalLeads: data.totalLeads ?? leads.length,
    todayLeads: data.todayLeads || 0,
    totalExports: data.totalExports || 0,
    modelBreakdown: data.modelBreakdown || { V23: 0, V27: 0 },
    deviceBreakdown: data.deviceBreakdown || { mobile: 0, tablet: 0, desktop: 0 },
    hourlyVisits: Array.isArray(data.hourlyVisits) ? data.hourlyVisits : [],
    leads,
    recentExports,
  };
}

export async function deleteLeadById(id: string): Promise<boolean> {
  const res = await fetch(apiUrl(`/api/admin/leads/${encodeURIComponent(id)}`), {
    method: 'DELETE',
    credentials: 'include',
  });

  if (res.status === 401) {
    throw new AdminUnauthorizedError();
  }

  return res.ok;
}
