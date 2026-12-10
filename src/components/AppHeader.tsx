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
        {/* الصف العلوي: شارة الدور + الاسم | زر الخروج */}
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-[rgba(212,175,55,0.18)]">
          <div className="min-w-0 flex flex-col items-start gap-1.5">
            <span className="shrink-0 rounded-[12px] px-3 py-1.5 text-[12px] font-bold text-[#F5D77F] bg-[#1C1C22] border border-[rgba(212,175,55,0.32)] shadow-[inset_0_1px_0_rgba(245,215,127,0.18)] inline-flex items-center gap-1.5">
              <RoleIcon className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{roleInfo.text}</span>
            </span>
            <div className="text-[16px] font-bold text-[#F7F4EB] truncate max-w-[220px]">
              {userName}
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

        {/* الشعار في المنتصف: علامة الماسة الجديدة + اسم التطبيق */}
        <div className="pt-3 flex flex-col items-center gap-1 text-center">
          <img
            src="/gold-wash-logo-mark.png"
            alt="Gold Wash"
            className="w-12 h-12 rounded-[12px] object-cover"
          />
          <h1 className="text-[20px] font-black leading-tight text-[#D4AF37]">Gold Wash</h1>
          <p className="text-[13px] font-normal leading-snug text-[#B5AE9A]">
            غسيل سيارات متنقل
          </p>
        </div>
      </header>
    </div>
  );
}
