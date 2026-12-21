import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Armchair,
  BookOpen,
  ClipboardList,
  Download,
  History,
  ImagePlus,
  Laptop,
  LayoutDashboard,
  LayoutGrid,
  List,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PlusCircle,
  Printer as PrinterIcon,
  Search,
  Snowflake,
  Sun,
  Trash2,
  User as UserIcon,
  Wifi,
  Wind,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { validateImageUpload } from '../services/security';
import {
  CATEGORY_LABELS,
  DEPARTMENTS,
  REPAIR_STATUS_META,
  REPAIR_STATUS_ORDER,
  URGENCY_META,
  type EquipmentCategory,
  type RepairStatus,
  type UrgencyLevel,
  type UserTab,
} from '../types';
import {
  downloadThaiCsv,
  formatThaiDate,
  formatThaiDateTime,
  toDateInputValue,
} from '../utils/format';
import { ContactView } from './ContactView';
import { NotificationBell } from './NotificationBell';
import { SeasonalAtmosphere } from './SeasonalAtmosphere';
import { TutorialView } from './TutorialView';

const USER_MENU: { id: UserTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'ภาพรวม (Dashboard)', icon: LayoutDashboard },
  { id: 'create', label: 'แจ้งซ่อมออนไลน์', icon: PlusCircle },
  { id: 'my_repairs', label: 'รายการแจ้งซ่อมของฉัน', icon: ClipboardList },
  { id: 'track', label: 'ติดตามสถานะการซ่อม', icon: Activity },
  { id: 'history', label: 'ประวัติการแจ้งซ่อม', icon: History },
  { id: 'profile', label: 'โปรไฟล์ของฉัน', icon: UserIcon },
  { id: 'tutorial', label: 'คู่มือการใช้งาน', icon: BookOpen },
  { id: 'contact', label: 'ติดต่อผู้ดูแลระบบ', icon: MessageSquare },
];

const QUICK_CATEGORIES: { id: EquipmentCategory; label: string; icon: typeof Laptop }[] = [
  { id: 'computer', label: 'คอมพิวเตอร์', icon: Laptop },
  { id: 'network', label: 'เครือข่าย / Wi-Fi', icon: Wifi },
  { id: 'printer', label: 'เครื่องพิมพ์', icon: PrinterIcon },
  { id: 'air_conditioning', label: 'เครื่องปรับอากาศ', icon: Wind },
  { id: 'electrical', label: 'ระบบไฟฟ้า', icon: Zap },
  { id: 'furniture', label: 'เฟอร์นิเจอร์', icon: Armchair },
];

export function UserDashboard() {
  const {
    currentUser,
    repairs,
    userTab,
    setUserTab,
    setSelectedTicketId,
    draftCategory,
    setDraftCategory,
    setPage,
    requestLogout,
    colorMode,
    toggleColorMode,
    activeSeason,
    setSeasonOverride,
    createRepair,
    updateOwnProfile,
    changeOwnPassword,
    settings,
    showToast,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Filters & view mode
  const [searchQuery, setSearchQuery] = useState('');
  const [repairsViewMode, setRepairsViewMode] = useState<'table' | 'grid'>('table');
  const [trackFilter, setTrackFilter] = useState<RepairStatus | 'all'>('all');
  const [historyStatus, setHistoryStatus] = useState<RepairStatus | 'all'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Create repair form state
  const [repairForm, setRepairForm] = useState({
    reporterName: currentUser?.fullName ?? '',
    department: currentUser?.department ?? DEPARTMENTS[0],
    phone: currentUser?.phone ?? '',
    category: 'computer' as EquipmentCategory,
    equipmentName: '',
    assetNumber: '',
    location: '',
    description: '',
    urgency: 'medium' as UrgencyLevel,
  });
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [imageName, setImageName] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [formError, setFormError] = useState('');
  const [uploadError, setUploadError] = useState('');

  // Apply category shortcut if clicked from Overview
  useEffect(() => {
    if (draftCategory) {
      setRepairForm((prev) => ({ ...prev, category: draftCategory }));
      setDraftCategory(null);
    }
  }, [draftCategory, setDraftCategory]);

  // Profile & password form state
  const [profileForm, setProfileForm] = useState({
    fullName: currentUser?.fullName ?? '',
    email: currentUser?.email ?? '',
    phone: currentUser?.phone ?? '',
    department: currentUser?.department ?? DEPARTMENTS[0],
  });
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [pwError, setPwError] = useState('');

  const myRepairs = useMemo(
    () => repairs.filter((r) => r.reporterId === currentUser?.id),
    [repairs, currentUser?.id]
  );

  const stats = useMemo(() => {
    const total = myRepairs.length;
    const pending = myRepairs.filter((r) => r.status === 'pending' || r.status === 'accepted').length;
    const inProgress = myRepairs.filter(
      (r) => r.status === 'in_progress' || r.status === 'waiting_parts'
    ).length;
    const completed = myRepairs.filter((r) => r.status === 'completed').length;
    return { total, pending, inProgress, completed };
  }, [myRepairs]);

  const statusChartData = useMemo(
    () =>
      REPAIR_STATUS_ORDER.map((status) => ({
        status,
        name: REPAIR_STATUS_META[status].label,
        count: myRepairs.filter((r) => r.status === status).length,
        color: REPAIR_STATUS_META[status].chartColor,
      })),
    [myRepairs]
  );

  const filteredMyRepairs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return myRepairs;
    return myRepairs.filter(
      (r) =>
        r.ticketCode.toLowerCase().includes(q) ||
        r.equipmentName.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q) ||
        REPAIR_STATUS_META[r.status].label.toLowerCase().includes(q)
    );
  }, [myRepairs, searchQuery]);

  const filteredTrackRepairs = useMemo(() => {
    if (trackFilter === 'all') return myRepairs;
    return myRepairs.filter((r) => r.status === trackFilter);
  }, [myRepairs, trackFilter]);

  const filteredHistory = useMemo(() => {
    return myRepairs.filter((r) => {
      if (historyStatus !== 'all' && r.status !== historyStatus) return false;
      const d = toDateInputValue(r.createdAt);
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      return true;
    });
  }, [myRepairs, historyStatus, dateFrom, dateTo]);

  if (!currentUser) return null;

  const processFile = async (file: File) => {
    setUploadError('');
    const check = await validateImageUpload(file);
    if (!check.ok) {
      setUploadError(check.error ?? 'ไฟล์ไม่ถูกต้อง');
      return;
    }
    setImageDataUrl(check.dataUrl);
    setImageName(file.name);
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
    e.target.value = '';
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) await processFile(file);
  };

  const handleCreateRepair = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const res = createRepair({ ...repairForm, imageDataUrl });
    if (!res.ok) {
      setFormError(res.error ?? 'บันทึกไม่สำเร็จ');
      return;
    }
    setRepairForm((prev) => ({
      ...prev,
      equipmentName: '',
      assetNumber: '',
      location: '',
      description: '',
      urgency: 'medium',
    }));
    setImageDataUrl(undefined);
    setImageName('');
    setUserTab('my_repairs');
  };

  const handleQuickCategory = (cat: EquipmentCategory) => {
    setDraftCategory(cat);
    setUserTab('create');
  };

  const handleExportHistory = () => {
    downloadThaiCsv(
      `fixflow-my-repairs-${toDateInputValue(new Date().toISOString())}.csv`,
      ['รหัสใบงาน', 'วันที่แจ้ง', 'ประเภท', 'อุปกรณ์', 'สถานที่', 'ความเร่งด่วน', 'ช่างผู้รับผิดชอบ', 'สถานะ'],
      filteredHistory.map((r) => [
        r.ticketCode,
        formatThaiDateTime(r.createdAt),
        CATEGORY_LABELS[r.category],
        r.equipmentName,
        r.location,
        URGENCY_META[r.urgency].label,
        r.technicianName ?? '-',
        REPAIR_STATUS_META[r.status].label,
      ])
    );
    showToast('success', 'ส่งออกไฟล์ CSV ประวัติการแจ้งซ่อมแล้ว');
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateOwnProfile(profileForm);
  };

  const handlePasswordSave = async (e: React.FormEvent) => {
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

  const activeLabel = USER_MENU.find((m) => m.id === userTab)?.label ?? 'ภาพรวม';

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 relative">
      <SeasonalAtmosphere variant="subtle" />

      {/* Mobile drawer backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden no-print"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-[3px] w-full season-gradient-bar" aria-hidden="true" />
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setPage('home')}
            className="flex items-center gap-2 font-display font-bold text-lg text-slate-900 dark:text-white cursor-pointer"
          >
            <Wrench className="w-5 h-5 text-accent" />
            <span>{settings.siteName}</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 text-slate-500 cursor-pointer"
            aria-label="ปิดเมนู"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800/80 text-xs">
          <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
            {currentUser.fullName}
          </div>
          <div className="text-slate-500 dark:text-slate-400 truncate mt-0.5">
            ผู้ใช้งานทั่วไป · {currentUser.department}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {USER_MENU.map((item) => {
            const Icon = item.icon;
            const active = userTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setUserTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-accent text-white font-medium shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={requestLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col relative z-10">
        <header className="no-print sticky top-0 z-30 h-16 px-5 sm:px-8 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md flex items-center justify-between gap-4">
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
              พื้นที่ผู้ใช้งาน <span className="mx-1.5">/</span>{' '}
              <span className="font-semibold text-slate-900 dark:text-white">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                setSeasonOverride(activeSeason === 'christmas' ? 'summer' : 'christmas')
              }
              title="สลับธีมเทศกาล"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              {activeSeason === 'christmas' ? (
                <>
                  <Snowflake className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                  <span>Christmas</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>Summer</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={toggleColorMode}
              aria-label="สลับโหมดสว่าง/มืด"
              className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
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

        <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          {/* 1. OVERVIEW */}
          {userTab === 'overview' && (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-accent">
                    {activeSeason === 'christmas' ? 'Merry Christmas' : 'Summer Festival'}
                  </p>
                  <h1 className="font-display text-2xl font-bold mt-0.5">
                    สวัสดีคุณ {currentUser.fullName}
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={() => setUserTab('create')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium cursor-pointer transition-colors whitespace-nowrap shadow-sm"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>แจ้งซ่อมรายการใหม่</span>
                </button>
              </div>

              {/* KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'รายการแจ้งซ่อมทั้งหมด', value: stats.total, tone: 'text-slate-900 dark:text-white' },
                  { label: 'รอดำเนินการ', value: stats.pending, tone: 'text-amber-600 dark:text-amber-400' },
                  { label: 'กำลังซ่อม / รออะไหล่', value: stats.inProgress, tone: 'text-sky-600 dark:text-sky-400' },
                  { label: 'ซ่อมเสร็จแล้ว', value: stats.completed, tone: 'text-emerald-600 dark:text-emerald-400' },
                ].map((card) => (
                  <div
                    key={card.label}
                    className="card-interactive rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
                  >
                    <div className="text-xs text-slate-500 dark:text-slate-400">{card.label}</div>
                    <div className={`mt-2 text-3xl font-display font-bold tabular-nums ${card.tone}`}>
                      {card.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Quick Category Repair Shortcuts */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <div className="flex items-center justify-between mb-3.5">
                  <h2 className="font-display text-sm font-semibold">แจ้งซ่อมด่วนตามประเภทอุปกรณ์</h2>
                  <span className="text-xs text-slate-500 dark:text-slate-400">คลิกเพื่อกรอกฟอร์มทันที</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {QUICK_CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleQuickCategory(cat.id)}
                        className="card-interactive flex flex-col items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-accent bg-slate-50/70 dark:bg-slate-800/50 p-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        <Icon className="w-5 h-5 text-accent" />
                        <span className="truncate max-w-full">{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                <div className="lg:col-span-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                  <h2 className="font-display text-base font-semibold mb-4">
                    สรุปสถานะรายการแจ้งซ่อมของคุณ
                  </h2>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={statusChartData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 11, fill: '#64748b' }}
                          interval={0}
                          angle={-15}
                          textAnchor="end"
                          height={48}
                        />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                        <Tooltip
                          contentStyle={{
                            borderRadius: 10,
                            border: '1px solid rgba(148,163,184,0.3)',
                            fontSize: 12,
                          }}
                        />
                        <Bar dataKey="count" name="จำนวนรายการ" radius={[6, 6, 0, 0]}>
                          {statusChartData.map((entry) => (
                            <Cell key={entry.status} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display text-base font-semibold">รายการล่าสุด</h2>
                    <button
                      type="button"
                      onClick={() => setUserTab('my_repairs')}
                      className="text-xs font-medium text-accent hover:underline cursor-pointer"
                    >
                      ดูทั้งหมด
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 flex-1">
                    {myRepairs.length === 0 ? (
                      <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                        ยังไม่มีรายการแจ้งซ่อม กดปุ่มแจ้งซ่อมรายการใหม่เพื่อเริ่มต้น
                      </div>
                    ) : (
                      myRepairs.slice(0, 4).map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setSelectedTicketId(r.id)}
                          className="w-full text-left py-3 hover:opacity-80 transition-opacity cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-mono-tabular">{r.ticketCode}</span>
                            <span className={`font-medium ${REPAIR_STATUS_META[r.status].colorClass}`}>
                              {REPAIR_STATUS_META[r.status].label}
                            </span>
                          </div>
                          <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {r.equipmentName}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* 2. CREATE REPAIR with Drag-Drop Upload & Live Preview */}
          {userTab === 'create' && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
              <div className="xl:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
                <h1 className="font-display text-2xl font-bold">แจ้งซ่อมออนไลน์</h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  กรอกรายละเอียดอาการเสียให้ครบถ้วน วันที่และเวลาแจ้ง: {formatThaiDateTime(new Date().toISOString())}
                </p>

                {formError && (
                  <div className="mt-5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
                    {formError}
                  </div>
                )}

                <form onSubmit={handleCreateRepair} className="mt-6 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1.5">ชื่อผู้แจ้ง *</label>
                      <input
                        type="text"
                        value={repairForm.reporterName}
                        onChange={(e) => setRepairForm({ ...repairForm, reporterName: e.target.value })}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1.5">แผนก *</label>
                      <select
                        value={repairForm.department}
                        onChange={(e) => setRepairForm({ ...repairForm, department: e.target.value })}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                      >
                        {DEPARTMENTS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1.5">เบอร์โทรศัพท์ *</label>
                      <input
                        type="tel"
                        value={repairForm.phone}
                        onChange={(e) => setRepairForm({ ...repairForm, phone: e.target.value })}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1.5">ประเภทอุปกรณ์ *</label>
                      <select
                        value={repairForm.category}
                        onChange={(e) =>
                          setRepairForm({ ...repairForm, category: e.target.value as EquipmentCategory })
                        }
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                      >
                        {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
                          <option key={val} value={val}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1.5">ชื่ออุปกรณ์ *</label>
                      <input
                        type="text"
                        value={repairForm.equipmentName}
                        onChange={(e) => setRepairForm({ ...repairForm, equipmentName: e.target.value })}
                        placeholder="เช่น โน้ตบุ๊ก Dell, เครื่องพิมพ์ HP"
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1.5">หมายเลขครุภัณฑ์ (ถ้ามี)</label>
                      <input
                        type="text"
                        value={repairForm.assetNumber}
                        onChange={(e) => setRepairForm({ ...repairForm, assetNumber: e.target.value })}
                        placeholder="เช่น AST-IT-2024-088"
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1.5">สถานที่ตั้งอุปกรณ์ *</label>
                      <input
                        type="text"
                        value={repairForm.location}
                        onChange={(e) => setRepairForm({ ...repairForm, location: e.target.value })}
                        placeholder="เช่น อาคาร A ชั้น 3 ห้อง 302"
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1.5">ระดับความเร่งด่วน *</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(['low', 'medium', 'high', 'critical'] as UrgencyLevel[]).map((lv) => (
                        <button
                          key={lv}
                          type="button"
                          onClick={() => setRepairForm({ ...repairForm, urgency: lv })}
                          className={`h-10 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                            repairForm.urgency === lv
                              ? 'bg-accent text-white border-accent'
                              : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {URGENCY_META[lv].label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-sm font-medium">รายละเอียดปัญหา *</label>
                      <span className="text-xs text-slate-400 tabular-nums">
                        {repairForm.description.length}/1000
                      </span>
                    </div>
                    <textarea
                      rows={4}
                      maxLength={1000}
                      value={repairForm.description}
                      onChange={(e) => setRepairForm({ ...repairForm, description: e.target.value })}
                      placeholder="อธิบายอาการเสียที่พบ เวลาที่เริ่มมีปัญหา หรือข้อความแจ้งเตือนบนหน้าจอ..."
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                    />
                  </div>

                  {/* Drag & Drop Image Upload Zone */}
                  <div>
                    <label className="block text-sm font-medium mb-1.5">
                      แนบรูปภาพประกอบ (JPG, PNG, WebP ไม่เกิน 2 MB)
                    </label>
                    <label
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                      className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-colors ${
                        isDragging
                          ? 'border-accent bg-accent-soft'
                          : 'border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <ImagePlus className="w-6 h-6 text-accent mb-2" />
                      <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        ลากไฟล์รูปภาพมาวางที่นี่ หรือคลิกเพื่อเลือกไฟล์
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        ระบบตรวจสอบชนิดไฟล์จริงเพื่อความปลอดภัยก่อนแนบ
                      </div>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                        onChange={handleImageChange}
                        className="hidden"
                      />
                    </label>
                    {uploadError && (
                      <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{uploadError}</p>
                    )}
                    {imageDataUrl && (
                      <div className="mt-3 flex items-start gap-3">
                        <img
                          src={imageDataUrl}
                          alt="ตัวอย่างรูปภาพที่แนบ"
                          referrerPolicy="no-referrer"
                          className="h-24 w-32 rounded-lg border border-slate-200 dark:border-slate-700 object-cover"
                        />
                        <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
                          <div className="font-medium text-slate-900 dark:text-slate-100 truncate max-w-[200px]">
                            {imageName}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setImageDataUrl(undefined);
                              setImageName('');
                            }}
                            className="inline-flex items-center gap-1 text-rose-600 hover:underline cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>ลบรูปภาพ</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 flex items-center gap-3">
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer transition-colors"
                    >
                      ส่งรายการแจ้งซ่อม
                    </button>
                    <button
                      type="button"
                      onClick={() => setUserTab('overview')}
                      className="px-4 py-2.5 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                  </div>
                </form>
              </div>

              {/* Live Ticket Preview Sidebar */}
              <aside className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 sticky top-24">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  ตัวอย่างใบแจ้งซ่อมก่อนส่ง
                </div>
                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{CATEGORY_LABELS[repairForm.category]}</span>
                    <span className={`font-semibold ${URGENCY_META[repairForm.urgency].colorClass}`}>
                      {URGENCY_META[repairForm.urgency].label}
                    </span>
                  </div>
                  <div className="font-display text-lg font-semibold text-slate-900 dark:text-white break-words">
                    {repairForm.equipmentName || 'ชื่ออุปกรณ์ที่ต้องการแจ้งซ่อม'}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                    <div>สถานที่: {repairForm.location || '-'}</div>
                    <div>หมายเลขครุภัณฑ์: {repairForm.assetNumber || '-'}</div>
                    <div>
                      ผู้แจ้ง: {repairForm.reporterName || '-'} · {repairForm.department}
                    </div>
                    <div>โทร: {repairForm.phone || '-'}</div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-100 dark:border-slate-800 break-words">
                    {repairForm.description || 'รายละเอียดอาการเสียจะแสดงตรงนี้...'}
                  </p>
                </div>
              </aside>
            </div>
          )}

          {/* 3. MY REPAIRS with Table/Grid view toggle */}
          {userTab === 'my_repairs' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-display text-2xl font-bold">รายการแจ้งซ่อมของฉัน</h1>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ค้นหารหัส อุปกรณ์ หรือสถานที่..."
                      className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    />
                  </div>
                  <div className="inline-flex p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 shrink-0">
                    <button
                      type="button"
                      onClick={() => setRepairsViewMode('table')}
                      aria-label="มุมมองตาราง"
                      className={`p-1.5 rounded-md cursor-pointer ${
                        repairsViewMode === 'table'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500'
                      }`}
                    >
                      <List className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRepairsViewMode('grid')}
                      aria-label="มุมมองการ์ด"
                      className={`p-1.5 rounded-md cursor-pointer ${
                        repairsViewMode === 'grid'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500'
                      }`}
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {filteredMyRepairs.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  ไม่พบรายการแจ้งซ่อมที่ตรงกับเงื่อนไข
                </div>
              ) : repairsViewMode === 'table' ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                      <tr>
                        <th className="px-5 py-3.5 font-medium">รหัส</th>
                        <th className="px-5 py-3.5 font-medium">อุปกรณ์ / สถานที่</th>
                        <th className="px-5 py-3.5 font-medium">ประเภท</th>
                        <th className="px-5 py-3.5 font-medium">วันที่แจ้ง</th>
                        <th className="px-5 py-3.5 font-medium">สถานะ</th>
                        <th className="px-5 py-3.5 font-medium text-right">รายละเอียด</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredMyRepairs.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="px-5 py-3.5 font-mono-tabular text-xs font-medium whitespace-nowrap">
                            {r.ticketCode}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="font-medium text-slate-900 dark:text-slate-100">
                              {r.equipmentName}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">{r.location}</div>
                          </td>
                          <td className="px-5 py-3.5 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                            {CATEGORY_LABELS[r.category]}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                            {formatThaiDate(r.createdAt)}
                          </td>
                          <td
                            className={`px-5 py-3.5 font-medium whitespace-nowrap ${
                              REPAIR_STATUS_META[r.status].colorClass
                            }`}
                          >
                            {REPAIR_STATUS_META[r.status].label}
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedTicketId(r.id)}
                              className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                            >
                              เปิดดู / พิมพ์
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredMyRepairs.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setSelectedTicketId(r.id)}
                      className="card-interactive text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="font-mono-tabular font-medium">{r.ticketCode}</span>
                        <span className={`font-semibold ${REPAIR_STATUS_META[r.status].colorClass}`}>
                          {REPAIR_STATUS_META[r.status].label}
                        </span>
                      </div>
                      <div>
                        <div className="font-display font-semibold text-slate-900 dark:text-white line-clamp-1">
                          {r.equipmentName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                          {r.location}
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                        {r.description}
                      </p>
                      <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                        <span>{CATEGORY_LABELS[r.category]}</span>
                        <span className="tabular-nums">{formatThaiDate(r.createdAt)}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4. TRACK STATUS */}
          {userTab === 'track' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold">ติดตามสถานะการซ่อม</h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  เลือกสถานะเพื่อดูรายการแจ้งซ่อมที่อยู่ในขั้นตอนนั้น
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {REPAIR_STATUS_ORDER.map((st) => {
                  const count = myRepairs.filter((r) => r.status === st).length;
                  const active = trackFilter === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setTrackFilter(active ? 'all' : st)}
                      className={`card-interactive text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                        active
                          ? 'border-accent bg-accent-soft'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="text-2xl font-display font-bold tabular-nums">{count}</div>
                      <div className={`text-xs font-medium mt-1 ${REPAIR_STATUS_META[st].colorClass}`}>
                        {REPAIR_STATUS_META[st].label}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-3">
                {filteredTrackRepairs.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    ไม่มีรายการแจ้งซ่อมในสถานะนี้
                  </div>
                ) : (
                  filteredTrackRepairs.map((r) => {
                    const currentStep = REPAIR_STATUS_META[r.status].step;
                    return (
                      <div
                        key={r.id}
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 space-x-2">
                              <span className="font-mono-tabular font-medium">{r.ticketCode}</span>
                              <span>·</span>
                              <span className={`font-semibold ${REPAIR_STATUS_META[r.status].colorClass}`}>
                                {REPAIR_STATUS_META[r.status].label}
                              </span>
                            </div>
                            <h3 className="font-semibold mt-1">{r.equipmentName}</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {REPAIR_STATUS_META[r.status].description}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedTicketId(r.id)}
                            className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                          >
                            ดูประวัติทั้งหมด
                          </button>
                        </div>

                        {r.status !== 'cancelled' && (
                          <div className="grid grid-cols-5 gap-2">
                            {(['pending', 'accepted', 'in_progress', 'waiting_parts', 'completed'] as RepairStatus[]).map(
                              (stepKey, idx) => {
                                const done = idx + 1 <= currentStep;
                                return (
                                  <div key={stepKey} className="space-y-1.5">
                                    <div
                                      className={`h-1.5 rounded-full ${
                                        done ? 'bg-accent' : 'bg-slate-200 dark:bg-slate-700'
                                      }`}
                                    />
                                    <div
                                      className={`text-[11px] truncate ${
                                        done
                                          ? 'text-slate-900 dark:text-slate-100 font-medium'
                                          : 'text-slate-400'
                                      }`}
                                    >
                                      {REPAIR_STATUS_META[stepKey].label}
                                    </div>
                                  </div>
                                );
                              }
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* 5. HISTORY with CSV Export */}
          {userTab === 'history' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-display text-2xl font-bold">ประวัติการแจ้งซ่อม</h1>
                <button
                  type="button"
                  onClick={handleExportHistory}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-accent" />
                  <span>ส่งออก CSV</span>
                </button>
              </div>
              <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <div>
                  <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">ตั้งแต่วันที่</label>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">ถึงวันที่</label>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">กรองตามสถานะ</label>
                  <select
                    value={historyStatus}
                    onChange={(e) => setHistoryStatus(e.target.value as RepairStatus | 'all')}
                    className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  >
                    <option value="all">ทั้งหมด</option>
                    {REPAIR_STATUS_ORDER.map((st) => (
                      <option key={st} value={st}>
                        {REPAIR_STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </div>
                {(dateFrom || dateTo || historyStatus !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setDateFrom('');
                      setDateTo('');
                      setHistoryStatus('all');
                    }}
                    className="h-9 px-3 text-xs text-accent hover:underline cursor-pointer"
                  >
                    ล้างตัวกรอง
                  </button>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                {filteredHistory.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    ไม่พบประวัติการแจ้งซ่อมในช่วงเวลาที่เลือก
                  </div>
                ) : (
                  filteredHistory.map((r) => (
                    <div key={r.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 space-x-2">
                          <span className="font-mono-tabular">{r.ticketCode}</span>
                          <span>·</span>
                          <span className="tabular-nums">{formatThaiDateTime(r.createdAt)}</span>
                          <span>·</span>
                          <span className={`font-medium ${REPAIR_STATUS_META[r.status].colorClass}`}>
                            {REPAIR_STATUS_META[r.status].label}
                          </span>
                        </div>
                        <div className="mt-1 font-medium">{r.equipmentName}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {r.technicianName ? `ช่างผู้รับผิดชอบ: ${r.technicianName}` : 'ยังไม่ระบุช่าง'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedTicketId(r.id)}
                        className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                      >
                        รายละเอียด
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 6. PROFILE */}
          {userTab === 'profile' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={handleProfileSave}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
              >
                <h1 className="font-display text-xl font-bold">ข้อมูลส่วนตัว</h1>
                <div className="text-xs text-slate-500 dark:text-slate-400 space-x-2">
                  <span>ชื่อผู้ใช้งาน: {currentUser.username}</span>
                  <span>·</span>
                  <span>สิทธิ์: ผู้ใช้งานทั่วไป (ไม่สามารถแก้ไขสิทธิ์เองได้)</span>
                </div>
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
                <div>
                  <label className="block text-sm font-medium mb-1">แผนก</label>
                  <select
                    value={profileForm.department}
                    onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
                >
                  บันทึกข้อมูลส่วนตัว
                </button>
              </form>

              <div className="space-y-6">
                <form
                  onSubmit={handlePasswordSave}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
                >
                  <h2 className="font-display text-xl font-bold">เปลี่ยนรหัสผ่าน</h2>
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
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold cursor-pointer hover:opacity-90"
                  >
                    อัปเดตรหัสผ่าน
                  </button>
                </form>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
                  <h2 className="font-display text-base font-semibold">ตั้งค่าการแสดงผลส่วนตัว</h2>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setSeasonOverride('christmas')}
                      className={`px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                        activeSeason === 'christmas'
                          ? 'bg-accent text-white border-accent'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      ธีม Christmas
                    </button>
                    <button
                      type="button"
                      onClick={() => setSeasonOverride('summer')}
                      className={`px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                        activeSeason === 'summer'
                          ? 'bg-accent text-white border-accent'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      ธีม Summer Festival
                    </button>
                    <button
                      type="button"
                      onClick={toggleColorMode}
                      className="px-3 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 cursor-pointer"
                    >
                      {colorMode === 'dark' ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 7. TUTORIAL */}
          {userTab === 'tutorial' && <TutorialView embedded />}

          {/* 8. CONTACT */}
          {userTab === 'contact' && <ContactView embedded />}
        </main>
      </div>
    </div>
  );
}
