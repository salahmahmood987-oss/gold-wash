import React, { useState } from 'react';
import { ApiError, loginByPhone, registerUser } from '../api';
import type { User } from '../types';

interface AuthScreenProps {
  onAuthenticated: (user: User) => void;
}

// TEMPORARY — 123456 bypass until real OTP (same pattern as اطلبنا v27)
const TEMPORARY_CODE = '123456';

const VALID_ROLES: ReadonlySet<string> = new Set(['admin', 'worker', 'customer']);

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthenticated }) => {
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePhoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const phone = phoneNumber.trim();
    if (!phone) {
      setError('اكتب رقم الموبايل أولاً.');
      return;
    }
    setStep('code');
  };

  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // TEMPORARY — 123456 bypass until real OTP (same pattern as اطلبنا v27)
    if (code.trim() !== TEMPORARY_CODE) {
      setError('الكود غير صحيح. تأكد من الكود المكوّن من 6 أرقام وحاول مرة أخرى.');
      return;
    }

    const phone = phoneNumber.trim();
    setLoading(true);
    try {
      let user: User;
      try {
        user = await loginByPhone(phone);
      } catch (err) {
        // الرقم غير مسجل على السيرفر (404): سجّل عميلاً جديداً ثم أعد الدخول.
        if (err instanceof ApiError && err.status === 404) {
          const name = fullName.trim();
          if (!name) {
            setError(
              'هذا الرقم غير مسجل في النظام. اكتب اسمك بالكامل في خطوة الرقم ثم أعد المحاولة.'
            );
            setStep('phone');
            return;
          }
          await registerUser({ full_name: name, phone_number: phone });
          user = await loginByPhone(phone);
        } else {
          throw err;
        }
      }

      // الدور يأتي من رد السيرفر فقط — الواجهة لا ترسل أي دور ولا تخمّنه.
      if (!user || !user.id || !VALID_ROLES.has(user.role)) {
        setError(
          'رد السيرفر لا يحتوي على دور واضح للمستخدم (admin/worker/customer)، فتعذّر تحديد الشاشة المناسبة. حاول مرة أخرى أو راجع الإدارة.'
        );
        return;
      }
      onAuthenticated(user);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'تعذّر تسجيل الدخول. حاول مرة أخرى.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="gw-card">
      {step === 'phone' ? (
        <>
          <h2 className="gw-section-title">دخول برقم الموبايل</h2>
          <p className="gw-muted">
            اكتب رقم موبايلك وهنبعت لك كود تأكيد. لو دي أول مرة تسجل، اكتب اسمك كمان.
          </p>

          {error && <div className="gw-alert gw-alert-error">{error}</div>}

          <form onSubmit={handlePhoneSubmit} className="gw-form">
            <label className="gw-field">
              <span>رقم الموبايل</span>
              <input
                type="tel"
                dir="ltr"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="01012345678"
                required
              />
            </label>

            <label className="gw-field">
              <span>الاسم بالكامل (مطلوب عند أول تسجيل فقط)</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثال: أحمد محمود"
              />
            </label>

            <button type="submit" className="gw-btn gw-btn-gold">
              إرسال كود التأكيد
            </button>
          </form>
        </>
      ) : (
        <>
          <h2 className="gw-section-title">أدخل كود التأكيد</h2>
          <p className="gw-muted">
            أرسلنا كوداً من 6 أرقام إلى الرقم <span dir="ltr">{phoneNumber.trim()}</span>.
          </p>
          <p className="gw-muted">
            ⚠️ دخول مؤقت حالياً: استخدم الكود 123456 لحد ما يتظبط إرسال الـ OTP الحقيقي.
          </p>

          {error && <div className="gw-alert gw-alert-error">{error}</div>}

          <form onSubmit={handleCodeSubmit} className="gw-form">
            <label className="gw-field">
              <span>الكود (6 أرقام)</span>
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                placeholder="123456"
                required
              />
            </label>

            <button type="submit" className="gw-btn gw-btn-gold" disabled={loading}>
              {loading ? 'جاري التحقق...' : 'تأكيد الكود والدخول'}
            </button>

            <button
              type="button"
              className="gw-btn gw-btn-outline"
              onClick={() => {
                setStep('phone');
                setError(null);
                setCode('');
              }}
            >
              تغيير رقم الموبايل
            </button>
          </form>
        </>
      )}
    </div>
  );
};
