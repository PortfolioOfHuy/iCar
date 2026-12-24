import { Router } from 'express';
import { serverConfig } from '../config.js';
import { query } from '../db/pool.js';
import { verifyPassword } from '../auth/password.js';
import {
  clearSessionCookie,
  createSessionToken,
  invalidateAdminCache,
  requireAdminAuth,
  setSessionCookie,
  type AuthenticatedRequest,
} from '../auth/session.js';
import { createRateLimiter } from '../middleware/rateLimit.js';

export const adminRouter = Router();

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 15,
  message: 'Bạn đã thử đăng nhập sai quá nhiều lần. Vui lòng chờ 15 phút rồi thử lại.',
});

// 3-second stats cache so multiple Admin screens polling simultaneously never hammer PostgreSQL
let cachedStatsPayload: Record<string, unknown> | null = null;
let cachedStatsExpiresAt = 0;

export function invalidateAdminStatsCache(): void {
  cachedStatsPayload = null;
  cachedStatsExpiresAt = 0;
}

// ============================================================================
// 1. POST /api/admin/login — Xác thực Admin trực tiếp qua PostgreSQL (scrypt)
// ============================================================================
adminRouter.post('/login', loginRateLimiter, async (req, res) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const username = String(body.username || '').trim();
    const password = String(body.password || '');

    if (!username || !password) {
      res.status(400).json({ error: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.' });
      return;
    }

    const userRes = await query<{
      id: string;
      username: string;
      password_hash: string;
      role: string;
    }>(
      'SELECT id, username, password_hash, role FROM admin_users WHERE username = $1 LIMIT 1',
      [username]
    );

    if (userRes.rows.length === 0) {
      // Distinguish "no admin configured in DB at all" vs "wrong username"
      const totalAdmins = await query<{ cnt: string }>('SELECT COUNT(*)::text AS cnt FROM admin_users');
      if (Number(totalAdmins.rows[0]?.cnt || 0) === 0) {
        res.status(503).json({
          error:
            'Chưa khởi tạo tài khoản Admin trong PostgreSQL. Vui lòng thiết lập ADMIN_USERNAME & ADMIN_PASSWORD trong .env rồi khởi động lại máy chủ.',
        });
        return;
      }
      res.status(401).json({ error: 'Tên đăng nhập hoặc mật khẩu không đúng.' });
      return;
    }

    const admin = userRes.rows[0];
    const ok = await verifyPassword(password, admin.password_hash);
    if (!ok) {
      res.status(401).json({ error: 'Tên đăng nhập hoặc mật khẩu không đúng.' });
      return;
    }

    await query('UPDATE admin_users SET last_login_at = NOW() WHERE id = $1', [admin.id]);

    const token = createSessionToken(
      { id: admin.id, username: admin.username, role: admin.role },
      admin.password_hash
    );
    setSessionCookie(req, res, token);

    res.json({
      ok: true,
      user: {
        id: admin.id,
        username: admin.username,
        role: admin.role,
      },
    });
  } catch (err) {
    const status = (err as { statusCode?: number })?.statusCode || 500;
    const message = err instanceof Error ? err.message : 'Lỗi máy chủ khi đăng nhập.';
    res.status(status).json({ error: message });
  }
});

// ============================================================================
// 2. GET /api/admin/me — Kiểm tra phiên đăng nhập hợp lệ trên server
// ============================================================================
adminRouter.get('/me', requireAdminAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    authenticated: true,
    user: req.adminUser,
  });
});

// ============================================================================
// 3. POST /api/admin/logout — Đăng xuất & xóa cookie HttpOnly
// ============================================================================
adminRouter.post('/logout', (req: AuthenticatedRequest, res) => {
  if (req.adminUser?.id) invalidateAdminCache(req.adminUser.id);
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

// ============================================================================
// 4. GET /api/admin/stats — Thống kê & danh sách khách hàng từ PostgreSQL
// ============================================================================
adminRouter.get('/stats', requireAdminAuth, async (_req, res) => {
  try {
    if (cachedStatsPayload && cachedStatsExpiresAt > Date.now()) {
      res.json(cachedStatsPayload);
      return;
    }

    const tz = serverConfig.appTimezone;

    const [visitAggRes, hourlyRes, leadAggRes, exportAggRes, leadsListRes, exportsListRes] =
      await Promise.all([
        query<{
          total_visits: number;
          today_visits: number;
          unique_visitors: number;
          mobile_count: number;
          tablet_count: number;
          desktop_count: number;
        }>(
          `WITH bounds AS (
             SELECT (date_trunc('day', NOW() AT TIME ZONE $1) AT TIME ZONE $1) AS today_start
           )
           SELECT
             COUNT(*)::int AS total_visits,
             COUNT(*) FILTER (WHERE v.created_at >= b.today_start)::int AS today_visits,
             COUNT(DISTINCT v.visitor_id)::int AS unique_visitors,
             COUNT(*) FILTER (WHERE v.device_type = 'mobile')::int AS mobile_count,
             COUNT(*) FILTER (WHERE v.device_type = 'tablet')::int AS tablet_count,
             COUNT(*) FILTER (WHERE v.device_type NOT IN ('mobile', 'tablet'))::int AS desktop_count
           FROM site_visits v
           CROSS JOIN bounds b`,
          [tz]
        ),
        query<{ hr: number; cnt: number }>(
          `WITH bounds AS (
             SELECT (date_trunc('day', NOW() AT TIME ZONE $1) AT TIME ZONE $1) AS today_start
           )
           SELECT
             EXTRACT(HOUR FROM (v.created_at AT TIME ZONE $1))::int AS hr,
             COUNT(*)::int AS cnt
           FROM site_visits v
           CROSS JOIN bounds b
           WHERE v.created_at >= b.today_start
           GROUP BY hr
           ORDER BY hr ASC`,
          [tz]
        ),
        query<{
          total_leads: number;
          today_leads: number;
          v23_leads: number;
          v27_leads: number;
          sum_downloads: number;
        }>(
          `WITH bounds AS (
             SELECT (date_trunc('day', NOW() AT TIME ZONE $1) AT TIME ZONE $1) AS today_start
           )
           SELECT
             COUNT(*)::int AS total_leads,
             COUNT(*) FILTER (WHERE l.created_at >= b.today_start)::int AS today_leads,
             COUNT(*) FILTER (WHERE l.selected_model = 'V23')::int AS v23_leads,
             COUNT(*) FILTER (WHERE l.selected_model = 'V27')::int AS v27_leads,
             COALESCE(SUM(l.download_count), 0)::int AS sum_downloads
           FROM customer_leads l
           CROSS JOIN bounds b`,
          [tz]
        ),
        query<{ total_exports: number }>('SELECT COUNT(*)::int AS total_exports FROM custom_exports'),
        query<{
          id: string;
          session_id: string;
          full_name: string;
          phone: string;
          email: string;
          selected_model: string;
          paint_config: Record<string, unknown>;
          finish: string;
          signature_text: string;
          latest_image_url: string;
          download_count: number;
          created_at: Date;
          updated_at: Date;
        }>(
          `SELECT id, session_id, full_name, phone, email, selected_model,
                  paint_config, finish, signature_text, latest_image_url,
                  download_count, created_at, updated_at
           FROM customer_leads
           ORDER BY created_at DESC
           LIMIT 2000`
        ),
        query<{
          id: string;
          lead_id: string | null;
          session_id: string;
          model_code: string;
          paint_config: Record<string, unknown>;
          finish: string;
          signature_summary: string;
          image_url: string;
          file_name: string;
          created_at: Date;
        }>(
          `SELECT id, lead_id, session_id, model_code, paint_config, finish,
                  signature_summary, image_url, file_name, created_at
           FROM custom_exports
           ORDER BY created_at DESC
           LIMIT 200`
        ),
      ]);

    const vAgg = visitAggRes.rows[0] || {
      total_visits: 0,
      today_visits: 0,
      unique_visitors: 0,
      mobile_count: 0,
      tablet_count: 0,
      desktop_count: 0,
    };
    const lAgg = leadAggRes.rows[0] || {
      total_leads: 0,
      today_leads: 0,
      v23_leads: 0,
      v27_leads: 0,
      sum_downloads: 0,
    };
    const totalExportRows = exportAggRes.rows[0]?.total_exports || 0;

    const hourMap = new Map<number, number>();
    for (const r of hourlyRes.rows) hourMap.set(r.hr, r.cnt);
    const hourlyVisits = Array.from({ length: 24 }, (_, h) => ({
      hour: `${String(h).padStart(2, '0')}h`,
      count: hourMap.get(h) || 0,
    }));

    const leads = leadsListRes.rows.map((r) => ({
      id: r.id,
      sessionId: r.session_id,
      fullName: r.full_name,
      phone: r.phone,
      email: r.email,
      selectedModel: r.selected_model === 'V27' ? 'V27' : 'V23',
      paintConfig: r.paint_config || {
        hood: { hex: '#E06A1B', name: 'Cam iCAUR V23' },
        doors: { hex: '#E06A1B', name: 'Cam iCAUR V23' },
        body: { hex: '#E06A1B', name: 'Cam iCAUR V23' },
      },
      finish: r.finish === 'satin' || r.finish === 'matte' ? r.finish : 'metallic',
      signatureText: r.signature_text || 'Không có',
      latestImageUrl: r.latest_image_url || '',
      downloadCount: r.download_count || 1,
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
      updatedAt: r.updated_at instanceof Date ? r.updated_at.toISOString() : String(r.updated_at),
    }));

    const recentExports = exportsListRes.rows.map((r) => ({
      id: r.id,
      leadId: r.lead_id || undefined,
      sessionId: r.session_id,
      modelCode: r.model_code === 'V27' ? 'V27' : 'V23',
      paintConfig: r.paint_config || {
        hood: { hex: '#E06A1B', name: 'Cam' },
        doors: { hex: '#E06A1B', name: 'Cam' },
        body: { hex: '#E06A1B', name: 'Cam' },
      },
      finish: r.finish === 'satin' || r.finish === 'matte' ? r.finish : 'metallic',
      signatureSummary: r.signature_summary || '',
      imageUrl: r.image_url,
      fileName: r.file_name,
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    }));

    const payload = {
      totalVisits: vAgg.total_visits,
      todayVisits: vAgg.today_visits,
      uniqueVisitors: vAgg.unique_visitors,
      totalLeads: lAgg.total_leads,
      todayLeads: lAgg.today_leads,
      totalExports: Math.max(totalExportRows, lAgg.sum_downloads),
      modelBreakdown: {
        V23: lAgg.v23_leads,
        V27: lAgg.v27_leads,
      },
      deviceBreakdown: {
        mobile: vAgg.mobile_count,
        tablet: vAgg.tablet_count,
        desktop: vAgg.desktop_count,
      },
      hourlyVisits,
      leads,
      recentExports,
    };

    cachedStatsPayload = payload;
    cachedStatsExpiresAt = Date.now() + 3000;

    res.json(payload);
  } catch (err) {
    const status = (err as { statusCode?: number })?.statusCode || 500;
    const message = err instanceof Error ? err.message : 'Không thể truy vấn thống kê từ PostgreSQL.';
    res.status(status).json({ error: message });
  }
});

// ============================================================================
// 5. DELETE /api/admin/leads/:id — Xóa khách hàng khỏi PostgreSQL
// ============================================================================
adminRouter.delete('/leads/:id', requireAdminAuth, async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!UUID_REGEX.test(id)) {
      res.status(400).json({ error: 'Mã khách hàng không hợp lệ.' });
      return;
    }

    const del = await query<{ id: string }>(
      'DELETE FROM customer_leads WHERE id = $1 RETURNING id',
      [id]
    );
    if (del.rows.length === 0) {
      res.status(404).json({ error: 'Không tìm thấy khách hàng cần xóa.' });
      return;
    }

    invalidateAdminStatsCache();
    res.json({ ok: true, id });
  } catch (err) {
    const status = (err as { statusCode?: number })?.statusCode || 500;
    const message = err instanceof Error ? err.message : 'Không thể xóa khách hàng.';
    res.status(status).json({ error: message });
  }
});
