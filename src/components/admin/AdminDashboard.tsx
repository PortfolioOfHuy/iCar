import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Box,
  CheckCircle2,
  Cloud,
  Database,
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
import {
  AdminUnauthorizedError,
  deleteLeadById,
  fetchAdminAnalytics,
} from '../../services/dataHostService';
import { checkModelsAvailability } from '../../services/modelRepository';
import { exportLeadsToCsv } from '../../services/csvExportService';
import { getAuthenticatedAdminUser, logoutAdmin } from '../../services/adminAuthService';
import { IcaurWordmark } from '../common/IcaurWordmark';

interface AdminDashboardProps {
  adminUsername?: string;
  onLogout: () => void;
  onBackToStudio: () => void;
}

export function AdminDashboard({ adminUsername, onLogout, onBackToStudio }: AdminDashboardProps) {
  const [stats, setStats] = useState<AdminStatsSummary | null>(null);
  const [modelsStatus, setModelsStatus] = useState<ModelAssetStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [modelFilter, setModelFilter] = useState<'ALL' | 'V23' | 'V27'>('ALL');
  const [dateFilter, setDateFilter] = useState<'ALL' | 'TODAY'>('ALL');
  const [lightboxLead, setLightboxLead] = useState<CustomerLeadRecord | null>(null);

  const adminUser = adminUsername || getAuthenticatedAdminUser();

  const loadData = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const analytics = await fetchAdminAnalytics();
        setStats(analytics);
        setLoadError(null);
        if (!silent) {
          const assetChecks = await checkModelsAvailability();
          setModelsStatus(assetChecks);
        }
      } catch (err) {
        if (err instanceof AdminUnauthorizedError) {
          onLogout();
          return;
        }
        const msg = err instanceof Error ? err.message : 'Không thể tải dữ liệu từ PostgreSQL.';
        setLoadError(msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [onLogout]
  );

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
    try {
      await deleteLeadById(lead.id);
      await loadData(true);
    } catch (err) {
      if (err instanceof AdminUnauthorizedError) {
        onLogout();
      }
    }
  };

  const handleLogout = async () => {
    await logoutAdmin();
    onLogout();
  };

  const totalModelChoices = (stats?.modelBreakdown.V23 || 0) + (stats?.modelBreakdown.V27 || 0);
  const v23Pct = totalModelChoices > 0 ? Math.round(((stats?.modelBreakdown.V23 || 0) / totalModelChoices) * 100) : 50;
  const v27Pct = totalModelChoices > 0 ? 100 - v23Pct : 50;
  const conversionPct =
    stats && stats.totalVisits > 0 ? Math.min(100, Math.round((stats.totalLeads / stats.totalVisits) * 100)) : 0;

  const maxHourly = Math.max(1, ...(stats?.hourlyVisits.map((h) => h.count) || [1]));

  return (
    <div className="min-h-screen bg-[#0a0807] text-[#e4d6cd] pb-16">
      {/* Top Admin Header — Ver 23 Rock Glass */}
      <header className="icaur-header sticky top-0 z-40 h-[60px]">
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
            <span className="hidden sm:inline-block h-4 w-px bg-white/20" />
            <span className="text-[11px] uppercase tracking-[0.2em] text-[#c49f70] font-bold">
              Admin Analytics
            </span>
          </div>

          <div className="flex items-center gap-2">
            {stats && (
              <span
                className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border ${
                  stats.mode === 'postgres' || stats.mode === 'supabase' || stats.mode === 'custom_api'
                    ? 'bg-[#059669]/15 border-[#34d399]/35 text-[#34d399]'
                    : 'bg-[#c49f70]/12 border-[#c49f70]/35 text-[#c49f70]'
                }`}
              >
                {stats.mode === 'postgres' ? (
                  <>
                    <Database className="w-3.5 h-3.5" strokeWidth={2} />
                    <span>PostgreSQL · VPS Backend</span>
                  </>
                ) : stats.mode === 'local' ? (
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
                  ? 'border-[#c49f70] bg-[#c49f70] text-[#231815]'
                  : 'border-[#e4d6cd]/20 bg-[#120f0e] text-[#e4d6cd]/75'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${autoRefresh ? 'bg-[#166534] animate-pulse' : 'bg-white/25'}`}
              />
              <span>Auto 15s</span>
            </button>

            <button
              type="button"
              onClick={() => void loadData(true)}
              disabled={refreshing}
              className="min-h-[36px] px-3 rounded-full bg-[#120f0e] hover:border-[#c49f70] border border-[#e4d6cd]/20 text-xs font-semibold text-[#e4d6cd] inline-flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#c49f70] ${refreshing ? 'animate-spin' : ''}`} strokeWidth={2} />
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
              className="min-h-[36px] px-3 rounded-full bg-[#120f0e] hover:border-[#c49f70] border border-[#e4d6cd]/20 text-xs font-semibold text-[#e4d6cd]/80 hover:text-[#c49f70] hidden lg:inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Studio 3D</span>
            </button>

            <button
              type="button"
              onClick={() => void handleLogout()}
              title={`Đăng xuất (${adminUser})`}
              className="min-h-[36px] px-3 rounded-full bg-[#7f1d1d]/30 hover:bg-[#7f1d1d]/50 border border-[#f87171]/35 text-xs font-semibold text-[#fca5a5] inline-flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={2} />
              <span className="hidden md:inline">Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-10 pt-7 space-y-6">
        {loadError && (
          <div className="p-4 rounded-xl bg-[#7f1d1d]/30 border border-[#f87171]/45 text-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertTriangle className="w-4 h-4 text-[#f87171] shrink-0 mt-0.5" strokeWidth={2} />
              <div className="space-y-0.5 min-w-0">
                <p className="font-bold text-[#fca5a5]">Không thể kết nối dữ liệu PostgreSQL</p>
                <p className="text-[#fca5a5]/85 break-words">{loadError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadData(false)}
              className="px-3 py-1.5 rounded-lg bg-[#1a1411] border border-[#f87171]/40 text-[#fca5a5] hover:text-white font-semibold shrink-0"
            >
              Thử lại
            </button>
          </div>
        )}

        {/* KPI Cards Row */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-[#120f0e] border border-[#e4d6cd]/15 rounded-2xl p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#e4d6cd]/65 font-bold">
                Tổng Lượt Truy Cập
              </span>
              <span className="w-9 h-9 rounded-xl bg-[#1a1411] border border-[#c49f70]/25 text-[#c49f70] flex items-center justify-center">
                <TrendingUp className="w-4 h-4" strokeWidth={2} />
              </span>
            </div>
            <div className="text-3xl font-bold text-white tabular-nums">
              {loading ? '...' : (stats?.totalVisits || 0).toLocaleString('vi-VN')}
            </div>
            <p className="text-xs text-[#34d399] font-medium tabular-nums">
              Hôm nay: <strong>{(stats?.todayVisits || 0).toLocaleString('vi-VN')}</strong> lượt
            </p>
          </div>

          <div className="bg-[#120f0e] border border-[#e4d6cd]/15 rounded-2xl p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#e4d6cd]/65 font-bold">
                Khách Truy Cập Duy Nhất
              </span>
              <span className="w-9 h-9 rounded-xl bg-[#1a1411] border border-[#c49f70]/25 text-[#c49f70] flex items-center justify-center">
                <Users className="w-4 h-4" strokeWidth={2} />
              </span>
            </div>
            <div className="text-3xl font-bold text-white tabular-nums">
              {loading ? '...' : (stats?.uniqueVisitors || 0).toLocaleString('vi-VN')}
            </div>
            <p className="text-xs text-[#e4d6cd]/70 inline-flex items-center gap-3 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Smartphone className="w-3.5 h-3.5 text-[#c49f70]" strokeWidth={2} />
                {stats?.deviceBreakdown.mobile || 0} Mobile
              </span>
              <span className="inline-flex items-center gap-1">
                <Monitor className="w-3.5 h-3.5 text-[#c49f70]" strokeWidth={2} />
                {(stats?.deviceBreakdown.desktop || 0) + (stats?.deviceBreakdown.tablet || 0)} Desktop/Tab
              </span>
            </p>
          </div>

          <div className="bg-[#120f0e] border border-[#e4d6cd]/15 rounded-2xl p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#e4d6cd]/65 font-bold">
                Khách Hàng Đã Đăng Ký
              </span>
              <span className="w-9 h-9 rounded-xl bg-[#f37021]/15 border border-[#f37021]/30 text-[#f37021] flex items-center justify-center">
                <Users className="w-4 h-4" strokeWidth={2} />
              </span>
            </div>
            <div className="text-3xl font-bold text-white tabular-nums">
              {loading ? '...' : (stats?.totalLeads || 0).toLocaleString('vi-VN')}
            </div>
            <p className="text-xs text-[#e4d6cd]/70 tabular-nums">
              Hôm nay: <strong className="text-white">{stats?.todayLeads || 0}</strong> · Tỷ lệ điền form:{' '}
              <strong className="text-[#f37021]">{conversionPct}%</strong>
            </p>
          </div>

          <div className="bg-[#120f0e] border border-[#e4d6cd]/15 rounded-2xl p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#e4d6cd]/65 font-bold">
                Ảnh Đã Xuất &amp; Tỷ Lệ Xe
              </span>
              <span className="w-9 h-9 rounded-xl bg-[#059669]/15 border border-[#34d399]/30 text-[#34d399] flex items-center justify-center">
                <ImageIcon className="w-4 h-4" strokeWidth={2} />
              </span>
            </div>
            <div className="text-3xl font-bold text-white tabular-nums">
              {loading ? '...' : (stats?.totalExports || 0).toLocaleString('vi-VN')}
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] tabular-nums font-semibold">
                <span className="text-[#f37021]">V23: {v23Pct}% ({stats?.modelBreakdown.V23 || 0})</span>
                <span className="text-[#c49f70]">V27: {v27Pct}% ({stats?.modelBreakdown.V27 || 0})</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden flex">
                <div className="bg-[#f37021]" style={{ width: `${v23Pct}%` }} />
                <div className="bg-[#c49f70]" style={{ width: `${v27Pct}%` }} />
              </div>
            </div>
          </div>
        </section>

        {/* Hourly Chart + GLB Asset Health */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-[#120f0e] border border-[#e4d6cd]/15 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="eyebrow">LƯU LƯỢNG TRUY CẬP HÔM NAY</p>
                <h2 className="text-sm font-bold text-white mt-0.5">Phân bổ lượt truy cập 24 giờ</h2>
              </div>
              <span className="text-xs text-[#e4d6cd]/70 tabular-nums">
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
                          ? 'bg-gradient-to-t from-[#c49f70] to-[#f37021] group-hover:brightness-110'
                          : 'bg-white/10'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="text-[9px] text-[#e4d6cd]/50 mt-1.5 tabular-nums hidden sm:block">
                      {item.hour.replace('h', '')}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 bg-[#120f0e] border border-[#e4d6cd]/15 rounded-2xl p-5 space-y-3.5">
            <div>
              <p className="eyebrow">TÀI NGUYÊN MÔ HÌNH 3D (.GLB)</p>
              <h2 className="text-sm font-bold text-white mt-0.5">Trạng thái thư mục /public/models/</h2>
            </div>

            <div className="space-y-2.5">
              {modelsStatus.map((m) => (
                <div
                  key={m.model}
                  className="p-3 rounded-xl bg-[#1a1411] border border-white/8 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Box
                      className={`w-4 h-4 shrink-0 ${m.available ? 'text-[#34d399]' : 'text-[#c49f70]'}`}
                      strokeWidth={2}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white">iCAUR {m.model}</p>
                      <p className="text-[11px] text-[#e4d6cd]/65 truncate">
                        {m.available ? m.fileName : 'Chưa có file .glb — đang dùng mẫu dự phòng'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                      m.available
                        ? 'bg-[#059669]/15 text-[#34d399] border border-[#34d399]/35'
                        : 'bg-[#c49f70]/15 text-[#c49f70] border border-[#c49f70]/35'
                    }`}
                  >
                    {m.available ? 'Sẵn sàng' : 'Thiếu file'}
                  </span>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-[#e4d6cd]/55 leading-relaxed">
              Host ảnh: <strong className="text-[#c49f70] uppercase">{stats?.imageHostMode || 'local'}</strong> ·
              Admin: <strong className="text-white">{adminUser}</strong>
            </p>
          </div>
        </section>

        {/* Customer Leads Table */}
        <section className="bg-[#120f0e] border border-[#e4d6cd]/15 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3.5">
            <div>
              <p className="eyebrow">THÔNG TIN KHÁCH HÀNG THU THẬP KHI TẢI ẢNH</p>
              <h2 className="text-base font-bold text-white mt-0.5 tabular-nums">
                Tổng cộng {filteredLeads.length} khách hàng
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-none sm:w-64">
                <Search
                  className="w-4 h-4 text-[#c49f70]/75 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={2}
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm họ tên, SĐT, email..."
                  className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-[#1a1411] border border-[#e4d6cd]/18 focus:border-[#c49f70] focus:outline-none text-[16px] sm:text-xs text-white placeholder:text-[#e4d6cd]/45"
                />
              </div>

              <div className="flex rounded-xl bg-[#1a1411] border border-[#e4d6cd]/15 p-0.5 text-xs">
                {(['ALL', 'V23', 'V27'] as const).map((mf) => (
                  <button
                    key={mf}
                    type="button"
                    onClick={() => setModelFilter(mf)}
                    className={`min-h-[34px] px-3 rounded-lg font-semibold transition-all ${
                      modelFilter === mf ? 'bg-[#c49f70] text-[#231815]' : 'text-[#e4d6cd]/70 hover:text-white'
                    }`}
                  >
                    {mf === 'ALL' ? 'Tất cả xe' : mf}
                  </button>
                ))}
              </div>

              <div className="flex rounded-xl bg-[#1a1411] border border-[#e4d6cd]/15 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setDateFilter('ALL')}
                  className={`min-h-[34px] px-3 rounded-lg font-semibold transition-all ${
                    dateFilter === 'ALL' ? 'bg-[#c49f70] text-[#231815]' : 'text-[#e4d6cd]/70 hover:text-white'
                  }`}
                >
                  Tất cả
                </button>
                <button
                  type="button"
                  onClick={() => setDateFilter('TODAY')}
                  className={`min-h-[34px] px-3 rounded-lg font-semibold transition-all ${
                    dateFilter === 'TODAY' ? 'bg-[#c49f70] text-[#231815]' : 'text-[#e4d6cd]/70 hover:text-white'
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
                <tr className="bg-[#1a1411] border-b border-white/10 text-[10.5px] uppercase tracking-[0.16em] text-[#c49f70]">
                  <th className="py-3.5 px-4">Thời gian</th>
                  <th className="py-3.5 px-4">Họ và tên</th>
                  <th className="py-3.5 px-4">Số điện thoại</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Xe &amp; Sơn 3 vùng</th>
                  <th className="py-3.5 px-4">Chữ ký &amp; Họa tiết</th>
                  <th className="py-3.5 px-4">Ảnh bản Custom</th>
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 px-4 text-center text-[#e4d6cd]/55">
                      {loading
                        ? 'Đang tải dữ liệu khách hàng...'
                        : 'Chưa có khách hàng nào khớp bộ lọc. Khi khách tải ảnh trên Studio 3D, dữ liệu sẽ hiển thị ngay tại đây.'}
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-[#1a1411]/70 transition-colors">
                      <td className="py-3.5 px-4 whitespace-nowrap text-[#e4d6cd]/65 tabular-nums">
                        {new Date(lead.createdAt).toLocaleString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                          day: '2-digit',
                          month: '2-digit',
                        })}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-white">{lead.fullName}</td>
                      <td className="py-3.5 px-4 font-semibold text-[#f37021] tabular-nums whitespace-nowrap">
                        {lead.phone}
                      </td>
                      <td className="py-3.5 px-4 text-[#e4d6cd]">{lead.email}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              lead.selectedModel === 'V23'
                                ? 'bg-[#f37021]/20 text-[#f37021]'
                                : 'bg-[#c49f70]/20 text-[#c49f70]'
                            }`}
                          >
                            {lead.selectedModel}
                          </span>
                          <div className="flex items-center gap-1" title="Capo · Cửa · Thân">
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white/35"
                              style={{ backgroundColor: lead.paintConfig?.hood?.hex || '#E06A1B' }}
                              title={`Capo: ${lead.paintConfig?.hood?.name || ''}`}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white/35"
                              style={{ backgroundColor: lead.paintConfig?.doors?.hex || '#E06A1B' }}
                              title={`Cửa: ${lead.paintConfig?.doors?.name || ''}`}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white/35"
                              style={{ backgroundColor: lead.paintConfig?.body?.hex || '#E06A1B' }}
                              title={`Thân: ${lead.paintConfig?.body?.name || ''}`}
                            />
                          </div>
                          <span className="text-[10.5px] uppercase text-[#e4d6cd]/55">{lead.finish}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#e4d6cd]/75 max-w-[160px] truncate">
                        {lead.signatureText || 'Không có'}
                      </td>
                      <td className="py-3.5 px-4">
                        {lead.latestImageUrl ? (
                          <button
                            type="button"
                            onClick={() => setLightboxLead(lead)}
                            className="preview-alpha-grid w-20 h-12 rounded-lg border border-[#e4d6cd]/20 overflow-hidden flex items-center justify-center hover:border-[#c49f70] transition-colors"
                            title="Nhấn xem ảnh lớn"
                          >
                            <img
                              src={lead.latestImageUrl}
                              alt={`Custom ${lead.selectedModel}`}
                              className="w-full h-full object-contain"
                            />
                          </button>
                        ) : (
                          <span className="text-[#e4d6cd]/45">—</span>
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
                              className="w-8 h-8 rounded-lg bg-[#1a1411] hover:bg-[#c49f70] hover:text-[#231815] border border-[#e4d6cd]/18 text-[#c49f70] flex items-center justify-center transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.9} />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDeleteLead(lead)}
                            title="Xóa bản ghi"
                            className="w-8 h-8 rounded-lg bg-[#7f1d1d]/30 hover:bg-[#7f1d1d]/55 border border-[#f87171]/35 text-[#fca5a5] flex items-center justify-center transition-colors"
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
          className="fixed inset-0 z-50 bg-[#0a0807]/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#120f0e] border border-[#e4d6cd]/20 rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3.5 bg-[#231815]/80 border-b border-white/10 flex items-center justify-between">
              <div className="text-xs">
                <strong className="text-white text-sm">{lightboxLead.fullName}</strong>
                <span className="text-[#f37021] font-semibold ml-2 tabular-nums">{lightboxLead.phone}</span>
                <span className="text-[#e4d6cd]/70 ml-2">· {lightboxLead.email}</span>
              </div>
              <button
                type="button"
                onClick={() => setLightboxLead(null)}
                className="w-8 h-8 rounded-full bg-white/10 text-white hover:text-[#c49f70] flex items-center justify-center"
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="preview-alpha-grid rounded-xl border border-[#e4d6cd]/18 p-3 flex items-center justify-center min-h-[280px]">
                <img
                  src={lightboxLead.latestImageUrl}
                  alt={lightboxLead.fullName}
                  className="max-h-[400px] w-auto object-contain"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#34d399] font-semibold">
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
