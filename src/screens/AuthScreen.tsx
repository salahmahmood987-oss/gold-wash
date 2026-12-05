import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError, login, registerUser } from '../api'
import type { Role, User } from '../types'
import { Card, ErrorBox, Field } from '../ui'

const ROLE_TABS: { value: Role; label: string; icon: string }[] = [
  { value: 'customer', label: 'عميل', icon: '🚗' },
  { value: 'worker', label: 'غسّال', icon: '🧽' },
  { value: 'admin', label: 'أدمن', icon: '🛡️' },
]

interface Props {
  onLogin: (user: User, role: Role) => void
}

export default function AuthScreen({ onLogin }: Props) {
  const [role, setRole] = useState<Role>('customer')
  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [showRegister, setShowRegister] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e: FormEvent) {
    e.preventDefault()
    const phone_number = phone.trim()
    if (!phone_number) {
      setError('اكتب رقم التليفون الأول.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const user = await login(phone_number)
      onLogin(user, role)
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        // الرقم مش مسجّل — اعرض إنشاء حساب جديد بالاسم
        setShowRegister(true)
        setError('الرقم ده مش مسجّل عندنا — كمّل الاسم عشان نعملك حساب جديد.')
      } else {
        setError(err instanceof Error ? err.message : 'حصل خطأ غير متوقع.')
      }
    } finally {
      setBusy(false)
    }
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault()
    const full_name = name.trim()
    const phone_number = phone.trim()
    if (!full_name) {
      setError('اكتب اسمك الكامل عشان نعملك الحساب.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const user = await registerUser(full_name, phone_number)
      // التسجيل الجديد دايماً عميل (الباك إند بيفرض role = customer)
      onLogin(user, 'customer')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حصل خطأ غير متوقع.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-wrap">
      <div className="logo-mark" aria-hidden="true">
        G
      </div>
      <h1 className="app-title">Gold Wash</h1>
      <p className="muted">غسيل عربيات — نظافة تليق بعربيتك ✨</p>

      <Card>
        <div className="role-tabs" role="tablist" aria-label="اختر دورك">
          {ROLE_TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={role === t.value}
              className={`role-tab ${role === t.value ? 'active' : ''}`}
              onClick={() => {
                setRole(t.value)
                setShowRegister(false)
                setError('')
              }}
            >
              <span>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={showRegister ? handleRegister : handleLogin}>
          <Field label="رقم التليفون">
            <input
              type="tel"
              dir="ltr"
              inputMode="tel"
              placeholder="01xxxxxxxxx"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
            />
          </Field>

          {showRegister ? (
            <Field label="الاسم الكامل">
              <input
                type="text"
                placeholder="مثال: أحمد محمد علي"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
            </Field>
          ) : null}

          {error ? <ErrorBox message={error} /> : null}

          <button className="btn big gold" type="submit" disabled={busy}>
            {busy ? 'جارٍ التحميل…' : showRegister ? 'إنشاء الحساب والدخول' : 'دخول'}
          </button>
        </form>

        {showRegister ? (
          <button
            className="btn link"
            type="button"
            onClick={() => {
              setShowRegister(false)
              setError('')
            }}
          >
            عندي حساب — رجوع للدخول
          </button>
        ) : null}

        {role !== 'customer' ? (
          <p className="muted small">
            حسابات الغسّالين والأدمن بيعملها الأدمن من لوحة التحكم — لو رقمك مش مسجّل كلّم
            الإدارة.
          </p>
        ) : null}
      </Card>

      <p className="muted small">الدخول برقم التليفون فقط — مفيش كلمة سر ولا كود OTP في النسخة دي.</p>
    </div>
  )
}
