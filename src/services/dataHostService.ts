import { createClient, type SupabaseClient } from '@supabase/supabase-js';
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

const ENV = {
  supabaseUrl: (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '',
  supabaseAnonKey: (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '',
  supabaseBucket: (import.meta.env.VITE_SUPABASE_BUCKET as string | undefined)?.trim() || 'car-exports',
  cloudinaryCloud: (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined)?.trim() || '',
  cloudinaryPreset: (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined)?.trim() || '',
  imgbbKey: (import.meta.env.VITE_IMGBB_API_KEY as string | undefined)?.trim() || '',
  customApiUrl: ((import.meta.env.VITE_CUSTOM_API_URL as string | undefined)?.trim() || '').replace(/\/$/, ''),
  customApiKey: (import.meta.env.VITE_CUSTOM_API_KEY as string | undefined)?.trim() || '',
};

let supabaseClient: SupabaseClient | null = null;

function getSupabase(): SupabaseClient | null {
  if (!ENV.supabaseUrl || !ENV.supabaseAnonKey) return null;
  if (!supabaseClient) {
    supabaseClient = createClient(ENV.supabaseUrl, ENV.supabaseAnonKey, {
      auth: { persistSession: false },
    });
  }
  return supabaseClient;
}

export function getHostProviderInfo(): {
  dataMode: 'supabase' | 'custom_api' | 'local';
  imageHostMode: 'supabase' | 'cloudinary' | 'imgbb' | 'custom_api' | 'local';
} {
  const dataMode =
    ENV.supabaseUrl && ENV.supabaseAnonKey
      ? 'supabase'
      : ENV.customApiUrl
        ? 'custom_api'
        : 'local';

  let imageHostMode: 'supabase' | 'cloudinary' | 'imgbb' | 'custom_api' | 'local' = 'local';
  if (ENV.cloudinaryCloud && ENV.cloudinaryPreset) {
    imageHostMode = 'cloudinary';
  } else if (ENV.imgbbKey) {
    imageHostMode = 'imgbb';
  } else if (ENV.supabaseUrl && ENV.supabaseAnonKey) {
    imageHostMode = 'supabase';
  } else if (ENV.customApiUrl) {
    imageHostMode = 'custom_api';
  }

  return { dataMode, imageHostMode };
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
// Local Preview Storage (fallback tức thì khi chưa cấu hình .env Cloud)
// ============================================================================
const LOCAL_VISITS_KEY = 'icaur_local_visits_v2';
const LOCAL_LEADS_KEY = 'icaur_local_leads_v2';
const LOCAL_EXPORTS_KEY = 'icaur_local_exports_v2';

function readLocalArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeLocalArray<T>(key: string, items: T[], maxItems = 400): void {
  try {
    localStorage.setItem(key, JSON.stringify(items.slice(0, maxItems)));
  } catch {
    // Quota safety: trim older entries
    try {
      localStorage.setItem(key, JSON.stringify(items.slice(0, Math.min(40, items.length))));
    } catch {
      // ignore
    }
  }
}

async function createCompactThumbnailDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const targetW = 420;
      const ratio = targetW / Math.max(img.width, 1);
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = Math.max(1, Math.round(img.height * ratio));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      }
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/webp', 0.78));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve('');
    };
    img.src = url;
  });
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
  const zones = sig.zones;
  if (zones) {
    (['hood', 'doorLeft', 'doorRight', 'rear'] as Array<SignatureState['placement']>).forEach((key) => {
      const layer = zones[key];
      if (!layer) return;
      const zName = PLACEMENT_TEXT[key];
      if (layer.mode === 'type' && layer.text.trim()) {
        parts.push(`${zName}: "${layer.text.trim()}"`);
      } else if (layer.mode === 'draw' && layer.strokes.length > 0) {
        parts.push(`${zName}: Ký tay (${layer.strokes.length} nét)`);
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

  const sb = getSupabase();
  if (sb) {
    try {
      await sb.from('site_visits').insert({
        session_id: record.sessionId,
        visitor_id: record.visitorId,
        page_path: record.pagePath,
        device_type: record.deviceType,
        user_agent: navigator.userAgent.slice(0, 240),
      });
      return;
    } catch {
      // fall through gracefully
    }
  }

  if (ENV.customApiUrl) {
    try {
      await fetch(`${ENV.customApiUrl}/visits`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(ENV.customApiKey ? { 'x-api-key': ENV.customApiKey } : {}),
        },
        body: JSON.stringify(record),
        keepalive: true,
      });
      return;
    } catch {
      // fall through
    }
  }

  const visits = readLocalArray<VisitRecord>(LOCAL_VISITS_KEY);
  visits.unshift(record);
  writeLocalArray(LOCAL_VISITS_KEY, visits, 800);
}

// ============================================================================
// 2. Upload Exported Transparent PNG to Host
// ============================================================================
export interface UploadImageResult {
  hostedUrl: string | null;
  provider: 'supabase' | 'cloudinary' | 'imgbb' | 'custom_api' | 'local';
  fileName: string;
  errorMessage?: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isValidUuid(val?: string): val is string {
  return Boolean(val && UUID_REGEX.test(val));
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

export async function uploadExportedPngToHost(blob: Blob, modelCode: ModelId): Promise<UploadImageResult> {
  const stamp = `${Date.now().toString(36)}-${randomToken(5)}`;
  const fileName = `iCAUR-${modelCode}-3D-Custom-${stamp}.png`;
  const UPLOAD_TIMEOUT_MS = 18000;

  // Priority A: Cloudinary Unsigned Upload (if configured)
  if (ENV.cloudinaryCloud && ENV.cloudinaryPreset) {
    try {
      const form = new FormData();
      form.append('file', blob, fileName);
      form.append('upload_preset', ENV.cloudinaryPreset);
      form.append('folder', 'icaur-studio-3d');
      const res = await withTimeout(
        fetch(`https://api.cloudinary.com/v1_1/${ENV.cloudinaryCloud}/image/upload`, {
          method: 'POST',
          body: form,
        }),
        UPLOAD_TIMEOUT_MS
      );
      if (res.ok) {
        const data = (await res.json()) as { secure_url?: string };
        if (data.secure_url) {
          return { hostedUrl: data.secure_url, provider: 'cloudinary', fileName };
        }
      }
    } catch (err) {
      console.warn('[upload] Cloudinary failed:', err);
    }
  }

  // Priority B: ImgBB (if configured)
  if (ENV.imgbbKey) {
    try {
      const form = new FormData();
      form.append('image', blob, fileName);
      const res = await withTimeout(
        fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(ENV.imgbbKey)}`, {
          method: 'POST',
          body: form,
        }),
        UPLOAD_TIMEOUT_MS
      );
      if (res.ok) {
        const data = (await res.json()) as { data?: { url?: string } };
        if (data.data?.url) {
          return { hostedUrl: data.data.url, provider: 'imgbb', fileName };
        }
      }
    } catch (err) {
      console.warn('[upload] ImgBB failed:', err);
    }
  }

  // Priority C: Supabase Storage Bucket (recommended default cloud host)
  const sb = getSupabase();
  if (sb) {
    try {
      const path = `${modelCode.toLowerCase()}/${fileName}`;
      const { error } = await withTimeout(
        sb.storage.from(ENV.supabaseBucket).upload(path, blob, {
          contentType: 'image/png',
          cacheControl: '31536000',
          upsert: false,
        }),
        UPLOAD_TIMEOUT_MS
      );
      if (!error) {
        const { data } = sb.storage.from(ENV.supabaseBucket).getPublicUrl(path);
        if (data?.publicUrl) {
          return { hostedUrl: data.publicUrl, provider: 'supabase', fileName };
        }
      } else {
        console.warn('[upload] Supabase Storage error:', error.message);
      }
    } catch (err) {
      console.warn('[upload] Supabase exception:', err);
    }
  }

  // Priority D: Custom REST API
  if (ENV.customApiUrl) {
    try {
      const form = new FormData();
      form.append('file', blob, fileName);
      form.append('model', modelCode);
      const res = await withTimeout(
        fetch(`${ENV.customApiUrl}/upload`, {
          method: 'POST',
          headers: ENV.customApiKey ? { 'x-api-key': ENV.customApiKey } : undefined,
          body: form,
        }),
        UPLOAD_TIMEOUT_MS
      );
      if (res.ok) {
        const data = (await res.json()) as { url?: string };
        if (data.url) {
          return { hostedUrl: data.url, provider: 'custom_api', fileName };
        }
      }
    } catch (err) {
      console.warn('[upload] Custom API upload failed:', err);
    }
  }

  // Fallback: Local Preview mode
  return {
    hostedUrl: null,
    provider: 'local',
    fileName,
    errorMessage: 'Chưa cấu hình Host Cloud trong .env — đang dùng chế độ Local Preview.',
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
): Promise<{ leadId: string; savedToCloud: boolean }> {
  const sessionId = getSessionId();
  const signatureText = formatSignatureSummary(input.sig);
  const nowIso = new Date().toISOString();

  const sb = getSupabase();
  if (sb) {
    try {
      let leadId: string | undefined = isValidUuid(input.profile.leadId)
        ? input.profile.leadId
        : undefined;
      let updatedExisting = false;

      if (leadId) {
        const { data: existing } = await sb
          .from('customer_leads')
          .select('id, download_count')
          .eq('id', leadId)
          .maybeSingle();

        if (existing) {
          const nextCount = ((existing as { download_count?: number }).download_count || 0) + 1;
          const { error: updErr } = await sb
            .from('customer_leads')
            .update({
              full_name: input.profile.fullName.trim(),
              phone: input.profile.phone.trim(),
              email: input.profile.email.trim(),
              selected_model: input.model,
              paint_config: input.paint,
              finish: input.finish,
              signature_text: signatureText,
              latest_image_url: input.hostedUrl || '',
              download_count: nextCount,
              updated_at: nowIso,
            })
            .eq('id', leadId);
          if (!updErr) updatedExisting = true;
        } else {
          leadId = undefined;
        }
      }

      if (!updatedExisting) {
        const { data: inserted, error } = await sb
          .from('customer_leads')
          .insert({
            session_id: sessionId,
            full_name: input.profile.fullName.trim(),
            phone: input.profile.phone.trim(),
            email: input.profile.email.trim(),
            selected_model: input.model,
            paint_config: input.paint,
            finish: input.finish,
            signature_text: signatureText,
            latest_image_url: input.hostedUrl || '',
            download_count: 1,
          })
          .select('id')
          .single();

        if (!error && inserted) {
          leadId = (inserted as { id: string }).id;
        }
      }

      if (input.hostedUrl) {
        await sb.from('custom_exports').insert({
          lead_id: leadId || null,
          session_id: sessionId,
          model_code: input.model,
          paint_config: input.paint,
          finish: input.finish,
          signature_summary: signatureText,
          image_url: input.hostedUrl,
          file_name: input.fileName,
        });
      }

      if (leadId) {
        return { leadId, savedToCloud: true };
      }
    } catch (err) {
      console.warn('[saveLead] Supabase error, falling back to local:', err);
    }
  }

  if (ENV.customApiUrl) {
    try {
      const res = await fetch(`${ENV.customApiUrl}/leads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(ENV.customApiKey ? { 'x-api-key': ENV.customApiKey } : {}),
        },
        body: JSON.stringify({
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
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { id?: string };
        return { leadId: data.id || input.profile.leadId || `lead_${randomToken(8)}`, savedToCloud: true };
      }
    } catch {
      // fall back to local
    }
  }

  // Local Preview storage with compact WebP thumbnail so Admin preview works offline too
  const previewThumb = input.hostedUrl || (await createCompactThumbnailDataUrl(input.blob));
  const leads = readLocalArray<CustomerLeadRecord>(LOCAL_LEADS_KEY);
  const existingIdx = input.profile.leadId
    ? leads.findIndex((l) => l.id === input.profile.leadId)
    : -1;

  let leadId = input.profile.leadId || `lead_${Date.now().toString(36)}_${randomToken(6)}`;

  if (existingIdx >= 0) {
    const prev = leads[existingIdx];
    leads[existingIdx] = {
      ...prev,
      fullName: input.profile.fullName.trim(),
      phone: input.profile.phone.trim(),
      email: input.profile.email.trim(),
      selectedModel: input.model,
      paintConfig: input.paint,
      finish: input.finish,
      signatureText,
      latestImageUrl: previewThumb || prev.latestImageUrl,
      downloadCount: prev.downloadCount + 1,
      updatedAt: nowIso,
    };
  } else {
    leads.unshift({
      id: leadId,
      sessionId,
      fullName: input.profile.fullName.trim(),
      phone: input.profile.phone.trim(),
      email: input.profile.email.trim(),
      selectedModel: input.model,
      paintConfig: input.paint,
      finish: input.finish,
      signatureText,
      latestImageUrl: previewThumb,
      downloadCount: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }
  writeLocalArray(LOCAL_LEADS_KEY, leads, 200);

  const exportsList = readLocalArray<ExportRecord>(LOCAL_EXPORTS_KEY);
  exportsList.unshift({
    id: `exp_${Date.now().toString(36)}_${randomToken(5)}`,
    leadId,
    sessionId,
    modelCode: input.model,
    paintConfig: input.paint,
    finish: input.finish,
    signatureSummary: signatureText,
    imageUrl: previewThumb,
    fileName: input.fileName,
    createdAt: nowIso,
  });
  writeLocalArray(LOCAL_EXPORTS_KEY, exportsList, 80);

  return { leadId, savedToCloud: false };
}

// ============================================================================
// 4. Fetch Admin Analytics & Leads Dashboard
// ============================================================================
function buildHourlyHistogram(visits: Array<{ createdAt: string }>): Array<{ hour: string; count: number }> {
  const today = new Date().toDateString();
  const buckets = new Array<number>(24).fill(0);
  visits.forEach((v) => {
    const d = new Date(v.createdAt);
    if (d.toDateString() === today) {
      buckets[d.getHours()]++;
    }
  });
  return buckets.map((count, h) => ({
    hour: `${String(h).padStart(2, '0')}h`,
    count,
  }));
}

export async function fetchAdminAnalytics(): Promise<AdminStatsSummary> {
  const { dataMode, imageHostMode } = getHostProviderInfo();
  const todayStr = new Date().toDateString();

  const sb = getSupabase();
  if (sb) {
    const [visitsRes, leadsRes, exportsRes] = await Promise.all([
      sb
        .from('site_visits')
        .select('id, session_id, visitor_id, page_path, device_type, created_at', { count: 'exact' })
        .order('created_at', { ascending: false })
        .limit(1000),
      sb
        .from('customer_leads')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .limit(1000),
      sb
        .from('custom_exports')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .limit(500),
    ]);

    const visits = (visitsRes.data || []).map((r: Record<string, unknown>) => ({
      id: String(r.id || ''),
      sessionId: String(r.session_id || ''),
      visitorId: String(r.visitor_id || ''),
      pagePath: String(r.page_path || '/'),
      deviceType: (r.device_type === 'mobile' || r.device_type === 'tablet' ? r.device_type : 'desktop') as
        | 'mobile'
        | 'tablet'
        | 'desktop',
      createdAt: String(r.created_at || new Date().toISOString()),
    }));

    const leads: CustomerLeadRecord[] = (leadsRes.data || []).map((r: Record<string, unknown>) => ({
      id: String(r.id || ''),
      sessionId: String(r.session_id || ''),
      fullName: String(r.full_name || ''),
      phone: String(r.phone || ''),
      email: String(r.email || ''),
      selectedModel: r.selected_model === 'V27' ? 'V27' : 'V23',
      paintConfig: (r.paint_config as CarPaintConfig) || {
        hood: { hex: '#E06A1B', name: 'Cam iCAUR V23' },
        doors: { hex: '#E06A1B', name: 'Cam iCAUR V23' },
        body: { hex: '#E06A1B', name: 'Cam iCAUR V23' },
      },
      finish: (r.finish === 'satin' || r.finish === 'matte' ? r.finish : 'metallic') as FinishType,
      signatureText: String(r.signature_text || 'Không có'),
      latestImageUrl: String(r.latest_image_url || ''),
      downloadCount: Number(r.download_count || 1),
      createdAt: String(r.created_at || new Date().toISOString()),
      updatedAt: String(r.updated_at || r.created_at || new Date().toISOString()),
    }));

    const recentExports: ExportRecord[] = (exportsRes.data || []).map((r: Record<string, unknown>) => ({
      id: String(r.id || ''),
      leadId: r.lead_id ? String(r.lead_id) : undefined,
      sessionId: String(r.session_id || ''),
      modelCode: r.model_code === 'V27' ? 'V27' : 'V23',
      paintConfig: (r.paint_config as CarPaintConfig) || {
        hood: { hex: '#E06A1B', name: 'Cam' },
        doors: { hex: '#E06A1B', name: 'Cam' },
        body: { hex: '#E06A1B', name: 'Cam' },
      },
      finish: (r.finish === 'satin' || r.finish === 'matte' ? r.finish : 'metallic') as FinishType,
      signatureSummary: String(r.signature_summary || ''),
      imageUrl: String(r.image_url || ''),
      fileName: String(r.file_name || ''),
      createdAt: String(r.created_at || new Date().toISOString()),
    }));

    const uniqueVisitors = new Set(visits.map((v) => v.visitorId)).size;
    const todayVisits = visits.filter((v) => new Date(v.createdAt).toDateString() === todayStr).length;
    const todayLeads = leads.filter((l) => new Date(l.createdAt).toDateString() === todayStr).length;

    const deviceBreakdown = { mobile: 0, tablet: 0, desktop: 0 };
    visits.forEach((v) => {
      deviceBreakdown[v.deviceType]++;
    });

    const modelBreakdown = { V23: 0, V27: 0 };
    leads.forEach((l) => {
      modelBreakdown[l.selectedModel]++;
    });

    return {
      mode: 'supabase',
      imageHostMode,
      totalVisits: visitsRes.count ?? visits.length,
      todayVisits,
      uniqueVisitors,
      totalLeads: leadsRes.count ?? leads.length,
      todayLeads,
      totalExports: Math.max(exportsRes.count ?? recentExports.length, leads.reduce((sum, l) => sum + l.downloadCount, 0)),
      modelBreakdown,
      deviceBreakdown,
      hourlyVisits: buildHourlyHistogram(visits),
      leads,
      recentExports,
    };
  }

  if (ENV.customApiUrl) {
    try {
      const headers = ENV.customApiKey ? { 'x-api-key': ENV.customApiKey } : undefined;
      const [statsRes, leadsRes] = await Promise.all([
        fetch(`${ENV.customApiUrl}/stats`, { headers }),
        fetch(`${ENV.customApiUrl}/leads`, { headers }),
      ]);
      if (statsRes.ok && leadsRes.ok) {
        const st = (await statsRes.json()) as Partial<AdminStatsSummary>;
        const leads = (await leadsRes.json()) as CustomerLeadRecord[];
        return {
          mode: 'custom_api',
          imageHostMode,
          totalVisits: st.totalVisits || 0,
          todayVisits: st.todayVisits || 0,
          uniqueVisitors: st.uniqueVisitors || 0,
          totalLeads: leads.length,
          todayLeads: leads.filter((l) => new Date(l.createdAt).toDateString() === todayStr).length,
          totalExports: st.totalExports || leads.reduce((s, l) => s + (l.downloadCount || 1), 0),
          modelBreakdown: st.modelBreakdown || {
            V23: leads.filter((l) => l.selectedModel === 'V23').length,
            V27: leads.filter((l) => l.selectedModel === 'V27').length,
          },
          deviceBreakdown: st.deviceBreakdown || { mobile: 0, tablet: 0, desktop: 0 },
          hourlyVisits: st.hourlyVisits || buildHourlyHistogram([]),
          leads,
          recentExports: st.recentExports || [],
        };
      }
    } catch {
      // fall through to local
    }
  }

  // Local Preview Aggregation
  const visits = readLocalArray<VisitRecord>(LOCAL_VISITS_KEY);
  const leads = readLocalArray<CustomerLeadRecord>(LOCAL_LEADS_KEY);
  const recentExports = readLocalArray<ExportRecord>(LOCAL_EXPORTS_KEY);

  const uniqueVisitors = new Set(visits.map((v) => v.visitorId)).size;
  const todayVisits = visits.filter((v) => new Date(v.createdAt).toDateString() === todayStr).length;
  const todayLeads = leads.filter((l) => new Date(l.createdAt).toDateString() === todayStr).length;
  const deviceBreakdown = { mobile: 0, tablet: 0, desktop: 0 };
  visits.forEach((v) => {
    deviceBreakdown[v.deviceType]++;
  });
  const modelBreakdown = {
    V23: leads.filter((l) => l.selectedModel === 'V23').length,
    V27: leads.filter((l) => l.selectedModel === 'V27').length,
  };

  return {
    mode: dataMode,
    imageHostMode,
    totalVisits: visits.length,
    todayVisits,
    uniqueVisitors,
    totalLeads: leads.length,
    todayLeads,
    totalExports: Math.max(recentExports.length, leads.reduce((s, l) => s + l.downloadCount, 0)),
    modelBreakdown,
    deviceBreakdown,
    hourlyVisits: buildHourlyHistogram(visits),
    leads,
    recentExports,
  };
}

export async function deleteLeadById(id: string): Promise<boolean> {
  const sb = getSupabase();
  if (sb) {
    const { error } = await sb.from('customer_leads').delete().eq('id', id);
    return !error;
  }

  const leads = readLocalArray<CustomerLeadRecord>(LOCAL_LEADS_KEY).filter((l) => l.id !== id);
  writeLocalArray(LOCAL_LEADS_KEY, leads);
  return true;
}
