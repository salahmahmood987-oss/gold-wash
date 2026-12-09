import { ArrowDown, Clock, Sparkles } from 'lucide-react';

type UpdateModalProps = {
  version?: string;
  notes?: string;
  onUpdateNow?: () => void;
  onLater?: () => void;
};

export default function UpdateModal({
  version = 'v2.5.0',
  notes = 'تصميم جديد كامل وهيكلة جديدة',
  onUpdateNow = () => {},
  onLater = () => {},
}: UpdateModalProps) {
  return (
    <div
      dir="rtl"
      className="w-full max-w-[390px] rounded-[16px] bg-[#0B0B0D]/90 border border-[rgba(212,175,55,0.25)] p-4 shadow-[0_20px_45px_rgba(0,0,0,0.9)]"
      style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
    >
      <div className="rounded-[16px] bg-gradient-to-b from-[#1C1C22] via-[#141418] to-[#111115] border border-[rgba(212,175,55,0.32)] p-4 shadow-[0_14px_28px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(245,215,127,0.24)] flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-[12px] px-2.5 py-1 text-[12px] font-bold text-[#F5D77F] bg-[#1C1C22] border border-[rgba(212,175,55,0.32)] inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Gold Wash</span>
          </span>
          <span className="rounded-[12px] px-2.5 py-1 text-[12px] font-bold text-[#22C55E] bg-[#22C55E]/15 border border-[#22C55E]/40">
            اختياري
          </span>
        </div>

        <h2 className="text-[20px] font-black text-[#D4AF37] leading-snug">
          ⬆️ يوجد تحديث جديد ({version})
        </h2>

        <div className="rounded-[16px] bg-[#1C1C22] border border-[rgba(212,175,55,0.22)] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          <div className="text-[16px] font-bold text-[#F7F4EB]">{notes}</div>
        </div>

        <div className="rounded-[16px] bg-[#1C1C22] border border-[rgba(212,175,55,0.2)] p-3 flex items-start gap-2 text-[13px] font-semibold text-[#B5AE9A] leading-relaxed">
          <Clock className="w-4 h-4 shrink-0 text-[#D4AF37] mt-0.5" />
          <span>لو دوست «بعدين» التنبيه هيظهر تاني بعد 4 فتحات</span>
        </div>

        <div className="flex flex-col gap-3 pt-1">
          <button
            type="button"
            onClick={onUpdateNow}
            className="w-full rounded-[12px] py-3 px-4 text-[16px] font-black text-[#0B0B0D] bg-gradient-to-b from-[#F5D77F] via-[#D4AF37] to-[#C9A227] border border-[#F5D77F]/60 shadow-[0_5px_0_#7A5E10,0_10px_20px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.55)] active:translate-y-[4px] active:bg-gradient-to-b active:from-[#C9A227] active:to-[#9E7C16] active:shadow-[0_1px_0_#7A5E10,0_4px_10px_rgba(0,0,0,0.8),inset_0_2px_6px_rgba(0,0,0,0.45)] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>حدّث الآن</span>
            <ArrowDown className="w-4 h-4 text-[#0B0B0D]" />
          </button>

          <button
            type="button"
            onClick={onLater}
            className="w-full rounded-[12px] py-2.5 px-4 text-[13px] font-bold text-[#F7F4EB] bg-transparent border border-[rgba(212,175,55,0.32)] shadow-[0_4px_0_#070709,inset_0_1px_0_rgba(255,255,255,0.06)] active:translate-y-[3px] active:bg-[#141418] active:shadow-[0_1px_0_#070709,inset_0_2px_5px_rgba(0,0,0,0.75)] transition-all cursor-pointer"
          >
            بعدين
          </button>
        </div>
      </div>
    </div>
  );
}
