import { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  KeyRound,
  Shield,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ASSETS } from '../types';

interface Chapter {
  num: number;
  title: string;
  subtitle: string;
  icon: typeof BookOpen;
  points: string[];
  tip: string;
  image?: string;
}

const CHAPTERS: Chapter[] = [
  {
    num: 1,
    title: 'แนะนำเว็บไซต์',
    subtitle: 'เว็บไซต์นี้ใช้ทำอะไรและโครงสร้างเมนูหลัก',
    icon: BookOpen,
    image: ASSETS.tutorialDesk,
    points: [
      'Harry แจ้งซ่อมคอมพิวเตอร์ออนไลน์ คือระบบแจ้งซ่อมออนไลน์ที่ช่วยบันทึกอาการเสียของอุปกรณ์คอมพิวเตอร์ เครือข่าย เครื่องพิมพ์ ไฟฟ้า แอร์ และอาคารสถานที่ไว้ในที่เดียว',
      'ลดความล่าช้าและปัญหาข้อมูลตกหล่นจากการแจ้งซ่อมผ่านแชทหรือกระดาษ พร้อมแสดงประวัติการดำเนินงานทุกขั้นตอน',
      'แบ่งเมนูใช้งานชัดเจนเป็น 2 ฝั่ง คือ พื้นที่ผู้ใช้งานทั่วไป (แจ้งซ่อม ติดตามสถานะ ดูประวัติ แก้ไขโปรไฟล์) และพื้นที่ผู้ดูแลระบบ (รับเรื่อง มอบหมายช่าง รายงานสถิติ)',
    ],
    tip: 'คุณสามารถสลับธีมเทศกาล Christmas และ Summer Festival รวมถึงโหมดสว่าง/โหมดมืดได้ตลอดเวลา',
  },
  {
    num: 2,
    title: 'วิธีสมัครสมาชิก',
    subtitle: 'ขั้นตอนการลงทะเบียนและตั้งรหัสผ่านที่ปลอดภัย',
    icon: UserPlus,
    points: [
      'กดปุ่ม "สมัครสมาชิกใช้งาน" จากหน้าแรกหรือลิงก์สมัครสมาชิกในหน้าเข้าสู่ระบบ',
      'กรอกชื่อ-นามสกุล, ชื่อผู้ใช้งาน (Username ภาษาอังกฤษ/ตัวเลข 3–32 ตัว), อีเมล, เบอร์โทรศัพท์ และเลือกแผนกของคุณ',
      'ตั้งรหัสผ่านความยาวอย่างน้อย 6 ตัวอักษร แนะนำให้ผสมตัวอักษรพิมพ์ใหญ่ พิมพ์เล็ก ตัวเลข และสัญลักษณ์ เพื่อความปลอดภัยที่สูงขึ้น',
      'ระบบจะตรวจสอบ Username ซ้ำ รูปแบบอีเมล และความตรงกันของรหัสผ่านให้อัตโนมัติก่อนบันทึก',
    ],
    tip: 'สมาชิกใหม่จะได้รับสิทธิ์ผู้ใช้งานทั่วไป (User) โดยอัตโนมัติ และไม่สามารถแก้ไขสิทธิ์ของตนเองได้',
  },
  {
    num: 3,
    title: 'วิธีเข้าสู่ระบบ',
    subtitle: 'การลงชื่อเข้าใช้และแนวทางเมื่อลืมรหัสผ่าน',
    icon: KeyRound,
    points: [
      'ไปที่หน้า "เข้าสู่ระบบ" แล้วกรอก Username และ Password ที่ลงทะเบียนไว้',
      'ระบบจะตรวจสอบรหัสผ่านที่เข้ารหัสไว้และพาไปยังหน้า Dashboard ตามสิทธิ์บัญชีของคุณโดยอัตโนมัติ',
      'หากไม่ได้ใช้งานต่อเนื่องเกิน 30 นาที ระบบจะออกจากระบบอัตโนมัติ (Session Timeout) เพื่อป้องกันผู้อื่นเข้าถึงบัญชี',
      'กรณีลืมรหัสผ่าน ให้ติดต่อผู้ดูแลระบบผ่านหน้าติดต่อและช่วยเหลือเพื่อขอรีเซ็ตรหัสผ่านใหม่',
    ],
    tip: 'หลังใช้งานบนเครื่องคอมพิวเตอร์ส่วนกลาง ควรคลิกปุ่ม "ออกจากระบบ" ทุกครั้ง',
  },
  {
    num: 4,
    title: 'วิธีแจ้งซ่อมออนไลน์',
    subtitle: 'การกรอกข้อมูลอุปกรณ์และการแนบรูปภาพประกอบ',
    icon: ClipboardList,
    image: ASSETS.teamSupport,
    points: [
      'เข้าเมนู "แจ้งซ่อมออนไลน์" ข้อมูลชื่อผู้แจ้ง แผนก และเบอร์โทรศัพท์จะถูกดึงจากโปรไฟล์ของคุณให้โดยอัตโนมัติ',
      'เลือกประเภทอุปกรณ์ ระบุชื่อรุ่น หมายเลขครุภัณฑ์ (ถ้ามี) และสถานที่ตั้งอย่างชัดเจน เช่น อาคาร A ชั้น 3 ห้อง 302',
      'อธิบายอาการเสียและเลือกระดับความเร่งด่วน (ต่ำ / ปานกลาง / สูง / วิกฤต) เพื่อให้ทีมช่างจัดลำดับความสำคัญได้ถูกต้อง',
      'แนบรูปภาพประกอบชนิด JPG, PNG หรือ WebP ขนาดไม่เกิน 2 MB ระบบจะตรวจสอบชนิดไฟล์จริงก่อนบันทึก',
    ],
    tip: 'เมื่อกดส่งรายการแล้ว คุณจะได้รับรหัสติดตามงาน เช่น RP-2026-0008 ทันที และผู้ดูแลจะได้รับการแจ้งเตือนอัตโนมัติ',
  },
  {
    num: 5,
    title: 'วิธีติดตามสถานะ',
    subtitle: 'ความหมายของแต่ละสถานะทั้ง 6 ระดับ',
    icon: Activity,
    points: [
      'รอรับเรื่อง: ระบบบันทึกรายการแล้ว รอผู้ดูแลตรวจสอบและรับงาน',
      'รับเรื่องแล้ว: ผู้ดูแลตรวจสอบแล้วและกำลังจัดสรรช่างผู้รับผิดชอบ',
      'กำลังดำเนินการ: ช่างกำลังตรวจเช็กและลงมือซ่อมแซมอุปกรณ์',
      'รออะไหล่: ตรวจพบว่าต้องเบิกหรือสั่งซื้ออะไหล่เพิ่มเติมก่อนปิดงาน',
      'ซ่อมเสร็จแล้ว: แก้ไขและทดสอบเรียบร้อย สามารถเปิดอ่านสรุปผลการซ่อมได้',
      'ยกเลิก: รายการถูกยกเลิกโดยผู้แจ้งหรือผู้ดูแลพร้อมเหตุผลประกอบ',
    ],
    tip: 'คุณสามารถตรวจสอบการแจ้งเตือนใหม่ได้จากไอคอนกระดิ่งมุมขวาบนของหน้าแดชบอร์ด',
  },
  {
    num: 6,
    title: 'สำหรับผู้ดูแลระบบ (Admin)',
    subtitle: 'การรับงาน มอบหมายช่าง เปลี่ยนสถานะ และรายงาน',
    icon: Shield,
    points: [
      'เปิดเมนู "จัดการรายการแจ้งซ่อม" เพื่อดูคำร้องทั้งหมด เปิดดูรูปภาพ กดรับเรื่องทันที หรือเปลี่ยนสถานะและมอบหมายช่างผู้เชี่ยวชาญ',
      'บันทึกข้อความดำเนินงานและสรุปผลการซ่อมได้ทุกขั้นตอน ระบบจะแจ้งเตือนกลับไปยังผู้แจ้งทันที',
      'จัดการสมาชิก (แก้ไขข้อมูล ระงับบัญชี กำหนดสิทธิ์) และจัดการรายชื่อช่างซ่อมได้จากเมนูด้านซ้าย',
      'ตรวจสอบสถิติ กราฟผลงานช่าง และพิมพ์รายงานได้จากเมนู "รายงานและสถิติ" รวมถึงเปลี่ยนธีมเทศกาลหลักใน "จัดการเว็บไซต์"',
    ],
    tip: 'ทุกการเข้าสู่ระบบและการแก้ไขข้อมูลสำคัญจะถูกบันทึกไว้ในหน้า "ประวัติการใช้งานระบบ (Activity Logs)"',
  },
];

export function TutorialView({ embedded = false }: { embedded?: boolean }) {
  const { setPage, settings } = useApp();
  const [stepIndex, setStepIndex] = useState(0);
  const current = CHAPTERS[stepIndex];
  const Icon = current.icon;
  const progressPct = Math.round(((stepIndex + 1) / CHAPTERS.length) * 100);

  const content = (
    <div className="space-y-6">
      {/* Header + progress bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-accent mb-1">คู่มือการใช้งานระบบ 6 บทเรียน</div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              บทที่ {current.num}: {current.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{current.subtitle}</p>
          </div>
          <div className="text-sm font-medium text-slate-600 dark:text-slate-400 tabular-nums">
            ความคืบหน้า {progressPct}% ({stepIndex + 1}/{CHAPTERS.length})
          </div>
        </div>
        <div className="mt-4 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-accent transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Chapter switcher tabs */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {CHAPTERS.map((ch, idx) => (
            <button
              key={ch.num}
              type="button"
              onClick={() => setStepIndex(idx)}
              className={`px-3 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                idx === stepIndex
                  ? 'bg-accent text-white font-semibold'
                  : idx < stepIndex
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  : 'bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <div className="tabular-nums">บทที่ {ch.num}</div>
              <div className="truncate mt-0.5">{ch.title}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Active chapter body */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className={`grid grid-cols-1 ${current.image ? 'lg:grid-cols-5' : ''}`}>
          <div className={`p-6 sm:p-8 space-y-5 ${current.image ? 'lg:col-span-3' : ''}`}>
            <div className="w-11 h-11 rounded-xl bg-accent-soft flex items-center justify-center text-accent">
              <Icon className="w-5 h-5" />
            </div>

            <ul className="space-y-3.5">
              {current.points.map((pt, i) => (
                <li key={i} className="flex items-start gap-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-season-secondary shrink-0 mt-1" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 p-4 text-sm text-slate-700 dark:text-slate-300">
              <span className="font-semibold text-accent">คำแนะนำ: </span>
              {current.tip}
            </div>
          </div>

          {current.image && (
            <div className="lg:col-span-2 min-h-[240px] bg-slate-100 dark:bg-slate-800">
              <img
                src={current.image}
                alt={`ภาพประกอบ${current.title}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>

        {/* Navigation buttons */}
        <div className="flex items-center justify-between gap-4 px-6 sm:px-8 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>ย้อนกลับ</span>
          </button>

          {stepIndex < CHAPTERS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStepIndex((prev) => Math.min(CHAPTERS.length - 1, prev + 1))}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium cursor-pointer transition-colors"
            >
              <span>บทถัดไป</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setPage('home')}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium cursor-pointer transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>เรียนจบครบทั้ง 6 บทแล้ว</span>
            </button>
          )}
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
