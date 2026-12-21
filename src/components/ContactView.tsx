import { useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  Clock,
  HelpCircle,
  Mail,
  MapPin,
  Phone,
  Send,
  Wrench,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { INITIAL_FAQS } from '../services/seedData';

const QUICK_FIXES = [
  {
    title: 'อินเทอร์เน็ต / Wi-Fi ใช้งานไม่ได้',
    desc: 'ลองปิด-เปิด Wi-Fi บนเครื่อง 10 วินาที หรือตรวจสอบสาย LAN ว่าหลวมหรือไม่ หากยังใช้งานไม่ได้ให้แจ้งซ่อมพร้อมระบุชั้นและโซนที่นั่ง',
  },
  {
    title: 'เครื่องพิมพ์ไม่ยอมพิมพ์เอกสาร',
    desc: 'ตรวจสอบว่ามีกระดาษติดหรือไม่ ไฟสถานะหน้าเครื่องปกติหรือไม่ และเลือกชื่อเครื่องพิมพ์ถูกต้องก่อนส่งพิมพ์ซ้ำ',
  },
  {
    title: 'หน้าเว็บอัปโหลดรูปภาพไม่ผ่าน',
    desc: 'ตรวจสอบว่าไฟล์เป็น .jpg, .png หรือ .webp และขนาดไฟล์ไม่เกิน 2 MB หากใหญ่เกินให้ย่อขนาดภาพก่อนแนบ',
  },
];

export function ContactView({ embedded = false }: { embedded?: boolean }) {
  const { setPage, settings, currentUser, sendContactMessage } = useApp();
  const [form, setForm] = useState({
    senderName: currentUser?.fullName ?? '',
    email: currentUser?.email ?? '',
    phone: currentUser?.phone ?? '',
    topic: 'สอบถามการใช้งานทั่วไป',
    message: '',
  });
  const [error, setError] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string>(INITIAL_FAQS[0].id);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = sendContactMessage(form);
    if (!res.ok) {
      setError(res.error ?? 'ส่งข้อความไม่สำเร็จ');
      return;
    }
    setForm((prev) => ({ ...prev, message: '' }));
  };

  const content = (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          ติดต่อผู้ดูแลระบบและช่วยเหลือ
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          แจ้งปัญหาการใช้งานเว็บไซต์ สอบถามสถานะงานซ่อม หรือค้นหาคำตอบจากคำถามที่พบบ่อย
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Contact Channels */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold">ช่องทางติดต่อ</h2>
          <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-accent mt-1 shrink-0" />
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">อีเมล</div>
                <div>{settings.contactEmail}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-accent mt-1 shrink-0" />
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">โทรศัพท์</div>
                <div className="font-mono-tabular">{settings.contactPhone}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-accent mt-1 shrink-0" />
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">สถานที่ติดต่อ</div>
                <div>{settings.officeAddress}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-accent mt-1 shrink-0" />
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">เวลาทำการ</div>
                <div>{settings.workingHours}</div>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="text-sm font-semibold">วิธีแก้ไขปัญหาเบื้องต้น</h3>
            {QUICK_FIXES.map((fix) => (
              <div key={fix.title} className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                <div className="font-medium text-slate-900 dark:text-slate-200">{fix.title}</div>
                <p className="mt-0.5">{fix.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Contact Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold">ส่งข้อความ / แจ้งปัญหาเว็บไซต์</h2>

          {error && (
            <div className="rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">ชื่อผู้ติดต่อ *</label>
              <input
                type="text"
                value={form.senderName}
                onChange={(e) => setForm({ ...form, senderName: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">เบอร์โทรศัพท์</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">อีเมลติดต่อกลับ *</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">หัวข้อที่ติดต่อ *</label>
              <select
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="สอบถามการใช้งานทั่วไป">สอบถามการใช้งานทั่วไป</option>
                <option value="ติดตามงานซ่อมเร่งด่วน">ติดตามงานซ่อมเร่งด่วน</option>
                <option value="ลืมรหัสผ่าน / ปัญหาบัญชี">ลืมรหัสผ่าน / ปัญหาบัญชี</option>
                <option value="แจ้งปัญหาการใช้งานเว็บไซต์">แจ้งปัญหาการใช้งานเว็บไซต์</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">รายละเอียดข้อความ *</label>
            <textarea
              rows={5}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="พิมพ์คำถามหรือรายละเอียดปัญหาที่พบ..."
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>ส่งข้อความถึงผู้ดูแลระบบ</span>
          </button>
        </form>
      </div>

      {/* FAQ Section */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex items-center gap-2 mb-4">
          <HelpCircle className="w-5 h-5 text-accent" />
          <h2 className="font-display text-lg font-semibold">คำถามที่พบบ่อย (FAQ)</h2>
        </div>
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {INITIAL_FAQS.map((faq) => {
            const isOpen = openFaqId === faq.id;
            return (
              <div key={faq.id} className="py-3.5">
                <button
                  type="button"
                  onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                  className="w-full flex items-center justify-between gap-4 text-left text-sm font-medium text-slate-900 dark:text-slate-100 cursor-pointer"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed pr-6">
                    {faq.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  if (embedded) return content;

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0B1120]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => setPage('home')}
            className="flex items-center gap-2 font-display font-bold text-lg whitespace-nowrap cursor-pointer"
          >
            <Wrench className="w-5 h-5 text-accent" />
            <span>{settings.siteName}</span>
          </button>
          <button
            type="button"
            onClick={() => setPage('home')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>กลับหน้าแรก</span>
          </button>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-5 sm:px-8 py-10">{content}</main>
    </div>
  );
}
