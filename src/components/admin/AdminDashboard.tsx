import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Image as ImageIcon,
  LogOut,
  Monitor,
  PieChart,
  RefreshCw,
  Search,
  Smartphone,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { AdminStatsSummary, CustomerLeadRecord } from '../../domain/types';
import {
  AdminUnauthorizedError,
  deleteLeadById,
  fetchAdminAnalytics,
} from '../../services/dataHostService';
import { exportLeadsToCsv } from '../../services/csvExportService';
import { getAuthenticatedAdminUser, logoutAdmin } from '../../services/adminAuthService';
import { IcaurWordmark } from '../common/IcaurWordmark';

const LEADS_PER_PAGE = 10;

function getPaginationItems(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const items: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) items.push('ellipsis');
  for (let p = start; p <= end; p++) items.push(p);
  if (end < total - 1) items.push('ellipsis');
  items.push(total);
  return items;
}

interface AdminDashboardProps {
  adminUsername?: string;
  onLogout: () => void;
  onBackToStudio: () => void;
}

export function AdminDashboard({ adminUsername, onLogout, onBackToStudio }: AdminDashboardProps) {
  const [stats, setStats] = useState<AdminStatsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [modelFilter, setModelFilter] = useState<'ALL' | 'V23' | 'V27'>('ALL');
  const [dateFilter, setDateFilter] = useState<'ALL' | 'TODAY'>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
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
      } catch (err) {
        if (err instanceof AdminUnauthorizedError) {
          onLogout();
          return;
        }
        setLoadError('Không thể tải dữ liệu thống kê từ máy chủ. Vui lòng thử lại.');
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

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, modelFilter, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / LEADS_PER_PAGE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedLeads = useMemo(() => {
    const start = (safePage - 1) * LEADS_PER_PAGE;
    return filteredLeads.slice(start, start + LEADS_PER_PAGE);
  }, [filteredLeads, safePage]);

  const paginationItems = useMemo(() => getPaginationItems(safePage, totalPages), [safePage, totalPages]);
  const pageStartDisplay = filteredLeads.length === 0 ? 0 : (safePage - 1) * LEADS_PER_PAGE + 1;
  const pageEndDisplay = Math.min(safePage * LEADS_PER_PAGE, filteredLeads.length);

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

  const mobileCount = stats?.deviceBreakdown.mobile || 0;
  const desktopCount = (stats?.deviceBreakdown.desktop || 0) + (stats?.deviceBreakdown.tablet || 0);
  const totalDevices = mobileCount + desktopCount;
  const mobilePct = totalDevices > 0 ? Math.round((mobileCount / totalDevices) * 100) : 0;
  const desktopPct = totalDevices > 0 ? 100 - mobilePct : 0;

  const conversionPct =
    stats && stats.totalVisits > 0 ? Math.min(100, Math.round((stats.totalLeads / stats.totalVisits) * 100)) : 0;

  const maxHourly = Math.max(1, ...(stats?.hourlyVisits.map((h) => h.count) || [1]));

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-[#0F172A] pb-16">
      {/* Crisp Executive Light Top Header */}
      <header className="sticky top-0 z-40 h-[60px] bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]">
        <div className="max-w-[1480px] mx-auto h-full px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToStudio}
              className="flex items-center shrink-0"
              title="Về trang Showroom 3D"
            >
              <IcaurWordmark header className="!h-[15px] !w-[84px] sm:!h-[18px] sm:!w-[100px] !bg-[#0F172A]" />
            </button>
            <span className="hidden sm:inline-block h-4 w-px bg-[#CBD5E1]" />
            <span className="hidden sm:inline-block text-[13px] font-semibold text-[#334155] truncate">
              Quản trị Sự kiện
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className={`h-[36px] px-3 rounded-lg border text-xs font-semibold transition-colors hidden md:inline-flex items-center gap-1.5 ${
                autoRefresh
                  ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                  : 'border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${autoRefresh ? 'bg-[#16A34A] animate-pulse' : 'bg-[#CBD5E1]'}`}
              />
              <span>Tự động 15s</span>
            </button>

            <button
              type="button"
              onClick={() => void loadData(true)}
              disabled={refreshing}
              title="Làm mới dữ liệu"
              className="h-[36px] px-2.5 sm:px-3 rounded-lg bg-white hover:bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-semibold text-[#334155] inline-flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#2563EB] ${refreshing ? 'animate-spin' : ''}`} strokeWidth={2} />
              <span className="hidden sm:inline">Làm mới</span>
            </button>

            <button
              type="button"
              onClick={() => exportLeadsToCsv(filteredLeads)}
              disabled={filteredLeads.length === 0}
              className="h-[36px] px-3 sm:px-3.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-45 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" strokeWidth={2} />
              <span className="hidden sm:inline">Xuất Excel / CSV</span>
              <span className="sm:hidden">CSV</span>
            </button>

            <button
              type="button"
              onClick={onBackToStudio}
              className="h-[36px] px-3 rounded-lg bg-white hover:bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-semibold text-[#475569] hover:text-[#0F172A] hidden lg:inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Showroom 3D</span>
            </button>

            <button
              type="button"
              onClick={() => void handleLogout()}
              title={`Đăng xuất (${adminUser})`}
              className="h-[36px] px-2.5 sm:px-3 rounded-lg bg-[#FFF1F2] hover:bg-[#FFE4E6] border border-[#FECDD3] text-xs font-semibold text-[#BE123C] inline-flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={2} />
              <span className="hidden md:inline">Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1480px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Page Heading */}
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">Tổng quan sự kiện</h1>
            <p className="text-[13px] text-[#64748B] mt-0.5">
              Theo dõi lượt truy cập, tỷ lệ chọn xe và danh sách khách hàng đăng ký theo thời gian thực
            </p>
          </div>
          <span className="text-xs text-[#64748B]">
            Tài khoản: <strong className="text-[#0F172A]">{adminUser}</strong>
          </span>
        </div>

        {loadError && (
          <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" strokeWidth={2} />
              <p className="text-[#991B1B] font-medium">{loadError}</p>
            </div>
            <button
              type="button"
              onClick={() => void loadData(false)}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#FECACA] text-[#B91C1C] hover:bg-[#FEE2E2] font-semibold shrink-0"
            >
              Thử lại
            </button>
          </div>
        )}

        {/* KPI Cards Row */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#64748B]">Tổng lượt truy cập</span>
              <span className="w-9 h-9 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center">
                <TrendingUp className="w-4 h-4" strokeWidth={2} />
              </span>
            </div>
            <div className="text-3xl font-bold text-[#0F172A] tabular-nums">
              {loading ? '...' : (stats?.totalVisits || 0).toLocaleString('vi-VN')}
            </div>
            <p className="text-xs text-[#059669] font-medium tabular-nums">
              Hôm nay: <strong>{(stats?.todayVisits || 0).toLocaleString('vi-VN')}</strong> lượt
            </p>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#64748B]">Khách truy cập duy nhất</span>
              <span className="w-9 h-9 rounded-xl bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center">
                <Users className="w-4 h-4" strokeWidth={2} />
              </span>
            </div>
            <div className="text-3xl font-bold text-[#0F172A] tabular-nums">
              {loading ? '...' : (stats?.uniqueVisitors || 0).toLocaleString('vi-VN')}
            </div>
            <p className="text-xs text-[#64748B] inline-flex items-center gap-3 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Smartphone className="w-3.5 h-3.5 text-[#0284C7]" strokeWidth={2} />
                {mobileCount} Mobile
              </span>
              <span className="inline-flex items-center gap-1">
                <Monitor className="w-3.5 h-3.5 text-[#64748B]" strokeWidth={2} />
                {desktopCount} Desktop
              </span>
            </p>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#64748B]">Khách hàng đã đăng ký</span>
              <span className="w-9 h-9 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center">
                <UserCheck className="w-4 h-4" strokeWidth={2} />
              </span>
            </div>
            <div className="text-3xl font-bold text-[#0F172A] tabular-nums">
              {loading ? '...' : (stats?.totalLeads || 0).toLocaleString('vi-VN')}
            </div>
            <p className="text-xs text-[#64748B] tabular-nums">
              Hôm nay: <strong className="text-[#0F172A]">{stats?.todayLeads || 0}</strong> · Tỷ lệ đăng ký:{' '}
              <strong className="text-[#4F46E5]">{conversionPct}%</strong>
            </p>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#64748B]">Ảnh bản Custom đã xuất</span>
              <span className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                <ImageIcon className="w-4 h-4" strokeWidth={2} />
              </span>
            </div>
            <div className="text-3xl font-bold text-[#0F172A] tabular-nums">
              {loading ? '...' : (stats?.totalExports || 0).toLocaleString('vi-VN')}
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11.5px] tabular-nums font-semibold">
                <span className="text-[#2563EB]">V23: {v23Pct}%</span>
                <span className="text-[#0D9488]">V27: {v27Pct}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-[#E2E8F0] overflow-hidden flex">
                <div className="bg-[#2563EB]" style={{ width: `${v23Pct}%` }} />
                <div className="bg-[#0D9488]" style={{ width: `${v27Pct}%` }} />
              </div>
            </div>
          </div>
        </section>

        {/* Charts Row: 24h Traffic + Business Breakdown */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#2563EB]" strokeWidth={2} />
                <h2 className="text-[14.5px] font-bold text-[#0F172A]">Phân bổ lượt truy cập 24 giờ hôm nay</h2>
              </div>
              <span className="text-xs text-[#64748B] tabular-nums">
                Đỉnh giờ cao điểm: <strong className="text-[#2563EB]">{maxHourly}</strong> lượt
              </span>
            </div>

            <div className="h-[150px] flex items-end gap-1 sm:gap-1.5 pt-4 border-b border-[#E2E8F0] pb-1">
              {(stats?.hourlyVisits || []).map((item) => {
                const heightPct = item.count > 0 ? Math.max(10, Math.round((item.count / maxHourly) * 100)) : 3;
                return (
                  <div
                    key={item.hour}
                    title={`${item.hour}: ${item.count} lượt truy cập`}
                    className="flex-1 flex flex-col items-center justify-end h-full group"
                  >
                    <div
                      className={`w-full rounded-t transition-all ${
                        item.count > 0
                          ? 'bg-[#2563EB] group-hover:bg-[#1D4ED8]'
                          : 'bg-[#E2E8F0]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="text-[10px] text-[#64748B] mt-1.5 tabular-nums hidden sm:block">
                      {item.hour.replace('h', '')}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-4">
            <div className="flex items-center gap-2">
              <PieChart className="w-4 h-4 text-[#2563EB]" strokeWidth={2} />
              <h2 className="text-[14.5px] font-bold text-[#0F172A]">Tỷ lệ dòng xe &amp; thiết bị</h2>
            </div>

            <div className="space-y-4">
              {/* Vehicle preference */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-[#334155]">iCAUR V23</span>
                  <span className="text-[#2563EB] tabular-nums">
                    {stats?.modelBreakdown.V23 || 0} khách ({v23Pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                  <div className="h-full bg-[#2563EB] rounded-full transition-all" style={{ width: `${v23Pct}%` }} />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-[#334155]">iCAUR V27</span>
                  <span className="text-[#0D9488] tabular-nums">
                    {stats?.modelBreakdown.V27 || 0} khách ({v27Pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                  <div className="h-full bg-[#0D9488] rounded-full transition-all" style={{ width: `${v27Pct}%` }} />
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="flex items-center gap-1.5 text-[11.5px] text-[#64748B] font-medium">
                    <Smartphone className="w-3.5 h-3.5 text-[#0284C7]" strokeWidth={2} />
                    <span>Điện thoại</span>
                  </div>
                  <div className="text-lg font-bold text-[#0F172A] tabular-nums mt-1">
                    {mobilePct}%
                    <span className="text-xs font-medium text-[#64748B] ml-1">({mobileCount})</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="flex items-center gap-1.5 text-[11.5px] text-[#64748B] font-medium">
                    <Monitor className="w-3.5 h-3.5 text-[#4F46E5]" strokeWidth={2} />
                    <span>Máy tính / Tab</span>
                  </div>
                  <div className="text-lg font-bold text-[#0F172A] tabular-nums mt-1">
                    {desktopPct}%
                    <span className="text-xs font-medium text-[#64748B] ml-1">({desktopCount})</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Customer Leads Table */}
        <section className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="p-4 sm:p-5 border-b border-[#E2E8F0] flex flex-col md:flex-row md:items-center justify-between gap-3.5">
            <div>
              <h2 className="text-[15.5px] font-bold text-[#0F172A]">Danh sách khách hàng đăng ký</h2>
              <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
                Hiển thị <strong className="text-[#0F172A]">{filteredLeads.length}</strong> khách hàng
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px] sm:flex-none sm:w-64">
                <Search
                  className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={2}
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm họ tên, SĐT, email..."
                  className="w-full h-[38px] pl-9 pr-3 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] focus:bg-white focus:border-[#2563EB] focus:outline-none text-[16px] sm:text-xs text-[#0F172A] placeholder:text-[#94A3B8]"
                />
              </div>

              <div className="flex rounded-xl bg-[#F1F5F9] p-0.5 text-xs">
                {(['ALL', 'V23', 'V27'] as const).map((mf) => (
                  <button
                    key={mf}
                    type="button"
                    onClick={() => setModelFilter(mf)}
                    className={`h-[34px] px-3 rounded-lg font-semibold transition-all ${
                      modelFilter === mf
                        ? 'bg-white text-[#2563EB] shadow-2xs'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    {mf === 'ALL' ? 'Tất cả xe' : mf}
                  </button>
                ))}
              </div>

              <div className="flex rounded-xl bg-[#F1F5F9] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setDateFilter('ALL')}
                  className={`h-[34px] px-3 rounded-lg font-semibold transition-all ${
                    dateFilter === 'ALL'
                      ? 'bg-white text-[#2563EB] shadow-2xs'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Tất cả
                </button>
                <button
                  type="button"
                  onClick={() => setDateFilter('TODAY')}
                  className={`h-[34px] px-3 rounded-lg font-semibold transition-all ${
                    dateFilter === 'TODAY'
                      ? 'bg-white text-[#2563EB] shadow-2xs'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Hôm nay
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[960px] text-[13px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] uppercase tracking-[0.08em] text-[#64748B] font-semibold">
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
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 px-4 text-center text-[#64748B]">
                      {loading
                        ? 'Đang tải danh sách khách hàng...'
                        : 'Chưa có khách hàng nào khớp bộ lọc. Dữ liệu sẽ tự động cập nhật ngay khi khách hoàn tất xuất ảnh.'}
                    </td>
                  </tr>
                ) : (
                  paginatedLeads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3.5 px-4 whitespace-nowrap text-[#64748B] tabular-nums text-xs">
                        {new Date(lead.createdAt).toLocaleString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                          day: '2-digit',
                          month: '2-digit',
                        })}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#0F172A]">{lead.fullName}</td>
                      <td className="py-3.5 px-4 font-semibold text-[#2563EB] tabular-nums whitespace-nowrap">
                        {lead.phone}
                      </td>
                      <td className="py-3.5 px-4 text-[#334155]">{lead.email}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                              lead.selectedModel === 'V23'
                                ? 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]'
                                : 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]'
                            }`}
                          >
                            {lead.selectedModel}
                          </span>
                          <div className="flex items-center gap-1" title="Capo · Cửa · Thân">
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-[#CBD5E1] shadow-2xs"
                              style={{ backgroundColor: lead.paintConfig?.hood?.hex || '#E06A1B' }}
                              title={`Capo: ${lead.paintConfig?.hood?.name || ''}`}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-[#CBD5E1] shadow-2xs"
                              style={{ backgroundColor: lead.paintConfig?.doors?.hex || '#E06A1B' }}
                              title={`Cửa: ${lead.paintConfig?.doors?.name || ''}`}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-[#CBD5E1] shadow-2xs"
                              style={{ backgroundColor: lead.paintConfig?.body?.hex || '#E06A1B' }}
                              title={`Thân: ${lead.paintConfig?.body?.name || ''}`}
                            />
                          </div>
                          <span className="text-[11px] uppercase text-[#64748B] font-medium">{lead.finish}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#475569] max-w-[180px] truncate text-xs">
                        {lead.signatureText || 'Không có'}
                      </td>
                      <td className="py-3.5 px-4">
                        {lead.latestImageUrl ? (
                          <button
                            type="button"
                            onClick={() => setLightboxLead(lead)}
                            className="w-20 h-12 rounded-lg bg-[#E2E8F0] border border-[#CBD5E1] overflow-hidden flex items-center justify-center hover:border-[#2563EB] transition-colors"
                            title="Nhấn để xem ảnh lớn"
                          >
                            <img
                              src={lead.latestImageUrl}
                              alt={`Custom ${lead.selectedModel}`}
                              className="w-full h-full object-contain"
                            />
                          </button>
                        ) : (
                          <span className="text-[#94A3B8]">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {lead.latestImageUrl && lead.latestImageUrl.startsWith('http') && (
                            <a
                              href={lead.latestImageUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Mở ảnh gốc"
                              className="w-8 h-8 rounded-lg bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#E2E8F0] hover:border-[#BFDBFE] text-[#475569] hover:text-[#2563EB] flex items-center justify-center transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.9} />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDeleteLead(lead)}
                            title="Xóa bản ghi"
                            className="w-8 h-8 rounded-lg bg-[#FFF1F2] hover:bg-[#FFE4E6] border border-[#FECDD3] text-[#E11D48] flex items-center justify-center transition-colors"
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

          {/* Pagination Footer (Max 10 leads per page) */}
          {filteredLeads.length > 0 && (
            <div className="px-4 sm:px-5 py-3.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-[#64748B] tabular-nums">
                Hiển thị{' '}
                <strong className="text-[#0F172A]">
                  {pageStartDisplay}–{pageEndDisplay}
                </strong>{' '}
                trên tổng <strong className="text-[#0F172A]">{filteredLeads.length}</strong> khách hàng (tối đa{' '}
                {LEADS_PER_PAGE} dòng/trang)
              </p>

              <div className="flex items-center gap-1.5" role="navigation" aria-label="Phân trang danh sách khách hàng">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  aria-label="Trang trước"
                  className="h-[34px] px-2.5 rounded-lg bg-white hover:bg-[#F1F5F9] disabled:opacity-40 disabled:pointer-events-none border border-[#CBD5E1] text-xs font-semibold text-[#334155] inline-flex items-center gap-1 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" strokeWidth={2} />
                  <span className="hidden sm:inline">Trước</span>
                </button>

                <div className="flex items-center gap-1">
                  {paginationItems.map((item, idx) =>
                    item === 'ellipsis' ? (
                      <span key={`e-${idx}`} className="px-1.5 text-xs text-[#94A3B8] select-none">
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setCurrentPage(item)}
                        aria-current={item === safePage ? 'page' : undefined}
                        className={`min-w-[34px] h-[34px] px-2 rounded-lg text-xs font-semibold tabular-nums border transition-colors ${
                          item === safePage
                            ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-2xs'
                            : 'bg-white text-[#334155] border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-[#F1F5F9]'
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}
                </div>

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Trang sau"
                  className="h-[34px] px-2.5 rounded-lg bg-white hover:bg-[#F1F5F9] disabled:opacity-40 disabled:pointer-events-none border border-[#CBD5E1] text-xs font-semibold text-[#334155] inline-flex items-center gap-1 transition-colors"
                >
                  <span className="hidden sm:inline">Sau</span>
                  <ChevronRight className="w-4 h-4" strokeWidth={2} />
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Lightbox Modal (Clean Light Frame + Neutral Studio Preview Box) */}
      {lightboxLead && (
        <div
          onClick={() => setLightboxLead(null)}
          className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E2E8F0] rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-4 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between gap-3">
              <div className="min-w-0 text-xs">
                <strong className="text-[#0F172A] text-sm">{lightboxLead.fullName}</strong>
                <span className="text-[#2563EB] font-semibold ml-2 tabular-nums">{lightboxLead.phone}</span>
                <span className="text-[#64748B] ml-2">· {lightboxLead.email}</span>
              </div>
              <button
                type="button"
                onClick={() => setLightboxLead(null)}
                aria-label="Đóng"
                className="w-8 h-8 rounded-lg bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A] flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="rounded-xl bg-[#334155] border border-[#CBD5E1] p-3 flex items-center justify-center min-h-[260px]">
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
                  className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-xs inline-flex items-center gap-1.5 shadow-xs transition-colors"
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
