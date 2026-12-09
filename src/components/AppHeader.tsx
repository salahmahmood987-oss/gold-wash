import { LogOut, ShieldCheck, User, Wrench } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { UserRole } from '../types';

const ROLE_LABELS: Record<UserRole, { text: string; Icon: LucideIcon }> = {
  customer: { text: 'عميل', Icon: User },
  worker: { text: 'عامل غسيل', Icon: Wrench },
  admin: { text: 'مشرف', Icon: ShieldCheck },
};

type AppHeaderProps = {
  userName?: string;
  userRole?: UserRole;
  userPhone?: string;
  onLogout?: () => void;
};

export default function AppHeader({
  userName = 'صلاح',
  userRole = 'admin',
  userPhone = '+201550364683',
  onLogout = () => {},
}: AppHeaderProps) {
  const roleInfo = ROLE_LABELS[userRole] || ROLE_LABELS.customer;
  const RoleIcon = roleInfo.Icon;

  return (
    <div
      dir="rtl"
      className="w-full max-w-[390px] h-fit"
      style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
    >
      <header className="rounded-[16px] bg-gradient-to-b from-[#1C1C22] to-[#141418] border border-[rgba(212,175,55,0.32)] p-4 shadow-[0_12px_24px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(245,215,127,0.22)]">
        {/* الصف العلوي: الشعار + اسم التطبيق + زر الخروج */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[rgba(212,175,55,0.18)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-11 h-11 shrink-0 rounded-[12px] bg-[#0B0B0D] border border-[rgba(212,175,55,0.45)] flex items-center justify-center shadow-[0_4px_10px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(245,215,127,0.25)]">
              <svg
                viewBox="0 0 40 40"
                className="w-7 h-7"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M7 24h26l-2.2-6.5a2.5 2.5 0 0 0-2.4-1.7H11.6a2.5 2.5 0 0 0-2.4 1.7L7 24Z"
                  stroke="#D4AF37"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M5 24h30v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5Z"
                  fill="#141418"
                  stroke="#D4AF37"
                  strokeWidth="2.2"
                />
                <circle cx="11.5" cy="31" r="2.6" fill="#0B0B0D" stroke="#F5D77F" strokeWidth="2" />
                <circle cx="28.5" cy="31" r="2.6" fill="#0B0B0D" stroke="#F5D77F" strokeWidth="2" />
                <path
                  d="M29 7l1.1 2.9L33 11l-2.9 1.1L29 15l-1.1-2.9L25 11l2.9-1.1L29 7Z"
                  fill="#F5D77F"
                />
              </svg>
            </div>
            <div className="min-w-0">
              <h1 className="text-[20px] font-black leading-tight text-[#D4AF37] whitespace-nowrap">
                Gold Wash
              </h1>
              <p className="text-[13px] font-normal leading-snug text-[#B5AE9A] truncate">
                غسيل سيارات متنقل
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="shrink-0 rounded-[12px] px-3 py-2 text-[13px] font-bold text-[#F7F4EB] bg-gradient-to-b from-[#1C1C22] to-[#141418] border border-[rgba(212,175,55,0.32)] shadow-[0_4px_0_#070709,0_6px_12px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)] active:translate-y-[3px] active:bg-[#141418] active:shadow-[0_1px_0_#070709,inset_0_2px_4px_rgba(0,0,0,0.7)] transition-all inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-[#D4AF37]" />
            <span>خروج</span>
          </button>
        </div>

        {/* الصف السفلي: بيانات المستخدم + شارة الدور */}
        <div className="pt-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[16px] font-bold text-[#F7F4EB] truncate">{userName}</div>
            <div dir="ltr" className="text-[13px] font-semibold text-[#B5AE9A] text-right">
              {userPhone}
            </div>
          </div>

          <span className="shrink-0 rounded-[12px] px-3 py-1.5 text-[12px] font-bold text-[#F5D77F] bg-[#1C1C22] border border-[rgba(212,175,55,0.32)] shadow-[inset_0_1px_0_rgba(245,215,127,0.18)] inline-flex items-center gap-1.5">
            <RoleIcon className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>{roleInfo.text}</span>
          </span>
        </div>
      </header>
    </div>
  );
}
