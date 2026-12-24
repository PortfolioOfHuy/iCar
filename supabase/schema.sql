-- ============================================================================
-- iCAUR Việt Nam Studio 3D — Supabase Schema v2.0 (High-Concurrency Production)
-- Hướng dẫn: Copy toàn bộ SQL này vào Supabase -> SQL Editor -> Run
-- ============================================================================

-- 1. Bảng theo dõi lượt truy cập website (tối ưu ghi nhanh cho lưu lượng cao)
create table if not exists public.site_visits (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  visitor_id text not null,
  page_path text not null default '/',
  device_type text not null default 'desktop',
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists idx_site_visits_created_at on public.site_visits (created_at desc);
create index if not exists idx_site_visits_visitor_id on public.site_visits (visitor_id);

-- 2. Bảng thu thập thông tin khách hàng khi tải ảnh (Họ tên, SĐT, Email)
create table if not exists public.customer_leads (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  full_name text not null,
  phone text not null,
  email text not null,
  selected_model text not null default 'V23',
  paint_config jsonb not null default '{}'::jsonb,
  finish text not null default 'metallic',
  signature_text text not null default '',
  latest_image_url text not null default '',
  download_count integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customer_leads_created_at on public.customer_leads (created_at desc);
create index if not exists idx_customer_leads_phone on public.customer_leads (phone);

-- 3. Bảng lịch sử ảnh PNG đã xuất & upload lên host để quét QR tải về
create table if not exists public.custom_exports (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.customer_leads(id) on delete set null,
  session_id text not null,
  model_code text not null,
  paint_config jsonb not null default '{}'::jsonb,
  finish text not null default 'metallic',
  signature_summary text not null default '',
  image_url text not null,
  file_name text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_custom_exports_created_at on public.custom_exports (created_at desc);

-- 4. Bật Row Level Security (RLS)
alter table public.site_visits enable row level security;
alter table public.customer_leads enable row level security;
alter table public.custom_exports enable row level security;

drop policy if exists "Allow public insert visits" on public.site_visits;
create policy "Allow public insert visits" on public.site_visits for insert to anon with check (true);
drop policy if exists "Allow read visits" on public.site_visits;
create policy "Allow read visits" on public.site_visits for select to anon using (true);

drop policy if exists "Allow public insert leads" on public.customer_leads;
create policy "Allow public insert leads" on public.customer_leads for insert to anon with check (true);
drop policy if exists "Allow public update lead" on public.customer_leads;
create policy "Allow public update lead" on public.customer_leads for update to anon using (true) with check (true);
drop policy if exists "Allow read leads" on public.customer_leads;
create policy "Allow read leads" on public.customer_leads for select to anon using (true);
drop policy if exists "Allow delete leads" on public.customer_leads;
create policy "Allow delete leads" on public.customer_leads for delete to anon using (true);

drop policy if exists "Allow public insert exports" on public.custom_exports;
create policy "Allow public insert exports" on public.custom_exports for insert to anon with check (true);
drop policy if exists "Allow read exports" on public.custom_exports;
create policy "Allow read exports" on public.custom_exports for select to anon using (true);

-- 5. Tạo Storage Bucket công khai cho ảnh PNG Custom (car-exports)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('car-exports', 'car-exports', true, 10485760, array['image/png', 'image/webp'])
on conflict (id) do update set public = true;

drop policy if exists "Public read car-exports" on storage.objects;
create policy "Public read car-exports"
  on storage.objects for select to anon
  using (bucket_id = 'car-exports');

drop policy if exists "Public upload car-exports" on storage.objects;
create policy "Public upload car-exports"
  on storage.objects for insert to anon
  with check (bucket_id = 'car-exports');
