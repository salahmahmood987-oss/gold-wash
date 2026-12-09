import { useState } from 'react';
import { loginByPhone, registerUser } from '../api';
import type { User } from '../types';
import AuthPhoneScreen from '../components/AuthPhoneScreen';
import AuthOtpScreen from '../components/AuthOtpScreen';

// TEMPORARY — 123456 bypass until real OTP (same pattern as اطلبنا v27)
const TEMPORARY_CODE = '123456';

const VALID_ROLES: ReadonlySet<string> = new Set(['admin', 'worker', 'customer']);

/** رقم مصري مقبول: 01xxxxxxxxx أو 20xxxxxxxxxx (يعادل +20...) — السيرفر يوحّد الصيغة. */
function isValidEgyptianPhone(digits: string): boolean {
  return /^01[0-9]{9}$/.test(digits) || /^20[0-9]{10}$/.test(digits);
}

export function AuthScreen({ onAuthed }: { onAuthed: (u: User) => void }) {
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  async function sendCode(data: { fullName: string; phone: string }) {
    if (loading) return;
    setErr('');
    setMsg('');
    setLoading(true);
    try {
      const p = data.phone.trim().replace(/[^0-9]/g, '');
      if (!isValidEgyptianPhone(p))
        throw new Error('أدخل رقم موبايل مصري صحيح (01xxxxxxxxx أو +20xxxxxxxxxx)');
      setPhone(p);
      setName(data.fullName);
      // الدخول بيعمل حساب عميل تلقائياً لو الرقم جديد (السيرفر لا يرجّع 404 أبداً).
      const u = await loginByPhone(p);
      // لو الحساب اتعمل دلوقتي بالرقم كاسم (أول تسجيل) والعميل كتب اسمه،
      // حدّث الاسم من غير ما نمس الدور (الدور بييجي من السيرفر بس).
      const typedName = data.fullName.trim();
      if (typedName && u.role === 'customer' && u.full_name === u.phone_number) {
        await registerUser({ full_name: typedName, phone_number: p });
        await loginByPhone(p);
      }
      const display = p.startsWith('20') ? '+' + p : p;
      setMsg(`أرسلنا كوداً إلى الرقم ${display}`);
      setStep(2);
    } catch (err: unknown) {
      setErr(err instanceof Error ? err.message : 'تعذّر إرسال الكود');
    } finally {
      setLoading(false);
    }
  }

  async function verify(code: string) {
    if (loading) return;
    setErr('');
    setLoading(true);
    try {
      const c = code;
      if (c.length !== 6) throw new Error('أدخل كود التحقق المكوّن من 6 أرقام');
      // TEMPORARY — 123456 bypass until real OTP
      if (c !== TEMPORARY_CODE)
        throw new Error('الكود غير صحيح. تأكد من الكود المكوّن من 6 أرقام وحاول مرة أخرى.');
      const u = await loginByPhone(phone.trim().replace(/[^0-9]/g, ''));
      if (!u || !u.id || !VALID_ROLES.has(u.role)) {
        throw new Error(
          'رد السيرفر لا يحتوي على دور واضح للمستخدم، فتعذّر تحديد الشاشة المناسبة. حاول مرة أخرى أو راجع الإدارة.',
        );
      }
      onAuthed(u);
    } catch (err: unknown) {
      setErr(err instanceof Error ? err.message : 'الكود غير صحيح');
    } finally {
      setLoading(false);
    }
  }

  const displayPhone = phone.startsWith('20') ? '+' + phone : phone;

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#0B0B0D] text-[#F7F4EB] flex justify-center p-4"
      style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
    >
      <div className="w-full max-w-[390px] flex flex-col justify-center gap-3">
        {step === 1 ? (
          <AuthPhoneScreen initialName={name} initialPhone={phone} onSendCode={sendCode} />
        ) : (
          <AuthOtpScreen
            phone={displayPhone}
            onVerify={verify}
            onChangePhone={() => {
              setStep(1);
              setMsg('');
              setErr('');
            }}
          />
        )}
        {/* شريط تنبيه مدمج تحت الكارت (المكوّنات مفيهاش مكان للأخطاء/التحميل) */}
        {err && (
          <div className="rounded-[12px] bg-[#EF4444]/15 border border-[#EF4444]/50 px-3.5 py-2.5 text-[13px] font-bold text-[#FCA5A5] leading-relaxed">
            {err}
          </div>
        )}
        {msg && !err && step === 2 && (
          <div className="rounded-[12px] bg-[#22C55E]/15 border border-[#22C55E]/50 px-3.5 py-2.5 text-[13px] font-bold text-[#86EFAC] leading-relaxed">
            {msg}
          </div>
        )}
      </div>
    </div>
  );
}
