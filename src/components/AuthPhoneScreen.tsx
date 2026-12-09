import { useState } from 'react';
import type { FormEvent } from 'react';
import { Phone, Sparkles, User } from 'lucide-react';

type AuthPhoneScreenProps = {
  initialName?: string;
  initialPhone?: string;
  onSendCode?: (data: { fullName: string; phone: string }) => void;
};

export default function AuthPhoneScreen({
  initialName = '',
  initialPhone = '01006665544',
  onSendCode = () => {},
}: AuthPhoneScreenProps) {
  const [fullName, setFullName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSendCode({ fullName: fullName.trim(), phone: phone.trim() });
  };

  return (
    <div
      dir="rtl"
      className="w-full max-w-[390px] flex flex-col justify-center gap-3"
      style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
    >
      <div className="rounded-[16px] bg-gradient-to-b from-[#1C1C22] via-[#141418] to-[#111115] border border-[rgba(212,175,55,0.32)] p-4 shadow-[0_14px_28px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(245,215,127,0.22)]">
        {/* رأس الشاشة */}
        <div className="pb-4 mb-4 border-b border-[rgba(212,175,55,0.18)]">
          <div className="inline-flex items-center gap-1.5 rounded-[12px] px-2.5 py-1 text-[12px] font-bold text-[#F5D77F] bg-[#1C1C22] border border-[rgba(212,175,55,0.32)] mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Gold Wash</span>
          </div>
          <h1 className="text-[20px] font-black leading-snug text-[#F7F4EB]">
            أهلاً بك في <span className="text-[#D4AF37]">Gold Wash</span>
          </h1>
          <p className="text-[13px] font-normal leading-relaxed text-[#B5AE9A] mt-1">
            سجّل دخولك برقم موبايلك لمتابعة غسيل عربيتك
          </p>
        </div>

        {/* نموذج إدخال الاسم ورقم الموبايل */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="rounded-[16px] bg-[#1C1C22] border border-[rgba(212,175,55,0.22)] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <label
              htmlFor="gw-auth-name"
              className="flex items-center justify-between text-[13px] font-bold text-[#F7F4EB] mb-1.5"
            >
              <span className="inline-flex items-center gap-1.5">
                <User className="w-4 h-4 text-[#D4AF37]" />
                <span>الاسم</span>
              </span>
              <span className="text-[12px] font-semibold text-[#B5AE9A]">للتسجيل لأول مرة</span>
            </label>
            <input
              id="gw-auth-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="مثال: أحمد محمد"
              className="w-full rounded-[12px] bg-[#0B0B0D] text-[#F7F4EB] placeholder-[#B5AE9A]/60 text-[16px] font-semibold px-3.5 py-2.5 border border-[rgba(212,175,55,0.32)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#F5D77F]"
            />
          </div>

          <div className="rounded-[16px] bg-[#1C1C22] border border-[rgba(212,175,55,0.22)] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <label
              htmlFor="gw-auth-phone"
              className="flex items-center justify-between text-[13px] font-bold text-[#F7F4EB] mb-1.5"
            >
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-[#D4AF37]" />
                <span>رقم الموبايل</span>
              </span>
              <span dir="ltr" className="text-[12px] font-semibold text-[#B5AE9A]">
                01xxxxxxxxx
              </span>
            </label>
            <input
              id="gw-auth-phone"
              type="tel"
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01xxxxxxxxx"
              className="w-full rounded-[12px] bg-[#0B0B0D] text-[#F7F4EB] placeholder-[#B5AE9A]/60 text-[16px] font-bold px-3.5 py-2.5 text-left border border-[rgba(212,175,55,0.32)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#F5D77F]"
            />
          </div>

          <button
            type="submit"
            className="mt-1 w-full rounded-[12px] py-3 px-4 text-[16px] font-black text-[#0B0B0D] bg-gradient-to-b from-[#F5D77F] via-[#D4AF37] to-[#C9A227] border border-[#F5D77F]/60 shadow-[0_5px_0_#7A5E10,0_10px_20px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.55)] active:translate-y-[4px] active:bg-gradient-to-b active:from-[#C9A227] active:to-[#9E7C16] active:shadow-[0_1px_0_#7A5E10,0_4px_10px_rgba(0,0,0,0.8),inset_0_2px_6px_rgba(0,0,0,0.45)] transition-all cursor-pointer"
          >
            إرسال كود التأكيد
          </button>
        </form>
      </div>
    </div>
  );
}
