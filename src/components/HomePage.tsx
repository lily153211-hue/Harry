import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Gift,
  LogOut,
  Moon,
  Search,
  ShieldCheck,
  Snowflake,
  Sun,
  Waves,
  Wrench,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ASSETS, CATEGORY_LABELS, REPAIR_STATUS_META, type RepairStatus } from '../types';
import { formatThaiDate, formatThaiDateTime } from '../utils/format';
import { SeasonalAtmosphere } from './SeasonalAtmosphere';
import type { PublicRepairStatusRecord } from '../services/firestoreService';

const QUICK_SAMPLE_CODES = ['RP-2026-0001', 'RP-2026-0002', 'RP-2026-0003', 'RP-2026-0004'];

export function HomePage() {
  const {
    setPage,
    currentUser,
    activeSeason,
    setSeasonOverride,
    colorMode,
    toggleColorMode,
    repairs,
    users,
    announcements,
    settings,
    lookupPublicTicket,
    requestLogout,
  } = useApp();

  const [lookupCode, setLookupCode] = useState('RP-2026-0001');
  const [searchedCode, setSearchedCode] = useState('RP-2026-0001');
  const [remoteTracked, setRemoteTracked] = useState<PublicRepairStatusRecord | null>(null);

  const localTracked = searchedCode.trim()
    ? repairs.find((r) => r.ticketCode.toLowerCase() === searchedCode.trim().toLowerCase()) ?? null
    : null;

  useEffect(() => {
    const trimmed = searchedCode.trim();
    if (!trimmed || localTracked) {
      setRemoteTracked(null);
      return;
    }
    let active = true;
    void lookupPublicTicket(trimmed).then((found) => {
      if (active) setRemoteTracked(found);
    });
    return () => {
      active = false;
    };
  }, [searchedCode, localTracked, lookupPublicTicket]);

  const trackedTicket = localTracked ?? remoteTracked;

  const totalTickets = repairs.length;
  const completedTickets = repairs.filter((r) => r.status === 'completed').length;
  const activeTickets = repairs.filter(
    (r) =>
      r.status === 'pending' ||
      r.status === 'accepted' ||
      r.status === 'in_progress' ||
      r.status === 'waiting_parts'
  ).length;
  const memberCount = users.length;
  const completionRate = totalTickets > 0 ? Math.round((completedTickets / totalTickets) * 100) : 0;

  const isChristmas = activeSeason === 'christmas';
  const heroImage = isChristmas ? ASSETS.christmasHero : ASSETS.summerHero;

  const handleGoPortal = () => {
    if (!currentUser) {
      setPage('login');
      return;
    }
    setPage(currentUser.role === 'admin' ? 'admin_dashboard' : 'user_dashboard');
  };

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchedCode(lookupCode);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Subtle seasonal top accent hairline */}
      <div className="h-[3px] w-full season-gradient-bar" aria-hidden="true" />

      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-[#0B1120]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setPage('home')}
            className="flex items-center gap-2 text-sm sm:text-base font-display font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Wrench className="w-5 h-5 text-accent shrink-0" />
            <span>{settings.siteName}</span>
          </button>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#tracker"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              ติดตามงานซ่อม
            </a>
            <a
              href="#features"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              ความสามารถ
            </a>
            <button
              type="button"
              onClick={() => setPage('tutorial')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              คู่มือการใช้งาน
            </button>
            <button
              type="button"
              onClick={() => setPage('contact')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              ติดต่อและช่วยเหลือ
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleGoPortal}
              className="px-3.5 sm:px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {currentUser ? 'แดชบอร์ด' : 'เข้าสู่ระบบ'}
            </button>
            {currentUser && (
              <button
                type="button"
                onClick={requestLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 dark:border-rose-800/80 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">ออกจากระบบ</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section with rich seasonal atmosphere */}
      <section className="relative overflow-hidden min-h-[580px] flex items-center bg-slate-900">
        <img
          src={heroImage}
          alt={isChristmas ? 'บรรยากาศเทศกาลคริสต์มาสในสำนักงานทันสมัย' : 'บรรยากาศ Summer Festival ริมทะเล'}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: isChristmas
              ? 'linear-gradient(95deg, rgba(15,23,42,0.93) 0%, rgba(15,23,42,0.74) 50%, rgba(20,83,45,0.26) 100%)'
              : 'linear-gradient(95deg, rgba(12,74,110,0.93) 0%, rgba(12,74,110,0.68) 52%, rgba(234,88,12,0.22) 100%)',
          }}
        />
        <SeasonalAtmosphere variant="hero" />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-8 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-8 max-w-2xl">
              <div className="flex items-center gap-2 text-sm font-medium text-amber-200 mb-4">
                {isChristmas ? (
                  <>
                    <Gift className="w-4 h-4 shrink-0" />
                    <span>Merry Christmas · บริการแจ้งซ่อมออนไลน์ตลอดเทศกาล</span>
                  </>
                ) : (
                  <>
                    <Waves className="w-4 h-4 shrink-0" />
                    <span>Summer Festival · ดูแลทุกอุปกรณ์ให้พร้อมใช้งานตลอดฤดูร้อน</span>
                  </>
                )}
              </div>

              <h1 className="font-display text-white font-bold tracking-tight leading-[1.18] text-[clamp(2rem,3.8vw,3.35rem)] [text-wrap:balance]">
                {settings.siteName}
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-100/90 leading-relaxed max-w-xl">
                {settings.welcomeMessage}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => (currentUser ? handleGoPortal() : setPage('register'))}
                  className="px-6 py-3 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-lg shadow-black/20"
                >
                  <span>{currentUser ? 'ไปยังพื้นที่ทำงาน' : 'สมัครสมาชิกใช้งาน'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                {!currentUser && (
                  <button
                    type="button"
                    onClick={() => setPage('login')}
                    className="px-6 py-3 rounded-lg bg-white/12 hover:bg-white/22 text-white border border-white/30 text-sm font-medium backdrop-blur-xs transition-colors whitespace-nowrap cursor-pointer"
                  >
                    เข้าสู่ระบบ
                  </button>
                )}
              </div>

              {/* Theme & Color Mode Quick Controls */}
              <div className="mt-10 pt-6 border-t border-white/15 flex flex-wrap items-center gap-4 text-xs text-slate-200">
                <span>เลือกบรรยากาศเทศกาล:</span>
                <div className="inline-flex items-center p-1 rounded-lg bg-black/30 backdrop-blur-xs border border-white/15">
                  <button
                    type="button"
                    onClick={() => setSeasonOverride('christmas')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      isChristmas ? 'bg-red-700 text-white font-medium' : 'text-slate-200 hover:text-white'
                    }`}
                  >
                    <Snowflake className="w-3.5 h-3.5" />
                    <span>Christmas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSeasonOverride('summer')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      !isChristmas ? 'bg-sky-600 text-white font-medium' : 'text-slate-200 hover:text-white'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>Summer Festival</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={toggleColorMode}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/30 border border-white/15 text-slate-100 hover:bg-black/45 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {colorMode === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  <span>{colorMode === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด'}</span>
                </button>
              </div>
            </div>

            {/* Right SLA summary panel on Hero desktop */}
            <div className="hidden lg:block lg:col-span-4">
              <div className="rounded-2xl border border-white/20 bg-slate-950/55 backdrop-blur-md p-6 text-white space-y-5">
                <div className="flex items-center justify-between border-b border-white/15 pb-3.5">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Clock className="w-4 h-4 text-amber-300" />
                    <span>กรอบเวลาตอบรับมาตรฐาน (SLA)</span>
                  </div>
                </div>
                <div className="space-y-3.5 text-sm">
                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-200">งานวิกฤต (ด่วนที่สุด)</span>
                    <span className="font-mono-tabular font-semibold text-amber-300">≤ 30 นาที</span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-200">งานด่วน (สูง)</span>
                    <span className="font-mono-tabular font-semibold text-white">≤ 2 ชั่วโมง</span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-200">งานทั่วไป (ปานกลาง / ต่ำ)</span>
                    <span className="font-mono-tabular font-semibold text-white">≤ 4 ชั่วโมง</span>
                  </div>
                </div>
                <div className="pt-3.5 border-t border-white/15 flex items-center justify-between text-xs text-slate-300">
                  <span>แจ้งออนไลน์ได้ตลอด</span>
                  <span className="font-mono-tabular text-white font-medium">24/7</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width Overview Statistics Strip */}
      <section className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="text-3xl font-display font-bold tabular-nums text-slate-900 dark:text-white">
              {totalTickets}
            </div>
            <div className="mt-1 text-sm text-slate-600 dark:text-slate-400">รายการแจ้งซ่อมทั้งหมด</div>
          </div>
          <div>
            <div className="text-3xl font-display font-bold tabular-nums text-accent">
              {activeTickets}
            </div>
            <div className="mt-1 text-sm text-slate-600 dark:text-slate-400">กำลังดำเนินการ / รอรับเรื่อง</div>
          </div>
          <div>
            <div className="text-3xl font-display font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
              {completionRate}%
            </div>
            <div className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              อัตราซ่อมเสร็จสมบูรณ์ ({completedTickets} รายการ)
            </div>
          </div>
          <div>
            <div className="text-3xl font-display font-bold tabular-nums text-slate-900 dark:text-white">
              {memberCount}
            </div>
            <div className="mt-1 text-sm text-slate-600 dark:text-slate-400">สมาชิกที่ลงทะเบียนใช้งาน</div>
          </div>
        </div>
      </section>

      {/* Live Public Ticket Status Tracker (privacy-safe: no phone/email exposed) */}
      <section id="tracker" className="max-w-7xl mx-auto w-full px-5 sm:px-8 pt-16 pb-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                ตรวจสอบสถานะงานซ่อมทันทีด้วยรหัสใบงาน
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                ทดลองค้นหารหัสตัวอย่างด้านล่างเพื่อดูความคืบหน้าได้ทันทีโดยไม่ต้องเข้าสู่ระบบ
              </p>
            </div>

            <form onSubmit={handleLookupSubmit} className="flex w-full lg:w-auto gap-2">
              <div className="relative flex-1 lg:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={lookupCode}
                  onChange={(e) => setLookupCode(e.target.value)}
                  placeholder="เช่น RP-2026-0001"
                  className="w-full h-11 pl-10 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-slate-400/40"
                />
              </div>
              <button
                type="submit"
                className="h-11 px-5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors"
              >
                ค้นหา
              </button>
            </form>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>รหัสตัวอย่าง:</span>
            {QUICK_SAMPLE_CODES.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => {
                  setLookupCode(code);
                  setSearchedCode(code);
                }}
                className={`px-2.5 py-1 rounded-md font-mono-tabular border transition-colors cursor-pointer ${
                  searchedCode.toUpperCase() === code
                    ? 'border-accent bg-accent-soft text-accent font-medium'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
            {trackedTicket ? (
              <div className="space-y-5 animate-fade-in-up">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                        {trackedTicket.ticketCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{CATEGORY_LABELS[trackedTicket.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${REPAIR_STATUS_META[trackedTicket.status].colorClass}`}>
                        {REPAIR_STATUS_META[trackedTicket.status].label}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-white">
                      {trackedTicket.equipmentName}
                    </h3>
                    <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                      {trackedTicket.department} · อัปเดตล่าสุด {formatThaiDateTime(trackedTicket.updatedAt)}
                    </p>
                  </div>
                  <div className="text-right text-xs text-slate-500 dark:text-slate-400">
                    <div>ผู้รับผิดชอบ</div>
                    <div className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                      {trackedTicket.technicianName ?? 'รอจัดสรรช่าง'}
                    </div>
                  </div>
                </div>

                {trackedTicket.status !== 'cancelled' ? (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {(['pending', 'accepted', 'in_progress', 'waiting_parts', 'completed'] as RepairStatus[]).map(
                      (stepKey, idx) => {
                        const done = idx + 1 <= REPAIR_STATUS_META[trackedTicket.status].step;
                        return (
                          <div key={stepKey} className="space-y-2">
                            <div
                              className={`h-2 rounded-full transition-colors ${
                                done ? 'bg-accent' : 'bg-slate-200 dark:bg-slate-700'
                              }`}
                            />
                            <div className="flex items-center gap-1.5 text-xs">
                              {done && <CheckCircle2 className="w-3.5 h-3.5 text-accent shrink-0" />}
                              <span
                                className={
                                  done
                                    ? 'font-medium text-slate-900 dark:text-white'
                                    : 'text-slate-400'
                                }
                              >
                                {REPAIR_STATUS_META[stepKey].label}
                              </span>
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>
                ) : (
                  <div className="text-sm text-rose-600 dark:text-rose-400">
                    รายการนี้ถูกยกเลิกแล้ว
                  </div>
                )}
              </div>
            ) : (
              <div className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                ไม่พบรหัสใบงาน "{searchedCode}" ในระบบ กรุณาตรวจสอบรหัสอีกครั้ง
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Asymmetric Features Section */}
      <section id="features" className="max-w-7xl mx-auto w-full px-5 sm:px-8 py-14 lg:py-20">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            ครบเครื่องสำหรับงานแจ้งซ่อมและการบริหารทีมช่าง
          </h2>
          <p className="mt-2.5 text-slate-600 dark:text-slate-400 leading-relaxed">
            ออกแบบแยกพื้นที่ทำงานชัดเจนระหว่างผู้ใช้งานทั่วไปและผู้ดูแลระบบ พร้อมเครื่องมือติดตามและรายงานผลครบวงจร
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 card-interactive rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden grid grid-cols-1 md:grid-cols-2 items-stretch">
            <div className="p-7 flex flex-col justify-between">
              <div>
                <div className="text-xs font-medium text-accent mb-2">01. แจ้งซ่อมและติดตามเรียลไทม์</div>
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                  ลากวางภาพถ่ายปัญหาและพิมพ์ใบแจ้งซ่อมได้ทันที
                </h3>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  รองรับตั้งแต่รอรับเรื่อง รับเรื่องแล้ว กำลังดำเนินการ รออะไหล่ ซ่อมเสร็จแล้ว ไปจนถึงการบันทึกเหตุผลเมื่อยกเลิก พร้อมกระดาน Kanban และประวัติครบทุกขั้นตอน
                </p>
              </div>
              <button
                type="button"
                onClick={handleGoPortal}
                className="mt-6 self-start inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline cursor-pointer"
              >
                <span>เริ่มแจ้งซ่อมออนไลน์</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="min-h-[220px] bg-slate-100 dark:bg-slate-800">
              <img
                src={ASSETS.teamSupport}
                alt="ทีมช่างเทคนิคพร้อมดูแลอุปกรณ์สำนักงาน"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>

          <div className="card-interactive rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 flex flex-col justify-between">
            <div>
              <Bell className="w-6 h-6 text-accent mb-4" />
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                02. แจ้งเตือนอัตโนมัติ
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                รับทราบความคืบหน้าทันทีทุกการเปลี่ยนแปลง
              </h3>
              <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                แจ้งเตือนทั้งฝั่งผู้แจ้งและผู้ดูแลระบบทันทีเมื่อมีงานใหม่ มีการรับเรื่อง มอบหมายช่าง หรือซ่อมเสร็จสมบูรณ์
              </p>
            </div>
          </div>

          <div className="card-interactive rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7">
            <ShieldCheck className="w-6 h-6 text-season-secondary mb-4" />
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              03. แยกสิทธิ์และความปลอดภัย
            </div>
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              ตรวจสอบสิทธิ์ก่อนทำรายการทุกครั้ง
            </h3>
            <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              เข้ารหัสรหัสผ่านด้วย Salt + Hash ป้องกันไฟล์อัปโหลดอันตราย ตรวจสอบข้อมูลนำเข้า และออกจากระบบอัตโนมัติเมื่อไม่ได้ใช้งาน
            </p>
          </div>

          <div className="lg:col-span-2 card-interactive rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
            <div>
              <ClipboardCheck className="w-6 h-6 text-season-gold mb-4" />
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                04. รายงานส่งออก CSV และคู่มือ 6 บท
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                สรุปสถิติผลงานช่าง พิมพ์รายงาน และส่งออก Excel ภาษาไทย
              </h3>
              <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                ผู้ดูแลระบบวิเคราะห์จำนวนงานตามประเภท สถานะ และผลงานช่างได้ทันที พร้อมส่งออก CSV ที่เปิดภาษาไทยใน Excel ได้สมบูรณ์
              </p>
            </div>
            <div className="flex flex-col sm:items-end gap-3">
              <button
                type="button"
                onClick={() => setPage('tutorial')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 text-accent" />
                <span>เปิดคู่มือการใช้งาน 6 บท</span>
              </button>
              <button
                type="button"
                onClick={() => setPage('contact')}
                className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
              >
                <span>สอบถามปัญหาหรืออ่าน FAQ</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 1-2-3 Repair Steps */}
      <section id="steps" className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            ขั้นตอนการแจ้งซ่อมง่าย ๆ 3 ขั้นตอน
          </h2>
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                num: '01',
                title: 'สมัครสมาชิกและเข้าสู่ระบบ',
                desc: 'ลงทะเบียนด้วยข้อมูลแผนกและเบอร์ติดต่อครั้งเดียว เพื่อใช้ติดตามรายการแจ้งซ่อมทั้งหมดของคุณได้ทุกที่',
              },
              {
                num: '02',
                title: 'กรอกรายละเอียดและแนบรูปภาพ',
                desc: 'ระบุประเภทอุปกรณ์ หมายเลขครุภัณฑ์ สถานที่ อาการเสีย ระดับความเร่งด่วน และลากวางภาพถ่ายเพื่อช่วยให้ช่างเตรียมอะไหล่ได้แม่นยำ',
              },
              {
                num: '03',
                title: 'ติดตามสถานะจนปิดงานซ่อม',
                desc: 'รับการแจ้งเตือนทุกครั้งที่ผู้ดูแลรับเรื่อง มอบหมายช่าง กำลังดำเนินการ และพิมพ์ใบแจ้งซ่อมหรือสรุปผลเมื่อเสร็จสมบูรณ์',
              },
            ].map((step) => (
              <div key={step.num} className="space-y-3 pt-5 border-t border-slate-200 dark:border-slate-800">
                <span className="font-mono-tabular text-sm font-semibold text-accent">{step.num}.</span>
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Announcements & News */}
      <section className="max-w-7xl mx-auto w-full px-5 sm:px-8 py-16 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              ข่าวสารและประกาศ
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              ข้อมูลอัปเดตกำหนดการบำรุงรักษาและบริการประจำเทศกาล
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
          {announcements.map((ann) => (
            <article key={ann.id} className="py-6 grid grid-cols-1 md:grid-cols-4 gap-3 md:gap-8">
              <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums space-x-2">
                <span>{formatThaiDate(ann.publishedAt)}</span>
                <span aria-hidden="true">·</span>
                <span>{ann.category}</span>
                {ann.pinned && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-accent">ปักหมุด</span>
                  </>
                )}
              </div>
              <div className="md:col-span-3">
                <h3 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                  {ann.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {ann.content}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
          <div>
            <div className="flex items-center gap-2 font-display font-bold text-slate-900 dark:text-white">
              <Wrench className="w-4 h-4 text-accent" />
              <span>{settings.siteName}</span>
            </div>
            <p className="mt-2.5 text-slate-600 dark:text-slate-400 leading-relaxed">
              ระบบแจ้งซ่อมออนไลน์ต้นแบบ รองรับการเชื่อมต่อไปยัง REST API และฐานข้อมูล MySQL ในอนาคต
            </p>
          </div>
          <div className="space-y-2 text-slate-600 dark:text-slate-400">
            <div className="font-semibold text-slate-900 dark:text-white">เมนูหลัก</div>
            <div className="flex flex-col items-start gap-1.5">
              <button type="button" onClick={() => setPage('tutorial')} className="hover:text-accent cursor-pointer">
                คู่มือการใช้งาน
              </button>
              <button type="button" onClick={() => setPage('contact')} className="hover:text-accent cursor-pointer">
                ติดต่อและช่วยเหลือ (FAQ)
              </button>
              <button type="button" onClick={() => setPage('register')} className="hover:text-accent cursor-pointer">
                สมัครสมาชิกใหม่
              </button>
            </div>
          </div>
          <div className="space-y-2 text-slate-600 dark:text-slate-400">
            <div className="font-semibold text-slate-900 dark:text-white">ติดต่อผู้ดูแลระบบ</div>
            <p>{settings.contactEmail}</p>
            <p className="font-mono-tabular">{settings.contactPhone}</p>
            <p>{settings.workingHours}</p>
          </div>
        </div>
        <div className="border-t border-slate-100 dark:border-slate-800 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
          © {new Date().getFullYear()} {settings.siteName} — ระบบแจ้งซ่อมออนไลน์
        </div>
      </footer>
    </div>
  );
}
