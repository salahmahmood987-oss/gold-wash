import { useEffect, useState } from 'react';
import { AdminScreen } from './screens/AdminScreen';
import { AuthScreen } from './screens/AuthScreen';
import { CustomerScreen } from './screens/CustomerScreen';
import { WorkerScreen } from './screens/WorkerScreen';
import type { User } from './types';
import './styles.css';

const STORAGE_KEY = 'gold_wash_user';

export function App() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as User;
        if (parsed && parsed.id && parsed.role) {
          setUser(parsed);
        }
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const handleAuthenticated = (authenticatedUser: User) => {
    setUser(authenticatedUser);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(authenticatedUser));
    } catch {
      // Ignore storage errors
    }
  };

  const handleLogout = () => {
    setUser(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="gw-app" dir="rtl">
      <header className="gw-header">
        <div>
          <h1 className="gw-brand">Gold Wash</h1>
          <p className="gw-subtitle">غسيل سيارات متنقل في مكان ركنتها</p>
          <p className="gw-muted">الإصدار 2.0.0</p>
        </div>

        {user && (
          <div className="gw-user-bar">
            <div>
              <strong>{user.full_name}</strong>
              <div className="gw-muted">{user.role}</div>
            </div>
            <button
              type="button"
              className="gw-btn gw-btn-outline gw-btn-small"
              onClick={handleLogout}
            >
              خروج
            </button>
          </div>
        )}
      </header>

      {!user ? (
        <AuthScreen onAuthenticated={handleAuthenticated} />
      ) : user.role === 'admin' ? (
        <AdminScreen />
      ) : user.role === 'worker' ? (
        <WorkerScreen user={user} />
      ) : (
        <CustomerScreen user={user} />
      )}
    </div>
  );
}

export default App;
