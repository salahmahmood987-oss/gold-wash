import { useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { ArrowRight, CheckCircle2, Info } from 'lucide-react';

type AuthOtpScreenProps = {
  phone?: string;
  onVerify?: (code: string) => void;
  onChangePhone?: () => void;
};

export default function AuthOtpScreen({
  phone = '01006665544',
  onVerify = () => {},
  onChangePhone = () => {},
}: AuthOtpScreenProps) {
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  const handleDigitChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (clean && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onVerify(digits.join(''));
  };

  return (
    <div
      dir="rtl"
      className="w-full max-w-[390px] flex flex-col justify-center gap-3"
      style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
    >
      {/* هيدر مضغوط: علامة الماسة + اسم التطبيق */}
      <div className="flex items-center justify-center gap-2 pt-2">
        <img
          src="/gold-wash-logo-mark.png"
          alt=""
          className="w-5 h-5 rounded-[6px] object-cover"
        />
        <span className="text-[14px] font-bold text-[#D4AF37]">Gold Wash</span>
        <span className="text-[13px] text-[#B5AE9A]">• غسيل سيارات متنقل</span>
      </div>

      <div className="rounded-[16px] bg-gradient-to-b from-[#1C1C22] via-[#141418] to-[#111115] border border-[rgba(212,175,55,0.32)] p-4 shadow-[0_14px_28px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(245,215,127,0.22)]">
        {/* بانر أخضر يوضح إرسال الكود مع مسافة واضحة قبل الرقم */}
        <div className="rounded-[16px] bg-[#22C55E]/15 border border-[#22C55E]/60 px-3.5 py-2.5 mb-3 shadow-[0_4px_12px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(34,197,94,0.25)] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#22C55E]" />
          <p className="text-[13px] font-bold text-[#F7F4EB] leading-snug">
            تم إرسال كود إلى الرقم{' '}
            <span dir="ltr" className="font-black text-[#22C55E]">
              {phone}
            </span>
          </p>
        </div>

        <h1 className="text-[20px] font-black text-[#F7F4EB] text-center leading-snug">
          أدخل كود التحقق المكوّن من 6 أرقام
        </h1>

        {/* تلميح الكود المؤقت */}
        <div className="mt-2.5 mb-4 rounded-[16px] bg-[#1C1C22] border border-[rgba(212,175,55,0.32)] p-3 text-[13px] font-semibold text-[#B5AE9A] leading-relaxed shadow-[inset_0_1px_0_rgba(245,215,127,0.12)] flex items-start gap-2">
          <Info className="w-4 h-4 shrink-0 text-[#D4AF37] mt-0.5" />
          <span>دخول مؤقت حالياً: استخدم الكود 123456 لحد ما يتظبط إرسال الـ OTP الحقيقي</span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {/* 6 خانات كود */}
          <div
            dir="ltr"
            className="rounded-[16px] bg-[#1C1C22] border border-[rgba(212,175,55,0.24)] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
          >
            <div className="grid grid-cols-6 gap-1.5">
              {digits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    inputsRef.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  aria-label={`الرقم ${idx + 1}`}
                  className="h-12 w-full rounded-[12px] bg-[#0B0B0D] text-[#F5D77F] text-[16px] font-black text-center border border-[rgba(212,175,55,0.35)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#D4AF37] focus:shadow-[0_0_0_2px_rgba(212,175,55,0.28),inset_0_2px_6px_rgba(0,0,0,0.85)]"
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="mt-1 w-full rounded-[12px] py-3 px-4 text-[16px] font-black text-[#0B0B0D] bg-gradient-to-b from-[#F5D77F] via-[#D4AF37] to-[#C9A227] border border-[#F5D77F]/60 shadow-[0_5px_0_#7A5E10,0_10px_20px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.55)] active:translate-y-[4px] active:bg-gradient-to-b active:from-[#C9A227] active:to-[#9E7C16] active:shadow-[0_1px_0_#7A5E10,0_4px_10px_rgba(0,0,0,0.8),inset_0_2px_6px_rgba(0,0,0,0.45)] transition-all cursor-pointer"
          >
            تأكيد الدخول
          </button>

          <button
            type="button"
            onClick={onChangePhone}
            className="w-full rounded-[12px] py-2.5 px-4 text-[13px] font-bold text-[#F7F4EB] bg-gradient-to-b from-[#1C1C22] to-[#141418] border border-[rgba(212,175,55,0.32)] shadow-[0_4px_0_#070709,0_6px_14px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] active:translate-y-[3px] active:bg-[#141418] active:shadow-[0_1px_0_#070709,inset_0_2px_5px_rgba(0,0,0,0.75)] transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4 text-[#D4AF37]" />
            <span>تغيير رقم الموبايل</span>
          </button>
        </form>
      </div>
    </div>
  );
}
