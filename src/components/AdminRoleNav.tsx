import { Car, ShieldCheck, Wrench } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type AdminRoleView = 'customer' | 'worker' | 'admin';

interface RoleViewOption {
  key: AdminRoleView;
  label: string;
  Icon: LucideIcon;
}

const ROLE_VIEWS: RoleViewOption[] = [
  { key: 'customer', label: 'واجهة عميل', Icon: Car },
  { key: 'worker', label: 'واجهة عامل', Icon: Wrench },
  { key: 'admin', label: 'لوحة المشرف', Icon: ShieldCheck },
];

interface AdminRoleNavProps {
  activeView?: AdminRoleView;
  onSelectView?: (view: AdminRoleView) => void;
}

export function AdminRoleNav({ activeView = 'admin', onSelectView = () => {} }: AdminRoleNavProps) {
  return (
    <div
      dir="rtl"
      className="w-full max-w-[390px] h-fit"
      style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
    >
      <h2 className="text-[18px] font-black text-[#F7F4EB] text-center mb-2">
        شريط تبديل الأدوار
      </h2>
      <nav
        aria-label="تبديل واجهة المشرف"
        className="rounded-[16px] bg-gradient-to-b from-[#1C1C22] to-[#141418] border border-[rgba(212,175,55,0.32)] p-1.5 shadow-[0_10px_22px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(245,215,127,0.2)] grid grid-cols-3 gap-1.5"
      >
        {ROLE_VIEWS.map(({ key, label, Icon }) => {
          const isActive = activeView === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectView(key)}
              aria-pressed={isActive}
              className={`rounded-[12px] py-2 px-1.5 text-[12px] leading-tight whitespace-nowrap flex items-center justify-center gap-1 transition-all cursor-pointer ${
                isActive
                  ? 'text-[#0B0B0D] font-black bg-gradient-to-b from-[#F5D77F] via-[#D4AF37] to-[#C9A227] border border-[#F5D77F]/60 shadow-[0_4px_0_#7A5E10,0_8px_16px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.55)] active:translate-y-[3px]'
                  : 'text-[#F7F4EB] font-bold bg-transparent border border-[rgba(212,175,55,0.25)] shadow-[0_3px_0_#070709,inset_0_1px_0_rgba(255,255,255,0.06)] active:translate-y-[2px] active:bg-[#141418]'
              }`}
            >
              <Icon
                className={`w-3.5 h-3.5 shrink-0 ${
                  isActive ? 'text-[#0B0B0D]' : 'text-[#D4AF37]'
                }`}
              />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
      <p className="text-[13px] font-semibold text-[#B5AE9A] text-center mt-2">
        تبديل واجهة العرض الحالية
      </p>
    </div>
  );
}

export default AdminRoleNav;
