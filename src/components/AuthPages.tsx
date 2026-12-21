import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { evaluatePasswordStrength } from '../services/security';
import { ASSETS, DEPARTMENTS } from '../types';
import { SeasonalAtmosphere } from './SeasonalAtmosphere';

export function LoginPage() {
  const { login, loginWithGoogle, setPage, activeSeason, settings, firebaseProjectId } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const heroImage = activeSeason === 'christmas' ? ASSETS.christmasHero : ASSETS.summerHero;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await login(username, password);
      if (!res.ok) {
        setError(res.error ?? 'เข้าสู่ระบบไม่สำเร็จ');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      const res = await loginWithGoogle();
      if (!res.ok) {
        setError(res.error ?? 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Left decorative seasonal visual */}
      <div className="hidden lg:flex relative overflow-hidden bg-slate-900 flex-col justify-between p-10">
        <img
          src={heroImage}
          alt="ภาพบรรยากาศระบบแจ้งซ่อมออนไลน์"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/40"
        />
        <SeasonalAtmosphere variant="subtle" />

        <div className="relative z-10 flex items-center gap-2.5 text-white font-display font-bold text-xl">
          <Wrench className="w-5 h-5 text-amber-300" />
          <span>{settings.siteName}</span>
        </div>

        <div className="relative z-10 max-w-md space-y-3 text-white">
          <p className="text-sm font-medium text-amber-200">
            {activeSeason === 'christmas' ? 'Merry Christmas' : 'Summer Festival'}
          </p>
          <h2 className="font-display text-3xl font-bold leading-snug">
            เข้าสู่ระบบแจ้งซ่อมออนไลน์และติดตามสถานะได้ทันที
          </h2>
          <p className="text-sm text-slate-200/90 leading-relaxed">
            ระบบจะตรวจสอบสิทธิ์โดยอัตโนมัติเพื่อแยกหน้าผู้ใช้งานทั่วไป (User) และผู้ดูแลระบบ (Admin) อย่างชัดเจน
          </p>
        </div>
      </div>

      {/* Right Login form */}
      <div className="flex flex-col justify-center px-6 sm:px-12 py-12">
        <div className="w-full max-w-md mx-auto">
          <button
            type="button"
            onClick={() => setPage('home')}
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white mb-8 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>กลับหน้าแรก</span>
          </button>

          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">เข้าสู่ระบบ</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            เชื่อมต่อ Firebase ({firebaseProjectId}) ด้วยบัญชี Google หรือเข้าสู่ระบบด้วยบัญชีภายใน
          </p>

          {error && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-3.5 text-sm text-rose-700 dark:text-rose-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-6">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={googleLoading || loading}
              className="w-full h-11 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 text-slate-900 dark:text-slate-100 text-sm font-semibold transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>{googleLoading ? 'กำลังเชื่อมต่อ Google...' : 'เข้าสู่ระบบด้วย Google (Firebase)'}</span>
            </button>
          </div>

          <div className="my-5 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
            <span>หรือเข้าสู่ระบบด้วยบัญชีทดสอบภายใน</span>
            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="login-username"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                ชื่อผู้ใช้งาน (Username)
              </label>
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="กรอกชื่อผู้ใช้งาน"
                className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400/40"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                รหัสผ่าน (Password)
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="กรอกรหัสผ่าน"
                  className="w-full h-11 pl-3.5 pr-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full h-11 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>{loading ? 'กำลังตรวจสอบสิทธิ์...' : 'เข้าสู่ระบบ'}</span>
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">ยังไม่มีบัญชีผู้ใช้งาน?</span>
              <button
                type="button"
                onClick={() => setPage('register')}
                className="font-semibold text-accent hover:underline cursor-pointer"
              >
                สมัครสมาชิกที่นี่
              </button>
            </div>
            <div className="flex items-start gap-2 rounded-xl bg-slate-100/80 dark:bg-slate-800/60 p-3.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-season-secondary shrink-0 mt-0.5" />
              <span>
                ระบบต้นแบบมีการเข้ารหัสรหัสผ่านและตรวจสอบสิทธิ์แยกบทบาท User / Admin อัตโนมัติ หากลืมรหัสผ่านสามารถแจ้งผู้ดูแลได้ในหน้าติดต่อและช่วยเหลือ
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register, setPage, settings } = useApp();
  const [form, setForm] = useState({
    fullName: '',
    username: '',
    email: '',
    phone: '',
    department: DEPARTMENTS[0],
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const strength = evaluatePasswordStrength(form.password);
  const todayLabel = new Date().toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await register(form);
      if (!res.ok) {
        setError(res.error ?? 'สมัครสมาชิกไม่สำเร็จ');
      } else {
        setSuccess(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 py-10 px-5 sm:px-8">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <button
            type="button"
            onClick={() => setPage('home')}
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>กลับหน้าแรก</span>
          </button>
          <div className="flex items-center gap-2 font-display font-bold text-base">
            <Wrench className="w-4 h-4 text-accent" />
            <span>{settings.siteName}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10">
          {success ? (
            <div className="text-center py-8 space-y-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <h1 className="font-display text-2xl font-bold">สมัครสมาชิกสำเร็จแล้ว</h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                บัญชีของคุณ ({form.username}) พร้อมใช้งานแล้ว สามารถเข้าสู่ระบบเพื่อเริ่มแจ้งซ่อมออนไลน์และติดตามสถานะได้ทันที
              </p>
              <button
                type="button"
                onClick={() => setPage('login')}
                className="mt-2 px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer transition-colors"
              >
                ไปยังหน้าเข้าสู่ระบบ
              </button>
            </div>
          ) : (
            <>
              <h1 className="font-display text-2xl font-bold tracking-tight">สมัครสมาชิกใหม่</h1>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                กรอกข้อมูลให้ครบถ้วนเพื่อเปิดบัญชีผู้ใช้งานทั่วไป · วันที่สมัคร: {todayLabel}
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-3.5 text-sm text-rose-700 dark:text-rose-300"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5">ชื่อ-นามสกุล *</label>
                    <input
                      type="text"
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      placeholder="เช่น สมหญิง ใจดี"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400/40"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">ชื่อผู้ใช้งาน (Username) *</label>
                    <input
                      type="text"
                      value={form.username}
                      onChange={(e) => setForm({ ...form, username: e.target.value })}
                      placeholder="อังกฤษ/ตัวเลข 3-32 ตัว"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400/40"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5">อีเมล *</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="name@company.com"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400/40"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">เบอร์โทรศัพท์ *</label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="0812345678"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-slate-400/40"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5">แผนกหรือหน่วยงาน *</label>
                  <select
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400/40"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5">รหัสผ่าน (Password) *</label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        placeholder="อย่างน้อย 6 ตัวอักษร"
                        className="w-full h-11 pl-3.5 pr-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400/40"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {form.password && (
                      <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              strength.score === 0
                                ? 'w-1/4 bg-rose-500'
                                : strength.score === 1
                                ? 'w-1/2 bg-amber-500'
                                : strength.score === 2
                                ? 'w-3/4 bg-sky-500'
                                : 'w-full bg-emerald-500'
                            }`}
                          />
                        </div>
                        <span className="shrink-0">{strength.label}</span>
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">ยืนยันรหัสผ่าน *</label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={form.confirmPassword}
                      onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                      placeholder="กรอกรหัสผ่านอีกครั้ง"
                      className="w-full h-11 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400/40"
                    />
                  </div>
                </div>

                <div className="pt-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-11 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{submitting ? 'กำลังบันทึกข้อมูล...' : 'ยืนยันการสมัครสมาชิก'}</span>
                  </button>
                </div>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 text-sm flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">มีบัญชีอยู่แล้ว?</span>
                <button
                  type="button"
                  onClick={() => setPage('login')}
                  className="font-semibold text-accent hover:underline cursor-pointer"
                >
                  เข้าสู่ระบบ
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
