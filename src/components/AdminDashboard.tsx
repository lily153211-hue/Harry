import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  ClipboardList,
  Download,
  Globe,
  History,
  Kanban,
  LayoutDashboard,
  List,
  LogOut,
  Menu,
  Moon,
  Printer,
  RotateCcw,
  Search,
  Settings,
  Shield,
  Snowflake,
  Sun,
  Trash2,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import {
  CATEGORY_LABELS,
  DEPARTMENTS,
  REPAIR_STATUS_META,
  REPAIR_STATUS_ORDER,
  URGENCY_META,
  type AdminTab,
  type EquipmentCategory,
  type RepairStatus,
  type SafeUser,
  type SeasonTheme,
  type Technician,
  type UserRole,
} from '../types';
import {
  downloadThaiCsv,
  formatThaiDate,
  formatThaiDateTime,
  toDateInputValue,
} from '../utils/format';
import { NotificationBell } from './NotificationBell';

const ADMIN_MENU: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'ภาพรวมระบบ', icon: LayoutDashboard },
  { id: 'repairs', label: 'จัดการรายการแจ้งซ่อม', icon: ClipboardList },
  { id: 'members', label: 'จัดการสมาชิก', icon: Users },
  { id: 'technicians', label: 'จัดการช่างซ่อม', icon: Wrench },
  { id: 'reports', label: 'รายงานและสถิติ', icon: BarChart3 },
  { id: 'website', label: 'จัดการเว็บไซต์', icon: Globe },
  { id: 'logs', label: 'ประวัติการใช้งานระบบ', icon: History },
  { id: 'settings', label: 'ตั้งค่าผู้ดูแลระบบ', icon: Settings },
];

const KANBAN_COLUMNS: {
  status: RepairStatus;
  nextStatus?: RepairStatus;
  nextLabel?: string;
}[] = [
  { status: 'pending', nextStatus: 'accepted', nextLabel: 'รับเรื่อง' },
  { status: 'accepted', nextStatus: 'in_progress', nextLabel: 'เริ่มซ่อม' },
  { status: 'in_progress', nextStatus: 'completed', nextLabel: 'ปิดงานเสร็จ' },
  { status: 'waiting_parts', nextStatus: 'in_progress', nextLabel: 'กลับไปซ่อม' },
  { status: 'completed' },
];

export function AdminDashboard() {
  const {
    currentUser,
    adminTab,
    setAdminTab,
    setPage,
    requestLogout,
    colorMode,
    toggleColorMode,
    activeSeason,
    users,
    technicians,
    repairs,
    logs,
    announcements,
    messages,
    settings,
    setSelectedTicketId,
    adminUpdateTicket,
    adminUpdateMember,
    adminSaveTechnician,
    adminDeleteTechnician,
    adminUpdateSettings,
    adminSaveAnnouncement,
    adminDeleteAnnouncement,
    adminReplyMessage,
    adminResetDemoData,
    updateOwnProfile,
    changeOwnPassword,
    showToast,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Repairs filter & view mode
  const [repairSearch, setRepairSearch] = useState('');
  const [repairStatusFilter, setRepairStatusFilter] = useState<RepairStatus | 'all'>('all');
  const [repairsViewMode, setRepairsViewMode] = useState<'table' | 'kanban'>('table');

  // Members state
  const [memberSearch, setMemberSearch] = useState('');
  const [editingMember, setEditingMember] = useState<SafeUser | null>(null);
  const [memberForm, setMemberForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    department: DEPARTMENTS[0],
    role: 'user' as UserRole,
    status: 'active' as 'active' | 'suspended',
  });

  // Technicians state
  const [editingTechId, setEditingTechId] = useState<string | null>(null);
  const [techForm, setTechForm] = useState<Omit<Technician, 'id' | 'joinedAt'>>({
    fullName: '',
    specialty: 'computer',
    phone: '',
    email: '',
    status: 'available',
  });

  // Reports date filter
  const [reportFrom, setReportFrom] = useState('');
  const [reportTo, setReportTo] = useState('');

  // Website settings & announcements & messages & demo reset
  const [siteForm, setSiteForm] = useState({
    siteName: settings.siteName,
    welcomeMessage: settings.welcomeMessage,
    defaultSeason: settings.defaultSeason as SeasonTheme,
    contactEmail: settings.contactEmail,
    contactPhone: settings.contactPhone,
    officeAddress: settings.officeAddress,
    workingHours: settings.workingHours,
  });
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [annForm, setAnnForm] = useState({
    title: '',
    content: '',
    category: 'ประกาศสำคัญ',
    pinned: false,
  });
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [confirmReset, setConfirmReset] = useState(false);

  // Logs search
  const [logSearch, setLogSearch] = useState('');

  // Admin settings
  const [profileForm, setProfileForm] = useState({
    fullName: currentUser?.fullName ?? '',
    email: currentUser?.email ?? '',
    phone: currentUser?.phone ?? '',
    department: currentUser?.department ?? DEPARTMENTS[0],
  });
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [pwError, setPwError] = useState('');

  const overviewStats = useMemo(() => {
    return {
      members: users.length,
      total: repairs.length,
      pending: repairs.filter((r) => r.status === 'pending').length,
      inProgress: repairs.filter(
        (r) => r.status === 'accepted' || r.status === 'in_progress' || r.status === 'waiting_parts'
      ).length,
      completed: repairs.filter((r) => r.status === 'completed').length,
      cancelled: repairs.filter((r) => r.status === 'cancelled').length,
    };
  }, [users.length, repairs]);

  const urgentPending = useMemo(
    () =>
      repairs.filter(
        (r) =>
          (r.status === 'pending' || r.status === 'accepted') &&
          (r.urgency === 'critical' || r.urgency === 'high')
      ),
    [repairs]
  );

  const filteredRepairs = useMemo(() => {
    const q = repairSearch.trim().toLowerCase();
    return repairs.filter((r) => {
      if (repairStatusFilter !== 'all' && r.status !== repairStatusFilter) return false;
      if (!q) return true;
      return (
        r.ticketCode.toLowerCase().includes(q) ||
        r.equipmentName.toLowerCase().includes(q) ||
        r.reporterName.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q)
      );
    });
  }, [repairs, repairSearch, repairStatusFilter]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q)
    );
  }, [users, memberSearch]);

  const reportRepairs = useMemo(() => {
    return repairs.filter((r) => {
      const d = toDateInputValue(r.createdAt);
      if (reportFrom && d < reportFrom) return false;
      if (reportTo && d > reportTo) return false;
      return true;
    });
  }, [repairs, reportFrom, reportTo]);

  const statusChartData = useMemo(
    () =>
      REPAIR_STATUS_ORDER.map((status) => ({
        status,
        name: REPAIR_STATUS_META[status].label,
        count: reportRepairs.filter((r) => r.status === status).length,
        color: REPAIR_STATUS_META[status].chartColor,
      })),
    [reportRepairs]
  );

  const categoryChartData = useMemo(
    () =>
      (Object.keys(CATEGORY_LABELS) as EquipmentCategory[]).map((cat) => ({
        category: cat,
        name: CATEGORY_LABELS[cat],
        count: reportRepairs.filter((r) => r.category === cat).length,
      })),
    [reportRepairs]
  );

  const techChartData = useMemo(
    () =>
      technicians.map((t) => ({
        name: t.fullName.split(' ')[0],
        fullName: t.fullName,
        assigned: reportRepairs.filter((r) => r.technicianId === t.id).length,
        completed: reportRepairs.filter((r) => r.technicianId === t.id && r.status === 'completed').length,
      })),
    [technicians, reportRepairs]
  );

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        l.actorName.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.target.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q)
    );
  }, [logs, logSearch]);

  if (!currentUser || currentUser.role !== 'admin') return null;

  const openMemberEdit = (user: SafeUser) => {
    setEditingMember(user);
    setMemberForm({
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      department: user.department,
      role: user.role,
      status: user.status,
    });
  };

  const handleSaveMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    const res = adminUpdateMember(editingMember.id, memberForm);
    if (res.ok) setEditingMember(null);
  };

  const handleSaveTech = (e: React.FormEvent) => {
    e.preventDefault();
    const res = adminSaveTechnician(techForm, editingTechId ?? undefined);
    if (res.ok) {
      setEditingTechId(null);
      setTechForm({
        fullName: '',
        specialty: 'computer',
        phone: '',
        email: '',
        status: 'available',
      });
    }
  };

  const handleSaveAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    const res = adminSaveAnnouncement(annForm, editingAnnId ?? undefined);
    if (res.ok) {
      setEditingAnnId(null);
      setAnnForm({ title: '', content: '', category: 'ประกาศสำคัญ', pinned: false });
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    if (pwForm.next !== pwForm.confirm) {
      setPwError('รหัสผ่านใหม่และการยืนยันไม่ตรงกัน');
      return;
    }
    const res = await changeOwnPassword(pwForm.current, pwForm.next);
    if (!res.ok) {
      setPwError(res.error ?? 'เปลี่ยนรหัสผ่านไม่สำเร็จ');
      return;
    }
    setPwForm({ current: '', next: '', confirm: '' });
  };

  const handleExportReportCsv = () => {
    downloadThaiCsv(
      `fixflow-admin-report-${toDateInputValue(new Date().toISOString())}.csv`,
      [
        'รหัสใบงาน',
        'วันที่แจ้ง',
        'ผู้แจ้ง',
        'แผนก',
        'ประเภทอุปกรณ์',
        'ชื่ออุปกรณ์',
        'ความเร่งด่วน',
        'ช่างผู้รับผิดชอบ',
        'สถานะ',
        'ผลการซ่อม',
      ],
      reportRepairs.map((r) => [
        r.ticketCode,
        formatThaiDateTime(r.createdAt),
        r.reporterName,
        r.department,
        CATEGORY_LABELS[r.category],
        r.equipmentName,
        URGENCY_META[r.urgency].label,
        r.technicianName ?? '-',
        REPAIR_STATUS_META[r.status].label,
        r.repairResult ?? '-',
      ])
    );
    showToast('success', 'ส่งออกรายงาน CSV เรียบร้อยแล้ว');
  };

  const activeLabel = ADMIN_MENU.find((m) => m.id === adminTab)?.label ?? 'ภาพรวมระบบ';

  return (
    <div className="min-h-screen flex bg-[#F1F5F9] dark:bg-[#090E1A] text-slate-900 dark:text-slate-100">
      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden no-print"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Distinct Dark Executive Sidebar for Admin */}
      <aside
        className={`no-print fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 bg-slate-950 text-slate-100 flex flex-col border-r border-slate-800 transition-transform duration-200 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-[3px] w-full season-gradient-bar" aria-hidden="true" />
        <div className="h-16 px-5 border-b border-slate-800/80 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setPage('home')}
            className="flex items-center gap-2 font-display font-bold text-lg text-white cursor-pointer"
          >
            <Shield className="w-5 h-5 text-amber-400" />
            <span>{settings.siteName}</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 text-slate-400 cursor-pointer"
            aria-label="ปิดเมนู"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-slate-800/80 text-xs">
          <div className="font-semibold text-white truncate">{currentUser.fullName}</div>
          <div className="text-amber-300 mt-0.5">ผู้ดูแลระบบ (Administrator)</div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {ADMIN_MENU.map((item) => {
            const Icon = item.icon;
            const active = adminTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setAdminTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-accent text-white font-medium'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800/80">
          <button
            type="button"
            onClick={requestLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-rose-400 hover:bg-rose-950/50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-30 h-16 px-5 sm:px-8 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
              aria-label="เปิดเมนู"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-sm text-slate-500 dark:text-slate-400 truncate">
              ศูนย์ผู้ดูแลระบบ <span className="mx-1.5">/</span>{' '}
              <span className="font-semibold text-slate-900 dark:text-white">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
              {activeSeason === 'christmas' ? (
                <>
                  <Snowflake className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                  <span>Christmas</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>Summer Festival</span>
                </>
              )}
            </span>
            <button
              type="button"
              onClick={toggleColorMode}
              aria-label="สลับโหมดสว่าง/มืด"
              className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center cursor-pointer"
            >
              {colorMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <NotificationBell />
            <button
              type="button"
              onClick={requestLogout}
              className="inline-flex items-center gap-1.5 px-3 h-10 rounded-lg border border-rose-200 dark:border-rose-800/80 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              aria-label="ออกจากระบบ"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">ออกจากระบบ</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* 1. OVERVIEW */}
          {adminTab === 'overview' && (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold">ภาพรวมระบบแจ้งซ่อม</h1>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    ข้อมูลสรุปสมาชิก งานซ่อมทั้งหมด และความคืบหน้าของทีมช่าง
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRepairsViewMode('kanban');
                      setAdminTab('repairs');
                    }}
                    className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    เปิดกระดาน Kanban
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminTab('repairs')}
                    className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium cursor-pointer"
                  >
                    จัดการรายการแจ้งซ่อม
                  </button>
                </div>
              </div>

              {/* SLA Priority Alert */}
              {urgentPending.length > 0 && (
                <div className="rounded-xl border border-amber-300 dark:border-amber-800/80 bg-amber-50 dark:bg-amber-950/30 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-3 text-sm text-amber-900 dark:text-amber-200">
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold">
                        มีงานความเร่งด่วนสูง / วิกฤต รอดำเนินการ {urgentPending.length} รายการ
                      </div>
                      <div className="text-xs text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                        ควรรับเรื่องและมอบหมายช่างโดยเร็วเพื่อให้ทันกรอบเวลา SLA
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedTicketId(urgentPending[0].id)}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    เปิดรายการเร่งด่วน
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {[
                  { label: 'สมาชิกทั้งหมด', val: overviewStats.members, tone: 'text-slate-900 dark:text-white' },
                  { label: 'รายการทั้งหมด', val: overviewStats.total, tone: 'text-slate-900 dark:text-white' },
                  { label: 'รอรับเรื่อง', val: overviewStats.pending, tone: 'text-amber-600 dark:text-amber-400' },
                  { label: 'กำลังซ่อม', val: overviewStats.inProgress, tone: 'text-sky-600 dark:text-sky-400' },
                  { label: 'ซ่อมเสร็จ', val: overviewStats.completed, tone: 'text-emerald-600 dark:text-emerald-400' },
                  { label: 'ยกเลิก', val: overviewStats.cancelled, tone: 'text-rose-600 dark:text-rose-400' },
                ].map((k) => (
                  <div
                    key={k.label}
                    className="card-interactive rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
                  >
                    <div className="text-xs text-slate-500 dark:text-slate-400">{k.label}</div>
                    <div className={`mt-1.5 text-2xl font-display font-bold tabular-nums ${k.tone}`}>
                      {k.val}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                  <h2 className="font-display text-base font-semibold mb-4">สัดส่วนสถานะงานซ่อม</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={statusChartData.filter((d) => d.count > 0)}
                          dataKey="count"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={56}
                          outerRadius={88}
                          paddingAngle={3}
                        >
                          {statusChartData
                            .filter((d) => d.count > 0)
                            .map((entry) => (
                              <Cell key={entry.status} fill={entry.color} />
                            ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                    {statusChartData.map((d) => (
                      <span key={d.status} className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                        <span>
                          {d.name} ({d.count})
                        </span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display text-base font-semibold">รายการรอรับเรื่องล่าสุด</h2>
                    <button
                      type="button"
                      onClick={() => setAdminTab('repairs')}
                      className="text-xs font-medium text-accent hover:underline cursor-pointer"
                    >
                      ดูทั้งหมด
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 flex-1">
                    {repairs
                      .filter((r) => r.status === 'pending' || r.status === 'accepted')
                      .slice(0, 5)
                      .map((r) => (
                        <div key={r.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-xs text-slate-500 dark:text-slate-400 space-x-2">
                              <span className="font-mono-tabular">{r.ticketCode}</span>
                              <span>·</span>
                              <span className={URGENCY_META[r.urgency].colorClass}>
                                {URGENCY_META[r.urgency].label}
                              </span>
                            </div>
                            <div className="text-sm font-medium truncate">{r.equipmentName}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {r.reporterName} · {r.department}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedTicketId(r.id)}
                            className="shrink-0 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            ดำเนินการ
                          </button>
                        </div>
                      ))}
                    {repairs.filter((r) => r.status === 'pending' || r.status === 'accepted').length ===
                      0 && (
                      <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                        ไม่มีรายการค้างรอรับเรื่อง
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* 2. MANAGE REPAIRS (Table + Kanban Board toggle) */}
          {adminTab === 'repairs' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-display text-2xl font-bold">จัดการรายการแจ้งซ่อม</h1>
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={repairSearch}
                      onChange={(e) => setRepairSearch(e.target.value)}
                      placeholder="ค้นหารหัส ผู้แจ้ง หรืออุปกรณ์..."
                      className="h-10 pl-9 pr-3 w-56 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    />
                  </div>
                  {repairsViewMode === 'table' && (
                    <select
                      value={repairStatusFilter}
                      onChange={(e) => setRepairStatusFilter(e.target.value as RepairStatus | 'all')}
                      className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    >
                      <option value="all">ทุกสถานะ</option>
                      {REPAIR_STATUS_ORDER.map((st) => (
                        <option key={st} value={st}>
                          {REPAIR_STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                  )}
                  <div className="inline-flex p-1 rounded-lg bg-slate-200/80 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setRepairsViewMode('table')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                        repairsViewMode === 'table'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                      <span>ตาราง</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRepairsViewMode('kanban')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                        repairsViewMode === 'kanban'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Kanban className="w-3.5 h-3.5" />
                      <span>Kanban</span>
                    </button>
                  </div>
                </div>
              </div>

              {repairsViewMode === 'table' ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                      <tr>
                        <th className="px-4 py-3.5 font-medium">รหัส</th>
                        <th className="px-4 py-3.5 font-medium">อุปกรณ์ / ผู้แจ้ง</th>
                        <th className="px-4 py-3.5 font-medium">ความเร่งด่วน</th>
                        <th className="px-4 py-3.5 font-medium">ช่างผู้รับผิดชอบ</th>
                        <th className="px-4 py-3.5 font-medium">สถานะ</th>
                        <th className="px-4 py-3.5 font-medium text-right">จัดการ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredRepairs.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="px-4 py-3.5 font-mono-tabular text-xs font-medium whitespace-nowrap">
                            {r.ticketCode}
                            <div className="text-[11px] font-sans text-slate-400 mt-0.5 tabular-nums">
                              {formatThaiDate(r.createdAt)}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-medium">{r.equipmentName}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {r.reporterName} · {r.department}
                            </div>
                          </td>
                          <td
                            className={`px-4 py-3.5 text-xs font-medium whitespace-nowrap ${
                              URGENCY_META[r.urgency].colorClass
                            }`}
                          >
                            {URGENCY_META[r.urgency].label}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {r.technicianName ?? 'ยังไม่มอบหมาย'}
                          </td>
                          <td
                            className={`px-4 py-3.5 text-xs font-semibold whitespace-nowrap ${
                              REPAIR_STATUS_META[r.status].colorClass
                            }`}
                          >
                            {REPAIR_STATUS_META[r.status].label}
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-2">
                            {r.status === 'pending' && (
                              <button
                                type="button"
                                onClick={() =>
                                  adminUpdateTicket(r.id, {
                                    status: 'accepted',
                                    note: 'ผู้ดูแลระบบรับเรื่องแจ้งซ่อมแล้ว',
                                  })
                                }
                                className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                              >
                                รับเรื่อง
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedTicketId(r.id)}
                              className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                            >
                              เปิดจัดการ
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4 overflow-x-auto pb-2">
                  {KANBAN_COLUMNS.map((col) => {
                    const q = repairSearch.trim().toLowerCase();
                    const colTickets = repairs.filter((r) => {
                      if (r.status !== col.status) return false;
                      if (!q) return true;
                      return (
                        r.ticketCode.toLowerCase().includes(q) ||
                        r.equipmentName.toLowerCase().includes(q) ||
                        r.reporterName.toLowerCase().includes(q)
                      );
                    });
                    return (
                      <div
                        key={col.status}
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 p-3 flex flex-col gap-3 min-h-[380px]"
                      >
                        <div className="flex items-center justify-between px-1 pb-2 border-b border-slate-200 dark:border-slate-800">
                          <span className={`text-xs font-semibold ${REPAIR_STATUS_META[col.status].colorClass}`}>
                            {REPAIR_STATUS_META[col.status].label}
                          </span>
                          <span className="text-xs font-mono-tabular text-slate-500">
                            {colTickets.length}
                          </span>
                        </div>

                        <div className="space-y-2.5 flex-1">
                          {colTickets.length === 0 ? (
                            <div className="py-10 text-center text-[11px] text-slate-400">
                              ไม่มีรายการ
                            </div>
                          ) : (
                            colTickets.map((t) => (
                              <div
                                key={t.id}
                                className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-3.5 space-y-2 shadow-2xs"
                              >
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="font-mono-tabular text-slate-500">{t.ticketCode}</span>
                                  <span className={`font-medium ${URGENCY_META[t.urgency].colorClass}`}>
                                    {URGENCY_META[t.urgency].label.split(' ')[0]}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setSelectedTicketId(t.id)}
                                  className="text-left text-sm font-medium text-slate-900 dark:text-slate-100 hover:text-accent cursor-pointer line-clamp-2"
                                >
                                  {t.equipmentName}
                                </button>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                  {t.reporterName} · {t.technicianName ?? 'ยังไม่มอบหมาย'}
                                </div>
                                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedTicketId(t.id)}
                                    className="text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                                  >
                                    รายละเอียด
                                  </button>
                                  {col.nextStatus && col.nextLabel && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        adminUpdateTicket(t.id, {
                                          status: col.nextStatus!,
                                          note: `เปลี่ยนสถานะเป็น ${REPAIR_STATUS_META[col.nextStatus!].label} ผ่านกระดาน Kanban`,
                                        })
                                      }
                                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline cursor-pointer"
                                    >
                                      <span>{col.nextLabel}</span>
                                      <ArrowRight className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 3. MANAGE MEMBERS */}
          {adminTab === 'members' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-display text-2xl font-bold">จัดการสมาชิก</h1>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="ค้นหาชื่อ username หรือแผนก..."
                    className="h-10 pl-9 pr-3 w-64 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-3.5 font-medium">ชื่อ-นามสกุล / Username</th>
                      <th className="px-5 py-3.5 font-medium">อีเมล / โทรศัพท์</th>
                      <th className="px-5 py-3.5 font-medium">แผนก</th>
                      <th className="px-5 py-3.5 font-medium">สิทธิ์</th>
                      <th className="px-5 py-3.5 font-medium">สถานะบัญชี</th>
                      <th className="px-5 py-3.5 font-medium text-right">แก้ไข</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredMembers.map((u) => (
                      <tr key={u.id}>
                        <td className="px-5 py-3.5">
                          <div className="font-medium">{u.fullName}</div>
                          <div className="text-xs font-mono-tabular text-slate-500">{u.username}</div>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                          <div>{u.email}</div>
                          <div className="font-mono-tabular mt-0.5">{u.phone}</div>
                        </td>
                        <td className="px-5 py-3.5 text-xs">{u.department}</td>
                        <td className="px-5 py-3.5 text-xs font-semibold">
                          <span
                            className={
                              u.role === 'admin'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-slate-700 dark:text-slate-300'
                            }
                          >
                            {u.role === 'admin' ? 'ผู้ดูแลระบบ' : 'ผู้ใช้งานทั่วไป'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-xs font-medium">
                          <span
                            className={
                              u.status === 'active'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }
                          >
                            {u.status === 'active' ? 'ใช้งานปกติ' : 'ระงับบัญชี'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => openMemberEdit(u)}
                            className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                          >
                            จัดการ
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {editingMember && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
                  onClick={() => setEditingMember(null)}
                >
                  <form
                    onSubmit={handleSaveMember}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl"
                  >
                    <h2 className="font-display text-lg font-bold">
                      แก้ไขข้อมูลสมาชิก: {editingMember.username}
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1">ชื่อ-นามสกุล</label>
                        <input
                          type="text"
                          value={memberForm.fullName}
                          onChange={(e) => setMemberForm({ ...memberForm, fullName: e.target.value })}
                          className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">โทรศัพท์</label>
                        <input
                          type="tel"
                          value={memberForm.phone}
                          onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })}
                          className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">อีเมล</label>
                      <input
                        type="email"
                        value={memberForm.email}
                        onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">แผนก</label>
                      <select
                        value={memberForm.department}
                        onChange={(e) => setMemberForm({ ...memberForm, department: e.target.value })}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                      >
                        {DEPARTMENTS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1">สิทธิ์ผู้ใช้งาน</label>
                        <select
                          value={memberForm.role}
                          onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value as UserRole })}
                          className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                        >
                          <option value="user">ผู้ใช้งานทั่วไป (User)</option>
                          <option value="admin">ผู้ดูแลระบบ (Admin)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">สถานะบัญชี</label>
                        <select
                          value={memberForm.status}
                          onChange={(e) =>
                            setMemberForm({ ...memberForm, status: e.target.value as 'active' | 'suspended' })
                          }
                          className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                        >
                          <option value="active">ใช้งานปกติ</option>
                          <option value="suspended">ระงับบัญชี</option>
                        </select>
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setEditingMember(null)}
                        className="px-4 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        ยกเลิก
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
                      >
                        บันทึกการแก้ไข
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* 4. MANAGE TECHNICIANS */}
          {adminTab === 'technicians' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handleSaveTech}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 h-fit"
              >
                <h2 className="font-display text-lg font-bold">
                  {editingTechId ? 'แก้ไขข้อมูลช่างซ่อม' : 'เพิ่มช่างซ่อมใหม่'}
                </h2>
                <div>
                  <label className="block text-xs font-medium mb-1">ชื่อ-นามสกุล *</label>
                  <input
                    type="text"
                    value={techForm.fullName}
                    onChange={(e) => setTechForm({ ...techForm, fullName: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">ความเชี่ยวชาญ</label>
                  <select
                    value={techForm.specialty}
                    onChange={(e) =>
                      setTechForm({ ...techForm, specialty: e.target.value as EquipmentCategory })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  >
                    {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">เบอร์โทรศัพท์ *</label>
                  <input
                    type="tel"
                    value={techForm.phone}
                    onChange={(e) => setTechForm({ ...techForm, phone: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">อีเมล *</label>
                  <input
                    type="email"
                    value={techForm.email}
                    onChange={(e) => setTechForm({ ...techForm, email: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">สถานะการทำงาน</label>
                  <select
                    value={techForm.status}
                    onChange={(e) =>
                      setTechForm({ ...techForm, status: e.target.value as Technician['status'] })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  >
                    <option value="available">พร้อมรับงาน</option>
                    <option value="busy">กำลังปฏิบัติงาน</option>
                    <option value="off_duty">นอกเวลาทำงาน</option>
                  </select>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    className="flex-1 h-10 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
                  >
                    {editingTechId ? 'บันทึกการแก้ไข' : 'เพิ่มช่างซ่อม'}
                  </button>
                  {editingTechId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTechId(null);
                        setTechForm({
                          fullName: '',
                          specialty: 'computer',
                          phone: '',
                          email: '',
                          status: 'available',
                        });
                      }}
                      className="px-3 h-10 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                  )}
                </div>
              </form>

              <div className="lg:col-span-2 space-y-4">
                <h1 className="font-display text-2xl font-bold">รายชื่อช่างซ่อมและภาระงาน</h1>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {technicians.map((t) => {
                    const activeJobs = repairs.filter(
                      (r) =>
                        r.technicianId === t.id &&
                        r.status !== 'completed' &&
                        r.status !== 'cancelled'
                    ).length;
                    const doneJobs = repairs.filter(
                      (r) => r.technicianId === t.id && r.status === 'completed'
                    ).length;
                    return (
                      <div
                        key={t.id}
                        className="card-interactive rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-semibold">{t.fullName}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {CATEGORY_LABELS[t.specialty]}
                            </div>
                          </div>
                          <span
                            className={`text-xs font-medium ${
                              t.status === 'available'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : t.status === 'busy'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-slate-400'
                            }`}
                          >
                            {t.status === 'available'
                              ? 'พร้อมรับงาน'
                              : t.status === 'busy'
                              ? 'กำลังปฏิบัติงาน'
                              : 'พักงาน'}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 space-y-0.5">
                          <div className="font-mono-tabular">{t.phone}</div>
                          <div>{t.email}</div>
                        </div>
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                          <span className="tabular-nums text-slate-600 dark:text-slate-400">
                            รับผิดชอบอยู่ {activeJobs} · เสร็จแล้ว {doneJobs}
                          </span>
                          <div className="space-x-3">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTechId(t.id);
                                setTechForm({
                                  fullName: t.fullName,
                                  specialty: t.specialty,
                                  phone: t.phone,
                                  email: t.email,
                                  status: t.status,
                                });
                              }}
                              className="text-accent font-medium hover:underline cursor-pointer"
                            >
                              แก้ไข
                            </button>
                            <button
                              type="button"
                              onClick={() => adminDeleteTechnician(t.id)}
                              className="text-rose-600 dark:text-rose-400 font-medium hover:underline cursor-pointer"
                            >
                              ลบ
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 5. REPORTS & ANALYTICS with CSV Export */}
          {adminTab === 'reports' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold">รายงานและสถิติงานซ่อม</h1>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    สรุปจำนวนงานซ่อมตามประเภท สถานะ และผลงานทีมช่าง พร้อมส่งออก CSV หรือพิมพ์รายงาน
                  </p>
                </div>
                <div className="no-print flex flex-wrap items-end gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">ตั้งแต่วันที่</label>
                    <input
                      type="date"
                      value={reportFrom}
                      onChange={(e) => setReportFrom(e.target.value)}
                      className="h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">ถึงวันที่</label>
                    <input
                      type="date"
                      value={reportTo}
                      onChange={(e) => setReportTo(e.target.value)}
                      className="h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleExportReportCsv}
                    className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Download className="w-3.5 h-3.5 text-accent" />
                    <span>ส่งออก CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="h-9 inline-flex items-center gap-1.5 px-4 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>พิมพ์รายงาน</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                  <h2 className="font-display text-base font-semibold mb-4">
                    จำนวนงานซ่อมแยกตามประเภทอุปกรณ์
                  </h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={categoryChartData} layout="vertical" margin={{ left: 16, right: 16 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
                        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={145}
                          tick={{ fontSize: 11, fill: '#64748b' }}
                        />
                        <Tooltip />
                        <Bar dataKey="count" name="จำนวนรายการ" fill="#0284c7" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                  <h2 className="font-display text-base font-semibold mb-4">รายงานผลงานช่างซ่อม</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={techChartData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
                        <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                        <Tooltip />
                        <Bar dataKey="assigned" name="ได้รับมอบหมาย" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="completed" name="ซ่อมเสร็จแล้ว" fill="#16a34a" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 overflow-x-auto">
                <h2 className="font-display text-base font-semibold mb-4">
                  ตารางสรุปรายงาน ({reportRepairs.length} รายการ)
                </h2>
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">รหัส</th>
                      <th className="px-4 py-2.5">วันที่แจ้ง</th>
                      <th className="px-4 py-2.5">อุปกรณ์</th>
                      <th className="px-4 py-2.5">ประเภท</th>
                      <th className="px-4 py-2.5">ช่าง</th>
                      <th className="px-4 py-2.5">สถานะ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {reportRepairs.map((r) => (
                      <tr key={r.id}>
                        <td className="px-4 py-2.5 font-mono-tabular text-xs">{r.ticketCode}</td>
                        <td className="px-4 py-2.5 text-xs tabular-nums">{formatThaiDate(r.createdAt)}</td>
                        <td className="px-4 py-2.5">{r.equipmentName}</td>
                        <td className="px-4 py-2.5 text-xs">{CATEGORY_LABELS[r.category]}</td>
                        <td className="px-4 py-2.5 text-xs">{r.technicianName ?? '-'}</td>
                        <td className={`px-4 py-2.5 text-xs font-medium ${REPAIR_STATUS_META[r.status].colorClass}`}>
                          {REPAIR_STATUS_META[r.status].label}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 6. WEBSITE SETTINGS */}
          {adminTab === 'website' && (
            <div className="space-y-8">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  adminUpdateSettings(siteForm);
                }}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
              >
                <h1 className="font-display text-2xl font-bold">ตั้งค่าเว็บไซต์และธีมเทศกาลหลัก</h1>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5">ชื่อเว็บไซต์</label>
                    <input
                      type="text"
                      value={siteForm.siteName}
                      onChange={(e) => setSiteForm({ ...siteForm, siteName: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">ธีมเทศกาลหลักของเว็บไซต์</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setSiteForm({ ...siteForm, defaultSeason: 'christmas' })}
                        className={`h-10 rounded-lg border text-sm font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                          siteForm.defaultSeason === 'christmas'
                            ? 'bg-red-700 text-white border-red-700'
                            : 'border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        <Snowflake className="w-4 h-4" />
                        <span>Christmas</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSiteForm({ ...siteForm, defaultSeason: 'summer' })}
                        className={`h-10 rounded-lg border text-sm font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                          siteForm.defaultSeason === 'summer'
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        <Sun className="w-4 h-4" />
                        <span>Summer Festival</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5">ข้อความต้อนรับหน้าแรก</label>
                  <input
                    type="text"
                    value={siteForm.welcomeMessage}
                    onChange={(e) => setSiteForm({ ...siteForm, welcomeMessage: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5">อีเมลติดต่อ</label>
                    <input
                      type="email"
                      value={siteForm.contactEmail}
                      onChange={(e) => setSiteForm({ ...siteForm, contactEmail: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">เบอร์โทรศัพท์ติดต่อ</label>
                    <input
                      type="text"
                      value={siteForm.contactPhone}
                      onChange={(e) => setSiteForm({ ...siteForm, contactPhone: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5">ที่อยู่สำนักงาน</label>
                    <input
                      type="text"
                      value={siteForm.officeAddress}
                      onChange={(e) => setSiteForm({ ...siteForm, officeAddress: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">เวลาทำการ</label>
                    <input
                      type="text"
                      value={siteForm.workingHours}
                      onChange={(e) => setSiteForm({ ...siteForm, workingHours: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
                  >
                    บันทึกการตั้งค่าเว็บไซต์
                  </button>

                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>รีเซ็ตข้อมูลตัวอย่างเริ่มต้น</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-rose-600 dark:text-rose-400">ยืนยันรีเซ็ตข้อมูลจำลองทั้งหมด?</span>
                      <button
                        type="button"
                        onClick={() => {
                          adminResetDemoData();
                          setConfirmReset(false);
                        }}
                        className="px-3 py-1.5 rounded-md bg-rose-600 text-white font-medium cursor-pointer"
                      >
                        ยืนยัน
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="px-2 py-1.5 text-slate-500 cursor-pointer"
                      >
                        ยกเลิก
                      </button>
                    </div>
                  )}
                </div>
              </form>

              {/* Announcements CRUD */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <form
                  onSubmit={handleSaveAnnouncement}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
                >
                  <h2 className="font-display text-lg font-bold">
                    {editingAnnId ? 'แก้ไขข่าวประกาศ' : 'เพิ่มข่าวประกาศหน้าแรก'}
                  </h2>
                  <input
                    type="text"
                    placeholder="หัวข้อประกาศ"
                    value={annForm.title}
                    onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="หมวดหมู่ (เช่น ประกาศสำคัญ)"
                    value={annForm.category}
                    onChange={(e) => setAnnForm({ ...annForm, category: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                  <textarea
                    rows={3}
                    placeholder="เนื้อหาประกาศ..."
                    value={annForm.content}
                    onChange={(e) => setAnnForm({ ...annForm, content: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                  <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={annForm.pinned}
                      onChange={(e) => setAnnForm({ ...annForm, pinned: e.target.checked })}
                    />
                    <span>ปักหมุดไว้ด้านบนสุด</span>
                  </label>
                  <div>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium cursor-pointer"
                    >
                      {editingAnnId ? 'บันทึกประกาศ' : 'เผยแพร่ประกาศ'}
                    </button>
                  </div>
                </form>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
                  <h2 className="font-display text-lg font-bold">ประกาศทั้งหมด</h2>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {announcements.map((a) => (
                      <div key={a.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate">{a.title}</div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {a.category} · {formatThaiDate(a.publishedAt)}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAnnId(a.id);
                              setAnnForm({
                                title: a.title,
                                content: a.content,
                                category: a.category,
                                pinned: Boolean(a.pinned),
                              });
                            }}
                            className="text-xs text-accent hover:underline cursor-pointer"
                          >
                            แก้ไข
                          </button>
                          <button
                            type="button"
                            onClick={() => adminDeleteAnnouncement(a.id)}
                            className="text-rose-500 hover:text-rose-700 cursor-pointer"
                            aria-label="ลบประกาศ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Incoming Contact Messages */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                <h2 className="font-display text-lg font-bold">
                  ข้อความติดต่อจากผู้ใช้งาน ({messages.length})
                </h2>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {messages.map((m) => (
                    <div key={m.id} className="py-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span>
                          <strong className="text-slate-900 dark:text-slate-100">{m.senderName}</strong> ·{' '}
                          {m.topic} · {formatThaiDateTime(m.createdAt)}
                        </span>
                        <span className={m.status === 'replied' ? 'text-emerald-600' : 'text-amber-600'}>
                          {m.status === 'replied' ? 'ตอบกลับแล้ว' : 'รอตอบกลับ'}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-300">{m.message}</p>
                      {m.adminReply ? (
                        <div className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-lg px-3 py-2">
                          คำตอบผู้ดูแล: {m.adminReply}
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={replyDrafts[m.id] ?? ''}
                            onChange={(e) => setReplyDrafts({ ...replyDrafts, [m.id]: e.target.value })}
                            placeholder="พิมพ์ข้อความตอบกลับ..."
                            className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const res = adminReplyMessage(m.id, replyDrafts[m.id] ?? '');
                              if (res.ok) setReplyDrafts({ ...replyDrafts, [m.id]: '' });
                            }}
                            className="px-4 h-9 rounded-lg bg-accent text-white text-xs font-medium cursor-pointer"
                          >
                            ตอบกลับ
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 7. ACTIVITY LOGS */}
          {adminTab === 'logs' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-display text-2xl font-bold">ประวัติการใช้งานระบบ (Activity Logs)</h1>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="ค้นหาผู้กระทำหรือกิจกรรม..."
                    className="h-10 pl-9 pr-3 w-64 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">วัน-เวลา</th>
                      <th className="px-4 py-3 font-medium">ผู้ทำรายการ</th>
                      <th className="px-4 py-3 font-medium">กิจกรรม</th>
                      <th className="px-4 py-3 font-medium">เป้าหมาย</th>
                      <th className="px-4 py-3 font-medium">รายละเอียด</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {filteredLogs.map((l) => (
                      <tr key={l.id}>
                        <td className="px-4 py-3 tabular-nums text-slate-500 whitespace-nowrap">
                          {formatThaiDateTime(l.timestamp)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {l.actorName}
                          </span>{' '}
                          <span className="text-slate-400">({l.actorRole})</span>
                        </td>
                        <td className="px-4 py-3 font-medium whitespace-nowrap">{l.action}</td>
                        <td className="px-4 py-3 font-mono-tabular whitespace-nowrap">{l.target}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{l.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 8. ADMIN SETTINGS */}
          {adminTab === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateOwnProfile(profileForm);
                }}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
              >
                <h1 className="font-display text-xl font-bold">จัดการโปรไฟล์ผู้ดูแลระบบ</h1>
                <div>
                  <label className="block text-sm font-medium mb-1">ชื่อ-นามสกุล</label>
                  <input
                    type="text"
                    value={profileForm.fullName}
                    onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">อีเมล</label>
                  <input
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">เบอร์โทรศัพท์</label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
                >
                  บันทึกโปรไฟล์
                </button>
              </form>

              <form
                onSubmit={handlePasswordChange}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
              >
                <h2 className="font-display text-xl font-bold">เปลี่ยนรหัสผ่านผู้ดูแลระบบ</h2>
                {pwError && (
                  <div className="rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                    {pwError}
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium mb-1">รหัสผ่านปัจจุบัน</label>
                  <input
                    type="password"
                    value={pwForm.current}
                    onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">รหัสผ่านใหม่</label>
                  <input
                    type="password"
                    value={pwForm.next}
                    onChange={(e) => setPwForm({ ...pwForm, next: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">ยืนยันรหัสผ่านใหม่</label>
                  <input
                    type="password"
                    value={pwForm.confirm}
                    onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold cursor-pointer"
                  >
                    อัปเดตรหัสผ่าน
                  </button>
                  <button
                    type="button"
                    onClick={requestLogout}
                    className="px-4 py-2.5 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-sm font-medium cursor-pointer"
                  >
                    ออกจากระบบ
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
