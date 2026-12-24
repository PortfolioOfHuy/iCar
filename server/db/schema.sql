-- ============================================================================
-- iCAUR Việt Nam Studio 3D — PostgreSQL Production Schema (VPS)
-- Compatible with PostgreSQL 13+ (built-in gen_random_uuid(), zero superuser needed)
-- ============================================================================

-- 1. Tài khoản quản trị Admin (mật khẩu lưu dạng scrypt hash, tuyệt đối không lưu plaintext)
CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Lượt truy cập website (tối ưu ghi nhanh cho sự kiện 200+ khách đồng thời)
CREATE TABLE IF NOT EXISTS site_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
  visitor_id TEXT NOT NULL,
  page_path TEXT NOT NULL DEFAULT '/',
  device_type TEXT NOT NULL DEFAULT 'desktop',
  user_agent TEXT,
  ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_site_visits_created_at ON site_visits (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_site_visits_visitor_id ON site_visits (visitor_id);

-- 3. Thông tin khách hàng đăng ký khi xuất & tải ảnh bản Custom (Họ tên, SĐT, Email)
CREATE TABLE IF NOT EXISTS customer_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  selected_model TEXT NOT NULL DEFAULT 'V23',
  paint_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  finish TEXT NOT NULL DEFAULT 'metallic',
  signature_text TEXT NOT NULL DEFAULT '',
  latest_image_url TEXT NOT NULL DEFAULT '',
  download_count INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customer_leads_created_at ON customer_leads (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_customer_leads_phone ON customer_leads (phone);

-- 4. Lịch sử các bản ảnh PNG nền trong suốt đã upload lên VPS Host để quét QR
CREATE TABLE IF NOT EXISTS custom_exports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES customer_leads(id) ON DELETE SET NULL,
  session_id TEXT NOT NULL,
  model_code TEXT NOT NULL,
  paint_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  finish TEXT NOT NULL DEFAULT 'metallic',
  signature_summary TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size_bytes INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_custom_exports_created_at ON custom_exports (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_custom_exports_lead_id ON custom_exports (lead_id);
