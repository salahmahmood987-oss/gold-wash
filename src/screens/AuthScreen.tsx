import React, { useState } from 'react';
import { loginByPhone, registerUser } from '../api';
import type { User } from '../types';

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
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  function setDigit(i: number, v: string) {
    if (!/^[0-9]?$/.test(v)) return;
    const n = [...code];
    n[i] = v;
    setCode(n);
    if (v && i < 5) {
      const el = document.getElementById('otp-' + (i + 1));
      el?.focus();
    }
  }

  function onOtpKeyDown(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !code[i] && i > 0) {
      const el = document.getElementById('otp-' + (i - 1));
      el?.focus();
    }
  }

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setMsg('');
    setLoading(true);
    try {
      const p = phone.trim().replace(/[^0-9]/g, '');
      if (!isValidEgyptianPhone(p))
        throw new Error('أدخل رقم موبايل مصري صحيح (01xxxxxxxxx أو +20xxxxxxxxxx)');
      // الدخول بيعمل حساب عميل تلقائياً لو الرقم جديد (السيرفر لا يرجّع 404 أبداً).
      const u = await loginByPhone(p);
      // لو الحساب اتعمل دلوقتي بالرقم كاسم (أول تسجيل) والعميل كتب اسمه،
      // حدّث الاسم من غير ما نمس الدور (الدور بييجي من السيرفر بس).
      const typedName = name.trim();
      if (typedName && u.role === 'customer' && u.full_name === u.phone_number) {
        await registerUser({ full_name: typedName, phone_number: p });
        await loginByPhone(p);
      }
      const display = p.startsWith('20') ? '+' + p : p;
      setMsg(`أرسلنا كوداً إلى الرقم ${display}`);
      setStep(2);
    } catch (err: any) {
      setErr(err?.message || 'تعذّر إرسال الكود');
    } finally {
      setLoading(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      const c = code.join('');
      if (c.length !== 6) throw new Error('أدخل كود التحقق المكوّن من 6 أرقام');
      // TEMPORARY — 123456 bypass until real OTP
      if (c !== TEMPORARY_CODE) throw new Error('الكود غير صحيح. تأكد من الكود المكوّن من 6 أرقام وحاول مرة أخرى.');
      const u = await loginByPhone(phone.trim().replace(/[^0-9]/g, ''));
      if (!u || !u.id || !VALID_ROLES.has(u.role)) {
        throw new Error('رد السيرفر لا يحتوي على دور واضح للمستخدم، فتعذّر تحديد الشاشة المناسبة. حاول مرة أخرى أو راجع الإدارة.');
      }
      onAuthed(u);
    } catch (err: any) {
      setErr(err?.message || 'الكود غير صحيح');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="gw-app">
      <main className="gw-main">
        <div className="gw-card" style={{ maxWidth: 520, margin: '40px auto' }}>
          <h1 style={{ margin: '0 0 6px' }}>أهلاً بك في Gold Wash</h1>
          <p className="gw-note" style={{ marginTop: 0 }}>
            سجّل دخولك برقم موبايلك لمتابعة غسيل عربيتك.
          </p>
          {err && <div className="gw-alert red">{err}</div>}
          {msg && <div className="gw-alert green">{msg}</div>}
          {step === 1 ? (
            <form onSubmit={sendCode} className="gw-stack">
              <label className="gw-label" htmlFor="auth-name">
                الاسم (للتسجيل لأول مرة)
              </label>
              <input
                id="auth-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: أحمد محمد"
              />
              <label className="gw-label" htmlFor="auth-phone">
                رقم الموبايل
              </label>
              <input
                id="auth-phone"
                dir="ltr"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/[^0-9+]/g, ''))}
                placeholder="01xxxxxxxxx"
              />
              <button className="gw-btn gw-btn-gold gw-btn-block" disabled={loading}>
                {loading ? 'جارٍ الإرسال…' : 'إرسال كود التأكيد'}
              </button>
            </form>
          ) : (
            <form onSubmit={verify} className="gw-stack">
              <p style={{ margin: 0 }}>أدخل كود التحقق المكوّن من 6 أرقام</p>
              <p className="gw-note">
                ⚠️ دخول مؤقت حالياً: استخدم الكود 123456 لحد ما يتظبط إرسال الـ OTP الحقيقي.
              </p>
              <div className="gw-otp">
                {code.map((d, i) => (
                  <input
                    key={i}
                    id={'otp-' + i}
                    value={d}
                    inputMode="numeric"
                    maxLength={1}
                    onChange={(e) => setDigit(i, e.target.value)}
                    onKeyDown={(e) => onOtpKeyDown(i, e)}
                  />
                ))}
              </div>
              <button className="gw-btn gw-btn-gold gw-btn-block" disabled={loading}>
                {loading ? 'جارٍ التحقق…' : 'تأكيد الدخول'}
              </button>
              <button
                type="button"
                className="gw-btn gw-btn-outline gw-btn-block"
                onClick={() => {
                  setStep(1);
                  setMsg('');
                  setErr('');
                }}
              >
                تغيير رقم الموبايل
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
