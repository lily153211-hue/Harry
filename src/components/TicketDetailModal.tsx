import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Copy,
  MapPin,
  Phone,
  Printer,
  User as UserIcon,
  Wrench,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CATEGORY_LABELS,
  REPAIR_STATUS_META,
  REPAIR_STATUS_ORDER,
  URGENCY_META,
  type RepairStatus,
} from '../types';
import { formatThaiDateTime } from '../utils/format';

export function TicketDetailModal() {
  const {
    selectedTicketId,
    setSelectedTicketId,
    repairs,
    currentUser,
    technicians,
    adminUpdateTicket,
    cancelOwnRepair,
    settings,
    showToast,
  } = useApp();

  const ticket = repairs.find((r) => r.id === selectedTicketId) ?? null;
  const isAdmin = currentUser?.role === 'admin';

  const [status, setStatus] = useState<RepairStatus>('pending');
  const [technicianId, setTechnicianId] = useState<string>('');
  const [note, setNote] = useState('');
  const [repairResult, setRepairResult] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  useEffect(() => {
    if (ticket) {
      setStatus(ticket.status);
      setTechnicianId(ticket.technicianId ?? '');
      setRepairResult(ticket.repairResult ?? '');
      setNote('');
      setCancelReason('');
      setShowCancelConfirm(false);
    }
  }, [ticket]);

  if (!ticket) return null;

  const statusMeta = REPAIR_STATUS_META[ticket.status];
  const urgencyMeta = URGENCY_META[ticket.urgency];
  const canCancelOwn =
    !isAdmin &&
    currentUser?.id === ticket.reporterId &&
    (ticket.status === 'pending' || ticket.status === 'accepted');

  const handleAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = adminUpdateTicket(ticket.id, {
      status,
      technicianId,
      note,
      repairResult,
    });
    if (res.ok) {
      setNote('');
    }
  };

  const handleCancelSubmit = () => {
    const res = cancelOwnRepair(ticket.id, cancelReason);
    if (res.ok) {
      setShowCancelConfirm(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(ticket.ticketCode);
      showToast('success', `คัดลอกรหัส ${ticket.ticketCode} แล้ว`);
    } catch {
      showToast('info', `รหัสใบงาน: ${ticket.ticketCode}`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 print-reset"
      onClick={() => setSelectedTicketId(null)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ticket-modal-title"
        className="animate-fade-in-up w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl print-reset"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Formal Print-Only Header */}
        <div className="hidden print-only border-b-2 border-slate-900 pb-4 mb-5">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-xl font-bold text-slate-900">ใบแจ้งซ่อมอุปกรณ์ออนไลน์ ({settings.siteName})</h1>
              <p className="text-xs text-slate-600 mt-0.5">{settings.officeAddress}</p>
            </div>
            <div className="text-right text-xs">
              <div className="font-mono-tabular font-bold text-sm">{ticket.ticketCode}</div>
              <div>พิมพ์เมื่อ {formatThaiDateTime(new Date().toISOString())}</div>
            </div>
          </div>
        </div>

        {/* Interactive Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs no-print">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={handleCopyCode}
                title="คัดลอกรหัสใบงาน"
                className="inline-flex items-center gap-1 font-mono-tabular font-medium text-slate-800 dark:text-slate-200 hover:text-accent cursor-pointer"
              >
                <span>{ticket.ticketCode}</span>
                <Copy className="w-3 h-3" />
              </button>
              <span aria-hidden="true">·</span>
              <span className={`font-semibold ${statusMeta.colorClass}`}>{statusMeta.label}</span>
              <span aria-hidden="true">·</span>
              <span className={urgencyMeta.colorClass}>ความเร่งด่วน: {urgencyMeta.label}</span>
            </div>
            <h2
              id="ticket-modal-title"
              className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              {ticket.equipmentName}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">พิมพ์ใบแจ้งซ่อม</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedTicketId(null)}
              aria-label="ปิดหน้าต่าง"
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Core details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-2.5">
              <div className="flex items-start gap-2.5 text-slate-700 dark:text-slate-300">
                <UserIcon className="w-4 h-4 mt-0.5 text-slate-400 shrink-0" />
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">ผู้แจ้ง / แผนก</div>
                  <div className="font-medium">
                    {ticket.reporterName} · {ticket.department}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 text-slate-700 dark:text-slate-300">
                <Phone className="w-4 h-4 mt-0.5 text-slate-400 shrink-0" />
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">เบอร์ติดต่อ</div>
                  <div className="font-mono-tabular">{ticket.phone}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 text-slate-700 dark:text-slate-300">
                <Calendar className="w-4 h-4 mt-0.5 text-slate-400 shrink-0" />
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">วันที่แจ้งซ่อม</div>
                  <div className="tabular-nums">{formatThaiDateTime(ticket.createdAt)}</div>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-start gap-2.5 text-slate-700 dark:text-slate-300">
                <MapPin className="w-4 h-4 mt-0.5 text-slate-400 shrink-0" />
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">สถานที่ตั้งอุปกรณ์</div>
                  <div className="font-medium">{ticket.location}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 text-slate-700 dark:text-slate-300">
                <Wrench className="w-4 h-4 mt-0.5 text-slate-400 shrink-0" />
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">ประเภท / ช่างผู้รับผิดชอบ</div>
                  <div className="font-medium">
                    {CATEGORY_LABELS[ticket.category]} · {ticket.technicianName ?? 'ยังไม่มอบหมายช่าง'}
                  </div>
                </div>
              </div>
              {ticket.assetNumber && (
                <div className="text-slate-700 dark:text-slate-300 pl-6.5">
                  <div className="text-xs text-slate-500 dark:text-slate-400">หมายเลขครุภัณฑ์</div>
                  <div className="font-mono-tabular font-medium">{ticket.assetNumber}</div>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
              รายละเอียดปัญหา
            </h3>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
              {ticket.description}
            </p>
            {ticket.imageDataUrl && (
              <div className="mt-4">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">รูปภาพประกอบ</div>
                <img
                  src={ticket.imageDataUrl}
                  alt={`รูปภาพประกอบรายการ ${ticket.ticketCode}`}
                  referrerPolicy="no-referrer"
                  className="max-h-64 rounded-xl border border-slate-200 dark:border-slate-700 object-contain bg-slate-50 dark:bg-slate-800"
                />
              </div>
            )}
          </div>

          {/* Repair Result */}
          {ticket.repairResult && (
            <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4" />
                ผลการซ่อมแซม
              </div>
              <p className="mt-1.5 text-sm text-emerald-900 dark:text-emerald-100 leading-relaxed">
                {ticket.repairResult}
              </p>
            </div>
          )}

          {/* Admin action form */}
          {isAdmin && (
            <form
              onSubmit={handleAdminSubmit}
              className="no-print pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4"
            >
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                จัดการรายการแจ้งซ่อม (สำหรับผู้ดูแลระบบ)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                    เปลี่ยนสถานะการซ่อม
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as RepairStatus)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-400/40"
                  >
                    {REPAIR_STATUS_ORDER.map((st) => (
                      <option key={st} value={st}>
                        {REPAIR_STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                    มอบหมายช่างผู้รับผิดชอบ
                  </label>
                  <select
                    value={technicianId}
                    onChange={(e) => setTechnicianId(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-400/40"
                  >
                    <option value="">-- ยังไม่มอบหมายช่าง --</option>
                    {technicians.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.fullName} ({CATEGORY_LABELS[t.specialty]})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  บันทึกการดำเนินงาน (แจ้งเตือนให้ผู้แจ้งทราบ)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="เช่น รับเรื่องแล้ว ช่างกำลังเข้าตรวจสอบหน้างาน"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-400/40"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  ผลการซ่อม / สรุปการปิดงาน (ถ้ามี)
                </label>
                <textarea
                  rows={2}
                  value={repairResult}
                  onChange={(e) => setRepairResult(e.target.value)}
                  placeholder="บันทึกอะไหล่ที่เปลี่ยน วิธีแก้ไข และผลการทดสอบหลังซ่อม"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-400/40"
                />
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                {ticket.status === 'pending' && (
                  <button
                    type="button"
                    onClick={() =>
                      adminUpdateTicket(ticket.id, {
                        status: 'accepted',
                        technicianId,
                        note: note || 'รับเรื่องแจ้งซ่อมเรียบร้อยแล้ว',
                        repairResult,
                      })
                    }
                    className="px-4 py-2 rounded-lg border border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-sm font-medium hover:bg-sky-50 dark:hover:bg-sky-950/40 cursor-pointer transition-colors"
                  >
                    รับเรื่องทันที
                  </button>
                )}
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium cursor-pointer transition-colors"
                >
                  บันทึกการอัปเดต
                </button>
              </div>
            </form>
          )}

          {/* Cancel own repair */}
          {canCancelOwn && (
            <div className="no-print pt-4 border-t border-slate-200 dark:border-slate-800">
              {!showCancelConfirm ? (
                <button
                  type="button"
                  onClick={() => setShowCancelConfirm(true)}
                  className="text-sm font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  ยกเลิกรายการแจ้งซ่อมนี้
                </button>
              ) : (
                <div className="space-y-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/30 p-4">
                  <div className="text-sm font-medium text-rose-800 dark:text-rose-300">
                    ยืนยันการยกเลิกรายการ {ticket.ticketCode}
                  </div>
                  <input
                    type="text"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="ระบุเหตุผลที่ต้องการยกเลิก (ไม่บังคับ)"
                    className="w-full h-10 px-3 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 text-sm"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCancelSubmit}
                      className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium cursor-pointer"
                    >
                      ยืนยันการยกเลิก
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCancelConfirm(false)}
                      className="px-4 py-2 rounded-lg text-slate-600 dark:text-slate-300 text-sm hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      ย้อนกลับ
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Timeline history */}
          <div className="pt-5 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
              ประวัติการดำเนินงาน
            </h3>
            <ol className="space-y-3">
              {[...ticket.history].reverse().map((h) => (
                <li key={h.id} className="flex items-start gap-3 text-sm">
                  <span
                    className="mt-1.5 w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: REPAIR_STATUS_META[h.status].chartColor }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className={`font-semibold ${REPAIR_STATUS_META[h.status].colorClass}`}>
                        {REPAIR_STATUS_META[h.status].label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{h.actorName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatThaiDateTime(h.timestamp)}</span>
                    </div>
                    <p className="mt-0.5 text-slate-700 dark:text-slate-300">{h.note}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Formal Signature Row (Print Only) */}
          <div className="hidden print-only pt-10 grid grid-cols-2 gap-12 text-center text-xs text-slate-700">
            <div>
              <div className="border-b border-slate-400 h-10 mb-2" />
              <div>ลงชื่อผู้แจ้งซ่อม ({ticket.reporterName})</div>
            </div>
            <div>
              <div className="border-b border-slate-400 h-10 mb-2" />
              <div>ลงชื่อช่างผู้รับผิดชอบ ({ticket.technicianName ?? '........................'})</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
