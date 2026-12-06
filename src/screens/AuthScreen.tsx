import React, { useState } from 'react';
import { loginByPhone, registerUser } from '../api';
import type { User } from '../types';

interface AuthScreenProps {
  onAuthenticated: (user: User) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [role, setRole] = useState<'customer' | 'worker'>('customer');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const user = await loginByPhone(phoneNumber);
        onAuthenticated(user);
      } else {
        const user = await registerUser({
          full_name: fullName,
          phone_number: phoneNumber,
          role,
        });
        onAuthenticated(user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ غير متوقع.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="gw-card">
      <div className="gw-auth-tabs">
        <button
          type="button"
          className={`gw-tab ${mode === 'login' ? 'active' : ''}`}
          onClick={() => {
            setMode('login');
            setError(null);
          }}
        >
          تسجيل الدخول
        </button>
        <button
          type="button"
          className={`gw-tab ${mode === 'register' ? 'active' : ''}`}
          onClick={() => {
            setMode('register');
            setError(null);
          }}
        >
          حساب جديد
        </button>
      </div>

      <h2 className="gw-section-title">
        {mode === 'login' ? 'دخول سريع برقم الموبايل' : 'إنشاء حساب في جولد واش'}
      </h2>

      {error && <div className="gw-alert gw-alert-error">{error}</div>}

      <form onSubmit={handleSubmit} className="gw-form">
        {mode === 'register' && (
          <label className="gw-field">
            <span>الاسم بالكامل</span>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="مثال: أحمد محمود"
              required
            />
          </label>
        )}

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

        {mode === 'register' && (
          <label className="gw-field">
            <span>نوع الحساب</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value === 'worker' ? 'worker' : 'customer')}
            >
              <option value="customer">عميل (إدارة سياراتي والغسيل)</option>
              <option value="worker">فني غسيل (تنفيذ مهام الشفت)</option>
            </select>
          </label>
        )}

        <button type="submit" className="gw-btn gw-btn-gold" disabled={loading}>
          {loading
            ? 'جاري التنفيذ...'
            : mode === 'login'
              ? 'دخول'
              : 'إنشاء الحساب'}
        </button>
      </form>
    </div>
  );
};
