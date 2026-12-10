import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  ClipboardList,
  Clock,
  MapPin,
  MessageSquareWarning,
  Phone,
  Send,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import type { ComplaintStatus, UserRole } from '../types';

export type AdminDashboardTab = 'tasks' | 'complaints' | 'users';

export interface AdminDashboardTask {
  id: number;
  car: string;
  license_plate?: string;
  date: string;
  cluster_id: number | null;
  customer: string;
  status: 'pending' | 'completed';
  has_complaint: boolean;
}

export interface AdminDashboardComplaint {
  id: number;
  customer: string;
  car: string;
  comment: string;
  status: ComplaintStatus;
  admin_response: string | null;
}

export interface AdminDashboardUser {
  id: number;
  name: string;
  role: UserRole;
  roleLabel: string;
  phone: string;
  cars: string[];
}

export interface RegisterWorkerInput {
  full_name: string;
  phone_number: string;
}

export interface UpdateComplaintInput {
  id: number;
  status: ComplaintStatus;
  admin_response: string;
}

interface AdminDashboardScreenProps {
  initialTab?: AdminDashboardTab;
  tasks?: AdminDashboardTask[];
  complaints?: AdminDashboardComplaint[];
  users?: AdminDashboardUser[];
  onRegisterWorker?: (input: RegisterWorkerInput) => boolean | Promise<boolean>;
  onUpdateComplaint?: (input: UpdateComplaintInput) => boolean | Promise<boolean>;
}

const DEFAULT_TASKS: AdminDashboardTask[] = [
  {
    id: 23,
    car: 'هيونداي فيرنا',
    date: '09-12-2026',
    cluster_id: 429664,
    customer: 'عميل اختبار',
    status: 'pending',
    has_complaint: false,
  },
  {
    id: 24,
    car: 'لانوس 2009',
    date: '09-12-2026',
    cluster_id: 751636,
    customer: 'صلاح',
    status: 'pending',
    has_complaint: false,
  },
];

const DEFAULT_USERS: AdminDashboardUser[] = [
  {
    id: 1,
    name: 'صلاح',
    role: 'admin',
    roleLabel: 'مشرف',
    phone: '+201550364683',
    cars: ['لانوس 2009', 'تيوتا'],
  },
  {
    id: 2,
    name: 'صلاح',
    role: 'admin',
    roleLabel: 'مشرف',
    phone: '+201515149075',
    cars: [],
  },
  {
    id: 3,
    name: 'عامل اختبار',
    role: 'worker',
    roleLabel: 'عامل غسيل',
    phone: '+201001234567',
    cars: [],
  },
  {
    id: 4,
    name: 'عميل اختبار',
    role: 'customer',
    roleLabel: 'عميل',
    phone: '+201009998877',
    cars: ['هيونداي فيرنا', 'Kia Cerato 2020'],
  },
];

const COMPLAINT_STATUS_META: Record<
  ComplaintStatus,
  { text: string; cls: string }
> = {
  open: {
    text: 'مفتوحة',
    cls: 'text-[#EF4444] bg-[#EF4444]/15 border-[#EF4444]/60',
  },
  in_progress: {
    text: 'قيد المعالجة',
    cls: 'text-[#F5D77F] bg-[#D4AF37]/15 border-[#D4AF37]/50',
  },
  resolved: {
    text: 'تمت المعالجة',
    cls: 'text-[#22C55E] bg-[#22C55E]/15 border-[#22C55E]/50',
  },
};

export function AdminDashboardScreen({
  initialTab = 'tasks',
  tasks = DEFAULT_TASKS,
  complaints = [],
  users = DEFAULT_USERS,
  onRegisterWorker = () => true,
  onUpdateComplaint = () => true,
}: AdminDashboardScreenProps) {
  const [activeTab, setActiveTab] = useState<AdminDashboardTab>(initialTab);
  const [workerName, setWorkerName] = useState('');
  const [workerPhone, setWorkerPhone] = useState('');
  const [replies, setReplies] = useState<Record<number, string>>({});
  const [complaintStatuses, setComplaintStatuses] = useState<Record<number, ComplaintStatus>>({});

  // النموذج يتمسح بس لما التسجيل ينجح فعلاً — لو تحقق الحاوية رفض
  // (رقم غلط مثلاً) الاسم والرقم يفضلوا مكتوبين عشان يتصلحوا.
  const handleWorkerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!workerName.trim() || !workerPhone.trim()) return;
    const ok = await onRegisterWorker({
      full_name: workerName.trim(),
      phone_number: workerPhone.trim(),
    });
    if (ok === false) return;
    setWorkerName('');
    setWorkerPhone('');
  };

  // شارة الحالة المحلية تتغير بس لما التحديث ينجح فعلاً عند السيرفر.
  const handleComplaintAction = async (complaintId: number, nextStatus: ComplaintStatus) => {
    const ok = await onUpdateComplaint({
      id: complaintId,
      status: nextStatus,
      admin_response: (replies[complaintId] || '').trim(),
    });
    if (ok === false) return;
    setComplaintStatuses((prev) => ({ ...prev, [complaintId]: nextStatus }));
  };

  return (
    <div
      dir="rtl"
      className="w-full max-w-[390px] flex flex-col gap-3"
      style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
    >
      {/* كارت تسجيل عامل غسيل جديد */}
      <section
        id="gw-admin-register"
        className="rounded-[16px] bg-gradient-to-b from-[#1C1C22] via-[#141418] to-[#111115] border border-[rgba(212,175,55,0.32)] p-4 shadow-[0_14px_28px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(245,215,127,0.22)]"
      >
        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[rgba(212,175,55,0.18)]">
          <h1 className="text-[18px] font-black text-[#D4AF37] flex items-center gap-2">
            <UserPlus className="w-5 h-5 shrink-0" />
            <span>تسجيل عامل غسيل جديد</span>
          </h1>
          <span className="rounded-[12px] px-2.5 py-1 text-[12px] font-bold text-[#F5D77F] bg-[#1C1C22] border border-[rgba(212,175,55,0.32)] inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>مشرف</span>
          </span>
        </div>

        <form onSubmit={handleWorkerSubmit} className="flex flex-col gap-3">
          <div className="rounded-[16px] bg-[#1C1C22] border border-[rgba(212,175,55,0.22)] p-3 flex flex-col gap-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-bold text-[#F7F4EB]">اسم العامل</span>
              <input
                type="text"
                value={workerName}
                onChange={(e) => setWorkerName(e.target.value)}
                placeholder="أحمد محمد محمود"
                required
                className="w-full rounded-[12px] bg-[#0B0B0D] text-[#F7F4EB] placeholder-[#B5AE9A]/60 text-[16px] font-bold px-3.5 py-2.5 border border-[rgba(212,175,55,0.32)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#D4AF37]"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-bold text-[#F7F4EB]">رقم الموبايل</span>
              <input
                type="tel"
                dir="ltr"
                value={workerPhone}
                onChange={(e) => setWorkerPhone(e.target.value)}
                placeholder="01001234567"
                required
                className="w-full rounded-[12px] bg-[#0B0B0D] text-[#F7F4EB] placeholder-[#B5AE9A]/60 text-[16px] font-bold px-3.5 py-2.5 text-left border border-[rgba(212,175,55,0.32)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#D4AF37]"
              />
            </label>
          </div>

          <button
            type="submit"
            className="w-full rounded-[12px] py-3 px-4 text-[16px] font-black text-[#0B0B0D] bg-gradient-to-b from-[#F5D77F] via-[#D4AF37] to-[#C9A227] border border-[#F5D77F]/60 shadow-[0_5px_0_#7A5E10,0_10px_20px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.55)] active:translate-y-[4px] active:bg-gradient-to-b active:from-[#C9A227] active:to-[#9E7C16] active:shadow-[0_1px_0_#7A5E10] transition-all cursor-pointer"
          >
            تسجيل العامل
          </button>
        </form>
      </section>

      {/* كارت التبويبات والبيانات */}
      <section
        id="gw-admin-tabs"
        className="rounded-[16px] bg-gradient-to-b from-[#1C1C22] via-[#141418] to-[#111115] border border-[rgba(212,175,55,0.32)] p-4 shadow-[0_14px_28px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(245,215,127,0.22)] flex flex-col gap-3"
      >
        <div role="tablist" className="grid grid-cols-3 gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'tasks'}
            onClick={() => setActiveTab('tasks')}
            className={`rounded-[12px] py-2 px-2 text-[12px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
              activeTab === 'tasks'
                ? 'text-[#0B0B0D] font-black bg-gradient-to-b from-[#F5D77F] via-[#D4AF37] to-[#C9A227] border border-[#F5D77F]/60 shadow-[0_4px_0_#7A5E10,inset_0_1px_0_rgba(255,255,255,0.55)] active:translate-y-[3px]'
                : 'text-[#F7F4EB] bg-[#141418] border border-[rgba(212,175,55,0.28)] shadow-[0_3px_0_#070709] active:translate-y-[2px]'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5 shrink-0" />
            <span>المهام [{tasks.length.toLocaleString('ar-EG')}]</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'complaints'}
            onClick={() => setActiveTab('complaints')}
            className={`rounded-[12px] py-2 px-2 text-[12px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
              activeTab === 'complaints'
                ? 'text-[#0B0B0D] font-black bg-gradient-to-b from-[#F5D77F] via-[#D4AF37] to-[#C9A227] border border-[#F5D77F]/60 shadow-[0_4px_0_#7A5E10,inset_0_1px_0_rgba(255,255,255,0.55)] active:translate-y-[3px]'
                : 'text-[#F7F4EB] bg-[#141418] border border-[rgba(212,175,55,0.28)] shadow-[0_3px_0_#070709] active:translate-y-[2px]'
            }`}
          >
            <MessageSquareWarning className="w-3.5 h-3.5 shrink-0" />
            <span dir="ltr">({complaints.length})</span>
            <span>الشكاوى</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'users'}
            onClick={() => setActiveTab('users')}
            className={`rounded-[12px] py-2 px-2 text-[12px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
              activeTab === 'users'
                ? 'text-[#0B0B0D] font-black bg-gradient-to-b from-[#F5D77F] via-[#D4AF37] to-[#C9A227] border border-[#F5D77F]/60 shadow-[0_4px_0_#7A5E10,inset_0_1px_0_rgba(255,255,255,0.55)] active:translate-y-[3px]'
                : 'text-[#F7F4EB] bg-[#141418] border border-[rgba(212,175,55,0.28)] shadow-[0_3px_0_#070709] active:translate-y-[2px]'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>المستخدمون</span>
          </button>
        </div>

        {/* تبويب المهام */}
        {activeTab === 'tasks' && (
          <div className="flex flex-col gap-3">
            {tasks.map((task) => {
              const isDone = task.status === 'completed';
              return (
                <article
                  key={task.id}
                  className="rounded-[16px] bg-[#1C1C22] border border-[rgba(212,175,55,0.28)] p-3.5 shadow-[0_8px_18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(245,215,127,0.14)] flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[16px] font-bold text-[#F7F4EB]">
                      مهمة <span className="text-[#D4AF37] font-black">#{task.id}</span> —{' '}
                      {task.car}
                    </h2>
                    <span
                      className={`shrink-0 rounded-[12px] px-2.5 py-1 text-[12px] font-bold border inline-flex items-center gap-1 ${
                        isDone
                          ? 'text-[#22C55E] bg-[#22C55E]/15 border-[#22C55E]/50'
                          : 'text-[#F5D77F] bg-[#D4AF37]/15 border-[#D4AF37]/50'
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      <span>{isDone ? 'مكتمل' : 'قيد الانتظار'}</span>
                    </span>
                  </div>

                  {task.has_complaint && (
                    <div className="rounded-[12px] bg-[#EF4444]/15 border border-[#EF4444]/60 px-2.5 py-1.5 text-[12px] font-bold text-[#FCA5A5] inline-flex items-center gap-1.5 w-fit">
                      <AlertTriangle className="w-3.5 h-3.5 text-[#EF4444]" />
                      <span>يوجد شكوى</span>
                    </div>
                  )}

                  <div className="rounded-[12px] bg-[#141418] border border-[rgba(212,175,55,0.16)] p-2.5 text-[13px] font-semibold text-[#B5AE9A] flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {task.license_plate && (
                        <span>
                          اللوحة:{' '}
                          <strong className="text-[#F7F4EB] font-bold">{task.license_plate}</strong>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 font-bold text-[#F5D77F]">
                        <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>النطاق: #{task.cluster_id}</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        العميل:{' '}
                        <strong className="text-[#F7F4EB] font-bold">{task.customer}</strong>
                      </span>
                      <span dir="ltr" className="font-bold text-[#F7F4EB]">
                        التاريخ: {task.date}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* تبويب الشكاوى */}
        {activeTab === 'complaints' && (
          <div className="flex flex-col gap-3">
            {complaints.length === 0 ? (
              <div className="rounded-[16px] bg-[#1C1C22] border border-dashed border-[rgba(212,175,55,0.32)] p-4 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
                <p className="text-[13px] font-semibold text-[#B5AE9A]">لا توجد شكاوى حالياً</p>
              </div>
            ) : (
              complaints.map((c) => {
                const stKey = complaintStatuses[c.id] || c.status || 'open';
                const stMeta = COMPLAINT_STATUS_META[stKey] || COMPLAINT_STATUS_META.open;
                return (
                  <article
                    key={c.id}
                    className="rounded-[16px] bg-[#1C1C22] border border-[rgba(212,175,55,0.3)] p-3.5 shadow-[0_8px_18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(245,215,127,0.14)] flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-[16px] font-bold text-[#F7F4EB]">
                        شكوى <span className="text-[#D4AF37] font-black">#{c.id}</span>
                      </h2>
                      <span
                        className={`shrink-0 rounded-[12px] px-2.5 py-1 text-[12px] font-bold border ${stMeta.cls}`}
                      >
                        {stMeta.text}
                      </span>
                    </div>

                    <div className="rounded-[12px] bg-[#141418] border border-[rgba(212,175,55,0.16)] p-2.5 text-[13px] font-semibold text-[#B5AE9A] flex flex-col gap-1">
                      <div>
                        العميل: <strong className="text-[#F7F4EB] font-bold">{c.customer}</strong>
                      </div>
                      <div>
                        العربية: <strong className="text-[#F5D77F] font-bold">{c.car}</strong>
                      </div>
                      <p className="text-[#F7F4EB] font-semibold pt-1 border-t border-[rgba(212,175,55,0.12)]">
                        {c.comment}
                      </p>
                    </div>

                    <textarea
                      rows={2}
                      value={replies[c.id] ?? c.admin_response ?? ''}
                      onChange={(e) =>
                        setReplies((prev) => ({ ...prev, [c.id]: e.target.value }))
                      }
                      placeholder="اكتب رد الإدارة…"
                      className="w-full rounded-[12px] bg-[#0B0B0D] text-[#F7F4EB] placeholder-[#B5AE9A]/60 text-[13px] font-semibold p-2.5 border border-[rgba(212,175,55,0.32)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#D4AF37]"
                    />

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleComplaintAction(c.id, 'in_progress')}
                        className="rounded-[12px] py-2.5 px-3 text-[13px] font-bold text-[#F5D77F] bg-gradient-to-b from-[#1C1C22] to-[#141418] border border-[rgba(212,175,55,0.35)] shadow-[0_4px_0_#070709,inset_0_1px_0_rgba(255,255,255,0.08)] active:translate-y-[3px] active:bg-[#141418] active:shadow-[0_1px_0_#070709] transition-all inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>قيد المعالجة</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleComplaintAction(c.id, 'resolved')}
                        className="rounded-[12px] py-2.5 px-3 text-[13px] font-black text-[#0B0B0D] bg-gradient-to-b from-[#F5D77F] via-[#D4AF37] to-[#C9A227] border border-[#F5D77F]/60 shadow-[0_4px_0_#7A5E10,inset_0_1px_0_rgba(255,255,255,0.55)] active:translate-y-[3px] active:bg-gradient-to-b active:from-[#C9A227] active:to-[#9E7C16] active:shadow-[0_1px_0_#7A5E10] transition-all inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>حلّ الشكوى</span>
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        )}

        {/* تبويب المستخدمون */}
        {activeTab === 'users' && (
          <div className="flex flex-col gap-3">
            {users.map((u) => {
              const isAdmin = u.role === 'admin';
              const isWorker = u.role === 'worker';
              const badgeCls = isAdmin
                ? 'text-[#F5D77F] bg-[#D4AF37]/15 border-[#D4AF37]/50'
                : isWorker
                  ? 'text-[#22C55E] bg-[#22C55E]/15 border-[#22C55E]/50'
                  : 'text-[#F7F4EB] bg-[#141418] border-[rgba(212,175,55,0.32)]';

              return (
                <article
                  key={u.id}
                  className="rounded-[16px] bg-[#1C1C22] border border-[rgba(212,175,55,0.28)] p-3.5 shadow-[0_8px_18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(245,215,127,0.14)] flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[16px] font-bold text-[#F7F4EB]">{u.name}</h2>
                    <span
                      className={`shrink-0 rounded-[12px] px-2.5 py-1 text-[12px] font-bold border ${badgeCls}`}
                    >
                      {u.roleLabel}
                    </span>
                  </div>

                  <div
                    dir="ltr"
                    className="text-[13px] font-bold text-[#B5AE9A] flex items-center justify-end gap-1.5"
                  >
                    <span>{u.phone}</span>
                    <Phone className="w-3.5 h-3.5 text-[#D4AF37]" />
                  </div>

                  {u.cars && u.cars.length > 0 && (
                    <div className="rounded-[12px] bg-[#141418] border border-[rgba(212,175,55,0.16)] p-2.5 text-[13px] font-semibold text-[#F7F4EB] flex items-start gap-1.5">
                      <Car className="w-4 h-4 shrink-0 text-[#D4AF37] mt-0.5" />
                      <span>{u.cars.join('، ')}</span>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default AdminDashboardScreen;
