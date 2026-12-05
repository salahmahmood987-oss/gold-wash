import { useEffect, useState } from 'react'
import AuthScreen from './screens/AuthScreen'
import CustomerScreen from './screens/CustomerScreen'
import WorkerScreen from './screens/WorkerScreen'
import AdminScreen from './screens/AdminScreen'
import type { Role, User } from './types'
import { VERSION } from './version'

const SESSION_KEY = 'goldwash-session'

interface Session {
  user: User
  role: Role
}

function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Session
    if (!parsed.user?.id || !parsed.role) return null
    return parsed
  } catch {
    return null
  }
}

const ROLE_LABEL: Record<Role, string> = {
  customer: 'عميل',
  worker: 'غسّال',
  admin: 'أدمن',
}

export default function App() {
  const [session, setSession] = useState<Session | null>(() => loadSession())

  useEffect(() => {
    if (session) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    } else {
      localStorage.removeItem(SESSION_KEY)
    }
  }, [session])

  function handleLogin(user: User, role: Role) {
    setSession({ user, role })
  }

  function handleLogout() {
    setSession(null)
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-brand">
          <span className="header-logo" aria-hidden="true">
            G
          </span>
          <span className="header-title">Gold Wash</span>
        </div>
        {session ? (
          <button className="btn small outline" type="button" onClick={handleLogout}>
            خروج
          </button>
        ) : null}
      </header>

      <main className="app-main">
        {!session ? (
          <AuthScreen onLogin={handleLogin} />
        ) : (
          <>
            <p className="welcome">
              أهلاً {session.user.full_name} 👋 — أنت داخل كـ {ROLE_LABEL[session.role]}
            </p>
            {session.role === 'customer' ? <CustomerScreen user={session.user} /> : null}
            {session.role === 'worker' ? <WorkerScreen /> : null}
            {session.role === 'admin' ? <AdminScreen /> : null}
          </>
        )}
      </main>

      <footer className="app-footer">
        <span>Gold Wash — غسيل عربيات</span>
        <span dir="ltr">v{VERSION}</span>
      </footer>
    </div>
  )
}
