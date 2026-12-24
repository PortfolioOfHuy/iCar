import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Box,
  CheckCircle2,
  Cloud,
  Download,
  ExternalLink,
  FileSpreadsheet,
  HardDrive,
  Image as ImageIcon,
  LogOut,
  Monitor,
  RefreshCw,
  Search,
  Smartphone,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import type { AdminStatsSummary, CustomerLeadRecord, ModelAssetStatus } from '../../domain/types';
import { deleteLeadById, fetchAdminAnalytics } from '../../services/dataHostService';
import { checkModelsAvailability } from '../../services/modelRepository';
import { exportLeadsToCsv } from '../../services/csvExportService';
import { getAuthenticatedAdminUser, logoutAdmin } from '../../services/adminAuthService';
import { IcaurWordmark } from '../common/IcaurWordmark';

interface AdminDashboardProps {
  onLogout: () => void;
  onBackToStudio: () => void;
}

export function AdminDashboard({ onLogout, onBackToStudio }: AdminDashboardProps) {
  const [stats, setStats] = useState<AdminStatsSummary | null>(null);
  const [modelsStatus, setModelsStatus] = useState<ModelAssetStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [modelFilter, setModelFilter] = useState<'ALL' | 'V23' | 'V27'>('ALL');
  const [dateFilter, setDateFilter] = useState<'ALL' | 'TODAY'>('ALL');
  const [lightboxLead, setLightboxLead] = useState<CustomerLeadRecord | null>(null);

  const adminUser = getAuthenticatedAdminUser();

  const loadData = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const analytics = await fetchAdminAnalytics();
      setStats(analytics);
      if (!silent) {
        const assetChecks = await checkModelsAvailability();
        setModelsStatus(assetChecks);
      }
    } catch (err) {
      console.warn('[AdminDashboard] Refresh failed:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(() => {
      void loadData(true);
    }, 15000);
    return () => window.clearInterval(id);
  }, [autoRefresh, loadData]);

  const filteredLeads = useMemo(() => {
    if (!stats) return [];
    const q = searchQuery.trim().toLowerCase();
    const todayStr = new Date().toDateString();

    return stats.leads.filter((lead) => {
      if (modelFilter !== 'ALL' && lead.selectedModel !== modelFilter) return false;
      if (dateFilter === 'TODAY' && new Date(lead.createdAt).toDateString() !== todayStr) return false;
      if (q) {
        const hay = `${lead.fullName} ${lead.phone} ${lead.email} ${lead.selectedModel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [stats, searchQuery, modelFilter, dateFilter]);

  const handleDeleteLead = async (lead: CustomerLeadRecord) => {
    if (!window.confirm(`Xóa thông tin khách hàng "${lead.fullName}" (${lead.phone})?`)) return;
    await deleteLeadById(lead.id);
    await loadData(true);
  };

  const handleLogout = () => {
    logoutAdmin();
    onLogout();
  };

  const totalModelChoices = (stats?.modelBreakdown.V23 || 0) + (stats?.modelBreakdown.V27 || 0);
  const v23Pct = totalModelChoices > 0 ? Math.round(((stats?.modelBreakdown.V23 || 0) / totalModelChoices) * 100) : 50;
  const v27Pct = totalModelChoices > 0 ? 100 - v23Pct : 50;
  const conversionPct =
    stats && stats.totalVisits > 0 ? Math.min(100, Math.round((stats.totalLeads / stats.totalVisits) * 100)) : 0;

  const maxHourly = Math.max(1, ...(stats?.hourlyVisits.map((h) => h.count) || [1]));

  return (
    <div className="min-h-screen bg-[#f7f7f5] text-[#141210] pb-16">
      {/* Top Admin Header */}
      <header className="bg-white border-b border-[#e7e7e7] sticky top-0 z-40 h-[60px]">
        <div className="max-w-[1520px] mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToStudio}
              className="icaur-logo-link flex items-center gap-2.5"
              title="Về Studio 3D"
            >
              <IcaurWordmark header className="!h-[19px]" />
            </button>
            <span className="hidden sm:inline-block h-4 w-px bg-black/15" />
            <span className="text-[11px] uppercase tracking-[0.2em] text-[#b68d57] font-bold">
              Admin Analytics
            </span>
          </div>

          <div className="flex items-center gap-2">
            {stats && (
              <span
                className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border ${
                  stats.mode === 'supabase' || stats.mode === 'custom_api'
                    ? 'bg-[#ecfdf5] border-[#a7f3d0] text-[#059669]'
                    : 'bg-[#fffbeb] border-[#fde68a] text-[#b45309]'
                }`}
              >
                {stats.mode === 'local' ? (
                  <>
                    <HardDrive className="w-3.5 h-3.5" strokeWidth={2} />
                    <span>Chế độ Local Preview</span>
                  </>
                ) : (
                  <>
                    <Cloud className="w-3.5 h-3.5" strokeWidth={2} />
                    <span>Cloud Sync ({stats.mode === 'supabase' ? 'Supabase' : 'Custom API'})</span>
                  </>
                )}
              </span>
            )}

            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className={`min-h-[36px] px-3 rounded-full border text-xs font-semibold transition-colors hidden sm:inline-flex items-center gap-1.5 ${
                autoRefresh
                  ? 'border-[#141210] bg-[#141210] text-white'
                  : 'border-black/12 bg-white text-[#5c564f]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${autoRefresh ? 'bg-[#34d399] animate-pulse' : 'bg-black/25'}`}
              />
              <span>Auto 15s</span>
            </button>

            <button
              type="button"
              onClick={() => void loadData(true)}
              disabled={refreshing}
              className="min-h-[36px] px-3 rounded-full bg-white hover:border-black/30 border border-black/12 text-xs font-semibold text-[#141210] inline-flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#f37021] ${refreshing ? 'animate-spin' : ''}`} strokeWidth={2} />
              <span className="hidden sm:inline">Làm mới</span>
            </button>

            <button
              type="button"
              onClick={() => exportLeadsToCsv(filteredLeads)}
              disabled={filteredLeads.length === 0}
              className="cta-primary min-h-[36px] px-3.5 rounded-md text-xs inline-flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-4 h-4" strokeWidth={2} />
              <span className="hidden sm:inline">Xuất Excel / CSV</span>
              <span className="sm:hidden">CSV</span>
            </button>

            <button
              type="button"
              onClick={onBackToStudio}
              className="min-h-[36px] px-3 rounded-full bg-white hover:border-black/30 border border-black/12 text-xs font-semibold text-[#5c564f] hover:text-[#141210] hidden lg:inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Studio 3D</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title={`Đăng xuất (${adminUser})`}
              className="min-h-[36px] px-3 rounded-full bg-[#fef2f2] hover:bg-[#fee2e2] border border-[#fecaca] text-xs font-semibold text-[#dc2626] inline-flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={2} />
              <span className="hidden md:inline">Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-10 pt-7 space-y-6">
        {stats?.mode === 'local' && (
          <div className="p-4 rounded-2xl bg-[#fffbeb] border border-[#fde68a] text-xs space-y-1">
            <p className="font-bold text-[#92400e]">
              Đang chạy Chế độ Local Preview — Dữ liệu chỉ lưu trên trình duyệt hiện tại
            </p>
            <p className="text-[#78350f] leading-relaxed">
              Để đồng bộ lượt truy cập, thu thập thông tin từ <strong>200+ điện thoại khách hàng</strong> và upload ảnh PNG lên Host công khai: tạo project miễn phí trên <strong>Supabase</strong>, chạy{' '}
              <code className="px-1.5 py-0.5 rounded bg-black/8 font-mono">supabase/schema.sql</code> rồi điền{' '}
              <code className="px-1.5 py-0.5 rounded bg-black/8 font-mono">VITE_SUPABASE_URL</code> &amp;{' '}
              <code className="px-1.5 py-0.5 rounded bg-black/8 font-mono">VITE_SUPABASE_ANON_KEY</code> vào{' '}
              <code className="px-1.5 py-0.5 rounded bg-black/8 font-mono">.env.local</code> hoặc biến môi trường deploy.
            </p>
          </div>
        )}

        {/* KPI Cards Row */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-black/[0.08] rounded-2xl p-5 shadow-[0_4px_18px_rgba(20,18,16,0.03)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#5c564f] font-bold">
                Tổng Lượt Truy Cập
              </span>
              <span className="w-9 h-9 rounded-xl bg-[#fbf8f3] text-[#b68d57] flex items-center justify-center">
                <TrendingUp className="w-4 h-4" strokeWidth={2} />
              </span>
            </div>
            <div className="text-3xl font-bold text-[#141210] tabular-nums">
              {loading ? '...' : (stats?.totalVisits || 0).toLocaleString('vi-VN')}
            </div>
            <p className="text-xs text-[#059669] font-medium tabular-nums">
              Hôm nay: <strong>{(stats?.todayVisits || 0).toLocaleString('vi-VN')}</strong> lượt
            </p>
          </div>

          <div className="bg-white border border-black/[0.08] rounded-2xl p-5 shadow-[0_4px_18px_rgba(20,18,16,0.03)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#5c564f] font-bold">
                Khách Truy Cập Duy Nhất
              </span>
              <span className="w-9 h-9 rounded-xl bg-[#fbf8f3] text-[#b68d57] flex items-center justify-center">
                <Users className="w-4 h-4" strokeWidth={2} />
              </span>
            </div>
            <div className="text-3xl font-bold text-[#141210] tabular-nums">
              {loading ? '...' : (stats?.uniqueVisitors || 0).toLocaleString('vi-VN')}
            </div>
            <p className="text-xs text-[#5c564f] inline-flex items-center gap-3 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Smartphone className="w-3.5 h-3.5 text-[#b68d57]" strokeWidth={2} />
                {stats?.deviceBreakdown.mobile || 0} Mobile
              </span>
              <span className="inline-flex items-center gap-1">
                <Monitor className="w-3.5 h-3.5 text-[#b68d57]" strokeWidth={2} />
                {(stats?.deviceBreakdown.desktop || 0) + (stats?.deviceBreakdown.tablet || 0)} Desktop/Tab
              </span>
            </p>
          </div>

          <div className="bg-white border border-black/[0.08] rounded-2xl p-5 shadow-[0_4px_18px_rgba(20,18,16,0.03)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#5c564f] font-bold">
                Khách Hàng Đã Đăng Ký
              </span>
              <span className="w-9 h-9 rounded-xl bg-[#fff4ed] text-[#f37021] flex items-center justify-center">
                <Users className="w-4 h-4" strokeWidth={2} />
              </span>
            </div>
            <div className="text-3xl font-bold text-[#141210] tabular-nums">
              {loading ? '...' : (stats?.totalLeads || 0).toLocaleString('vi-VN')}
            </div>
            <p className="text-xs text-[#5c564f] tabular-nums">
              Hôm nay: <strong className="text-[#141210]">{stats?.todayLeads || 0}</strong> · Tỷ lệ điền form:{' '}
              <strong className="text-[#f37021]">{conversionPct}%</strong>
            </p>
          </div>

          <div className="bg-white border border-black/[0.08] rounded-2xl p-5 shadow-[0_4px_18px_rgba(20,18,16,0.03)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#5c564f] font-bold">
                Ảnh Đã Xuất &amp; Tỷ Lệ Xe
              </span>
              <span className="w-9 h-9 rounded-xl bg-[#ecfdf5] text-[#059669] flex items-center justify-center">
                <ImageIcon className="w-4 h-4" strokeWidth={2} />
              </span>
            </div>
            <div className="text-3xl font-bold text-[#141210] tabular-nums">
              {loading ? '...' : (stats?.totalExports || 0).toLocaleString('vi-VN')}
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] tabular-nums font-semibold">
                <span className="text-[#f37021]">V23: {v23Pct}% ({stats?.modelBreakdown.V23 || 0})</span>
                <span className="text-[#141210]">V27: {v27Pct}% ({stats?.modelBreakdown.V27 || 0})</span>
              </div>
              <div className="h-1.5 rounded-full bg-black/[0.08] overflow-hidden flex">
                <div className="bg-[#f37021]" style={{ width: `${v23Pct}%` }} />
                <div className="bg-[#141210]" style={{ width: `${v27Pct}%` }} />
              </div>
            </div>
          </div>
        </section>

        {/* Hourly Chart + GLB Asset Health */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white border border-black/[0.08] rounded-2xl p-5 shadow-[0_4px_18px_rgba(20,18,16,0.03)]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="eyebrow">LƯU LƯỢNG TRUY CẬP HÔM NAY</p>
                <h2 className="text-sm font-bold text-[#141210] mt-0.5">Phân bổ lượt truy cập 24 giờ</h2>
              </div>
              <span className="text-xs text-[#5c564f] tabular-nums">
                Đỉnh giờ cao điểm: <strong className="text-[#f37021]">{maxHourly}</strong> lượt
              </span>
            </div>

            <div className="h-[136px] flex items-end gap-1 sm:gap-1.5 pt-4">
              {(stats?.hourlyVisits || []).map((item) => {
                const heightPct = item.count > 0 ? Math.max(10, Math.round((item.count / maxHourly) * 100)) : 4;
                return (
                  <div
                    key={item.hour}
                    title={`${item.hour}: ${item.count} lượt truy cập`}
                    className="flex-1 flex flex-col items-center justify-end h-full group"
                  >
                    <div
                      className={`w-full rounded-t transition-all ${
                        item.count > 0
                          ? 'bg-gradient-to-t from-[#141210] to-[#f37021] group-hover:brightness-110'
                          : 'bg-black/[0.07]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="text-[9px] text-[#8a837b] mt-1.5 tabular-nums hidden sm:block">
                      {item.hour.replace('h', '')}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 bg-white border border-black/[0.08] rounded-2xl p-5 shadow-[0_4px_18px_rgba(20,18,16,0.03)] space-y-3.5">
            <div>
              <p className="eyebrow">TÀI NGUYÊN MÔ HÌNH 3D (.GLB)</p>
              <h2 className="text-sm font-bold text-[#141210] mt-0.5">Trạng thái thư mục /public/models/</h2>
            </div>

            <div className="space-y-2.5">
              {modelsStatus.map((m) => (
                <div
                  key={m.model}
                  className="p-3 rounded-xl bg-[#f7f7f5] border border-black/[0.06] flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Box
                      className={`w-4 h-4 shrink-0 ${m.available ? 'text-[#059669]' : 'text-[#d97706]'}`}
                      strokeWidth={2}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#141210]">iCAUR {m.model}</p>
                      <p className="text-[11px] text-[#5c564f] truncate">
                        {m.available ? m.fileName : 'Chưa có file .glb — đang dùng mẫu dự phòng'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                      m.available
                        ? 'bg-[#ecfdf5] text-[#059669] border border-[#a7f3d0]'
                        : 'bg-[#fffbeb] text-[#b45309] border border-[#fde68a]'
                    }`}
                  >
                    {m.available ? 'Sẵn sàng' : 'Thiếu file'}
                  </span>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-[#8a837b] leading-relaxed">
              Host ảnh: <strong className="text-[#141210] uppercase">{stats?.imageHostMode || 'local'}</strong> ·
              Admin: <strong className="text-[#141210]">{adminUser}</strong>
            </p>
          </div>
        </section>

        {/* Customer Leads Table */}
        <section className="bg-white border border-black/[0.08] rounded-3xl overflow-hidden shadow-[0_4px_18px_rgba(20,18,16,0.03)]">
          <div className="p-5 border-b border-black/[0.07] flex flex-col md:flex-row md:items-center justify-between gap-3.5">
            <div>
              <p className="eyebrow">THÔNG TIN KHÁCH HÀNG THU THẬP KHI TẢI ẢNH</p>
              <h2 className="text-base font-bold text-[#141210] mt-0.5 tabular-nums">
                Tổng cộng {filteredLeads.length} khách hàng
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-none sm:w-64">
                <Search
                  className="w-4 h-4 text-[#8a837b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={2}
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm họ tên, SĐT, email..."
                  className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-[#f7f7f5] border border-black/10 focus:border-[#141210] focus:bg-white focus:outline-none text-[16px] sm:text-xs text-[#141210] placeholder:text-[#8a837b]"
                />
              </div>

              <div className="flex rounded-xl bg-[#f1f2f5] border border-black/[0.07] p-0.5 text-xs">
                {(['ALL', 'V23', 'V27'] as const).map((mf) => (
                  <button
                    key={mf}
                    type="button"
                    onClick={() => setModelFilter(mf)}
                    className={`min-h-[34px] px-3 rounded-lg font-semibold transition-all ${
                      modelFilter === mf ? 'bg-white text-[#141210] shadow-sm' : 'text-[#5c564f] hover:text-[#141210]'
                    }`}
                  >
                    {mf === 'ALL' ? 'Tất cả xe' : mf}
                  </button>
                ))}
              </div>

              <div className="flex rounded-xl bg-[#f1f2f5] border border-black/[0.07] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setDateFilter('ALL')}
                  className={`min-h-[34px] px-3 rounded-lg font-semibold transition-all ${
                    dateFilter === 'ALL' ? 'bg-white text-[#141210] shadow-sm' : 'text-[#5c564f] hover:text-[#141210]'
                  }`}
                >
                  Tất cả
                </button>
                <button
                  type="button"
                  onClick={() => setDateFilter('TODAY')}
                  className={`min-h-[34px] px-3 rounded-lg font-semibold transition-all ${
                    dateFilter === 'TODAY' ? 'bg-white text-[#141210] shadow-sm' : 'text-[#5c564f] hover:text-[#141210]'
                  }`}
                >
                  Hôm nay
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[960px] text-xs">
              <thead>
                <tr className="bg-[#fafaf9] border-b border-black/[0.07] text-[10.5px] uppercase tracking-[0.16em] text-[#5c564f]">
                  <th className="py-3.5 px-4">Thời gian</th>
                  <th className="py-3.5 px-4">Họ và tên</th>
                  <th className="py-3.5 px-4">Số điện thoại</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Xe &amp; Sơn 3 vùng</th>
                  <th className="py-3.5 px-4">Chữ ký Capo</th>
                  <th className="py-3.5 px-4">Ảnh bản Custom</th>
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 px-4 text-center text-[#8a837b]">
                      {loading
                        ? 'Đang tải dữ liệu khách hàng...'
                        : 'Chưa có khách hàng nào khớp bộ lọc. Khi khách tải ảnh trên Studio 3D, dữ liệu sẽ hiển thị ngay tại đây.'}
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-[#fafaf9] transition-colors">
                      <td className="py-3.5 px-4 whitespace-nowrap text-[#5c564f] tabular-nums">
                        {new Date(lead.createdAt).toLocaleString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                          day: '2-digit',
                          month: '2-digit',
                        })}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#141210]">{lead.fullName}</td>
                      <td className="py-3.5 px-4 font-semibold text-[#f37021] tabular-nums whitespace-nowrap">
                        {lead.phone}
                      </td>
                      <td className="py-3.5 px-4 text-[#2b2724]">{lead.email}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              lead.selectedModel === 'V23'
                                ? 'bg-[#fff4ed] text-[#f37021]'
                                : 'bg-[#f1f2f5] text-[#141210]'
                            }`}
                          >
                            {lead.selectedModel}
                          </span>
                          <div className="flex items-center gap-1" title="Capo · Cửa · Thân">
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-black/20"
                              style={{ backgroundColor: lead.paintConfig?.hood?.hex || '#E06A1B' }}
                              title={`Capo: ${lead.paintConfig?.hood?.name || ''}`}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-black/20"
                              style={{ backgroundColor: lead.paintConfig?.doors?.hex || '#E06A1B' }}
                              title={`Cửa: ${lead.paintConfig?.doors?.name || ''}`}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-black/20"
                              style={{ backgroundColor: lead.paintConfig?.body?.hex || '#E06A1B' }}
                              title={`Thân: ${lead.paintConfig?.body?.name || ''}`}
                            />
                          </div>
                          <span className="text-[10.5px] uppercase text-[#8a837b]">{lead.finish}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#5c564f] max-w-[160px] truncate">
                        {lead.signatureText || 'Không có'}
                      </td>
                      <td className="py-3.5 px-4">
                        {lead.latestImageUrl ? (
                          <button
                            type="button"
                            onClick={() => setLightboxLead(lead)}
                            className="preview-alpha-grid w-20 h-12 rounded-xl border border-black/12 overflow-hidden flex items-center justify-center hover:border-[#f37021] transition-colors"
                            title="Nhấn xem ảnh lớn"
                          >
                            <img
                              src={lead.latestImageUrl}
                              alt={`Custom ${lead.selectedModel}`}
                              className="w-full h-full object-contain"
                            />
                          </button>
                        ) : (
                          <span className="text-[#8a837b]">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {lead.latestImageUrl && lead.latestImageUrl.startsWith('http') && (
                            <a
                              href={lead.latestImageUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Mở ảnh trên Host"
                              className="w-8 h-8 rounded-lg bg-[#f7f7f5] hover:bg-[#141210] hover:text-white border border-black/10 flex items-center justify-center transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.9} />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDeleteLead(lead)}
                            title="Xóa bản ghi"
                            className="w-8 h-8 rounded-lg bg-[#fef2f2] hover:bg-[#fee2e2] border border-[#fecaca] text-[#dc2626] flex items-center justify-center transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.9} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Lightbox Modal */}
      {lightboxLead && (
        <div
          onClick={() => setLightboxLead(null)}
          className="fixed inset-0 z-50 bg-[#141210]/60 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-black/10 rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3.5 bg-[#fafaf9] border-b border-black/[0.07] flex items-center justify-between">
              <div className="text-xs">
                <strong className="text-[#141210] text-sm">{lightboxLead.fullName}</strong>
                <span className="text-[#f37021] font-semibold ml-2 tabular-nums">{lightboxLead.phone}</span>
                <span className="text-[#5c564f] ml-2">· {lightboxLead.email}</span>
              </div>
              <button
                type="button"
                onClick={() => setLightboxLead(null)}
                className="w-8 h-8 rounded-full bg-[#f1f2f5] text-[#141210] flex items-center justify-center"
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="preview-alpha-grid rounded-2xl border border-black/[0.08] p-3 flex items-center justify-center min-h-[280px]">
                <img
                  src={lightboxLead.latestImageUrl}
                  alt={lightboxLead.fullName}
                  className="max-h-[400px] w-auto object-contain"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#059669] font-semibold">
                  <CheckCircle2 className="w-4 h-4" strokeWidth={2.2} />
                  <span>
                    iCAUR {lightboxLead.selectedModel} · {lightboxLead.finish.toUpperCase()} · {lightboxLead.downloadCount} lượt tải
                  </span>
                </span>
                <a
                  href={lightboxLead.latestImageUrl}
                  download={`iCAUR-${lightboxLead.selectedModel}-${lightboxLead.phone}.png`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cta-primary px-4 py-2 rounded-md text-xs inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" strokeWidth={2.2} />
                  <span>Tải ảnh về</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
