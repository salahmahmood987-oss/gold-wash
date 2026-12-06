# Gold Wash — التصميم الحالي للتطبيق (أرسله لـ Gemini)

التطبيق: React + TypeScript + Vite + Capacitor — عربي RTL — ذهبي #D4AF37 وأسود #0B0B0D.

===== FILE: src/styles.css =====
:root {
  --gw-bg: #0b0b0d;
  --gw-surface: #141418;
  --gw-surface-2: #1c1c22;
  --gw-border: rgba(212, 175, 55, 0.28);
  --gw-gold: #d4af37;
  --gw-gold-deep: #c9a227;
  --gw-text: #f7f4eb;
  --gw-muted: #b5ae9a;
  --gw-danger: #ef4444;
  --gw-success: #22c55e;
}

* {
  box-sizing: border-box;
}

html,
body,
#root {
  margin: 0;
  padding: 0;
  min-height: 100vh;
  background-color: var(--gw-bg);
  color: var(--gw-text);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Tahoma, Arial, sans-serif;
}

.gw-app {
  max-width: 780px;
  margin: 0 auto;
  padding: 16px 14px 48px;
}

.gw-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: linear-gradient(135deg, #16161b 0%, #0f0f12 100%);
  border: 1px solid var(--gw-border);
  border-radius: 16px;
  margin-bottom: 16px;
}

.gw-brand {
  margin: 0;
  font-size: 1.5rem;
  color: var(--gw-gold);
  letter-spacing: 0.3px;
}

.gw-subtitle {
  margin: 4px 0 0;
  font-size: 0.85rem;
  color: var(--gw-muted);
}

.gw-user-bar {
  display: flex;
  align-items: center;
  gap: 10px;
}

.gw-card {
  background-color: var(--gw-surface);
  border: 1px solid var(--gw-border);
  border-radius: 16px;
  padding: 16px;
}

.gw-subcard {
  background-color: var(--gw-surface-2);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.gw-section-title {
  margin: 0 0 12px;
  font-size: 1.15rem;
  color: var(--gw-gold);
}

.gw-gold-text {
  color: var(--gw-gold);
}

.gw-muted {
  color: var(--gw-muted);
  font-size: 0.9rem;
}

.gw-stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.gw-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.gw-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.92rem;
}

.gw-field input,
.gw-field select,
.gw-field textarea,
.gw-date-input {
  width: 100%;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid rgba(212, 175, 55, 0.35);
  background-color: #0e0e11;
  color: var(--gw-text);
  font-size: 0.95rem;
}

.gw-grid-2 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
}

.gw-grid-3 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}

.gw-btn {
  padding: 10px 16px;
  border-radius: 10px;
  border: none;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.gw-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.gw-btn-gold {
  background: linear-gradient(135deg, var(--gw-gold) 0%, var(--gw-gold-deep) 100%);
  color: #0b0b0d;
}

.gw-btn-outline {
  background-color: transparent;
  color: var(--gw-gold);
  border: 1px solid var(--gw-gold);
}

.gw-btn-small {
  padding: 6px 12px;
  font-size: 0.85rem;
}

.gw-auth-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.gw-tab {
  flex: 1;
  min-width: 100px;
  padding: 9px 12px;
  border-radius: 10px;
  border: 1px solid var(--gw-border);
  background: #0e0e11;
  color: var(--gw-muted);
  font-weight: 600;
  cursor: pointer;
}

.gw-tab.active {
  background: var(--gw-gold);
  color: #0b0b0d;
  border-color: var(--gw-gold);
}

.gw-alert {
  padding: 12px 14px;
  border-radius: 12px;
  font-size: 0.92rem;
  margin-bottom: 12px;
}

.gw-alert-success {
  background-color: rgba(34, 197, 94, 0.14);
  border: 1px solid var(--gw-success);
  color: #bbf7d0;
}

.gw-alert-error {
  background-color: rgba(239, 68, 68, 0.14);
  border: 1px solid var(--gw-danger);
  color: #fecaca;
}

.gw-alert-danger {
  background-color: rgba(239, 68, 68, 0.18);
  border: 1px solid var(--gw-danger);
  color: #fee2e2;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.gw-row-between {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.gw-badge {
  background-color: rgba(212, 175, 55, 0.16);
  color: var(--gw-gold);
  border: 1px solid var(--gw-border);
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 600;
}

.gw-car-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.gw-meta-line {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  font-size: 0.88rem;
  color: var(--gw-muted);
}

.gw-notes-box {
  background-color: #0e0e11;
  border-right: 3px solid var(--gw-gold);
  padding: 8px 10px;
  border-radius: 6px;
  font-size: 0.9rem;
}

.gw-actions-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.gw-link-gold {
  color: var(--gw-gold);
  font-size: 0.9rem;
  font-weight: 600;
}

.gw-days-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.gw-day-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 999px;
  border: 1px solid var(--gw-border);
  background-color: #0e0e11;
  font-size: 0.86rem;
  cursor: pointer;
}

.gw-day-chip.selected {
  background-color: rgba(212, 175, 55, 0.2);
  border-color: var(--gw-gold);
  color: var(--gw-gold);
}

.gw-day-chip.disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.gw-map-box {
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--gw-border);
}

.gw-map-iframe {
  width: 100%;
  height: 190px;
  border: 0;
  display: block;
}

.gw-wash-img {
  max-width: 100%;
  max-height: 240px;
  border-radius: 10px;
  border: 1px solid var(--gw-border);
  margin-top: 6px;
}

.gw-complaints-history {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 6px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.gw-complaint-item {
  font-size: 0.86rem;
  background-color: #0e0e11;
  padding: 8px 10px;
  border-radius: 8px;
}

.gw-admin-reply {
  color: var(--gw-gold);
  margin-top: 4px;
}

.gw-cluster-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.gw-cluster-header {
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--gw-gold);
  padding-bottom: 4px;
  border-bottom: 1px dashed var(--gw-border);
}

.gw-task-tile {
  text-align: right;
  background-color: var(--gw-surface-2);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 12px;
  color: var(--gw-text);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.gw-task-tile.selected {
  border-color: var(--gw-gold);
}

.gw-complaint-tag {
  color: #fca5a5;
  font-size: 0.84rem;
  font-weight: 600;
}

.gw-detail-rows {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 0.94rem;
}

.gw-mini-car {
  font-size: 0.88rem;
  color: var(--gw-muted);
}

/* مودال التحديث (v2.1.0) — بيظهر لما يكون فيه إصدار أحدث (قابل للتجاهل، مش إجباري) */
.gw-update-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(0, 0, 0, 0.72);
}

.gw-update-modal {
  width: 100%;
  max-width: 420px;
  padding: 24px 20px;
  text-align: center;
  background: var(--gw-surface);
  border: 1px solid var(--gw-gold);
  border-radius: 16px;
}

.gw-update-icon {
  font-size: 2rem;
}

.gw-update-modal h2 {
  margin: 8px 0;
  color: var(--gw-gold);
  font-size: 1.2rem;
}

.gw-update-error {
  color: var(--gw-danger);
}

.gw-update-actions {
  display: flex;
  gap: 10px;
  justify-content: center;
  margin-top: 16px;
}

===== FILE: src/App.tsx =====
import { useEffect, useRef, useState } from 'react';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { FileOpener } from '@capacitor-community/file-opener';
import { AdminScreen } from './screens/AdminScreen';
import { AuthScreen } from './screens/AuthScreen';
import { CustomerScreen } from './screens/CustomerScreen';
import { WorkerScreen } from './screens/WorkerScreen';
import type { User } from './types';
import { APP_VERSION, VERSION_URL } from './version';
import './styles.css';

const STORAGE_KEY = 'gold_wash_user';

type AvailableUpdate = {
  version: string;
  apkUrl: string;
  sha256?: string;
  notes?: string;
};

/** مقارنة semver بسيطة: ترجع > 0 لو a أحدث من b. */
function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

export function App() {
  const [user, setUser] = useState<User | null>(null);

  // فحص التحديثات (v2.1.0 — زي Top Service و ind toktok): عند الفتح بنفحص
  // version.json، ولو فيه إصدار أحدث بيظهر مودال "يوجد تحديث جديد" بزر تحديث
  // جوّه التطبيق. التحديث عمره ما يكون إجباري.
  const [availableUpdate, setAvailableUpdate] = useState<AvailableUpdate | null>(null);
  const [updateBusy, setUpdateBusy] = useState(false);
  const [updateProgress, setUpdateProgress] = useState(0);
  const [updateError, setUpdateError] = useState('');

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

  // فحص التحديثات عند الفتح: لو فيه إصدار أحدث على الريبو يظهر تنبيه جوّه التطبيق.
  // عدّاد فتحات التطبيق — "بعدين" بتأجّل التنبيه 4 فتحات بس، وبعدها يظهر تاني.
  const launchCountRef = useRef(0);
  useEffect(() => {
    const launchCount =
      (Number(window.localStorage.getItem('goldwash-launch-count') ?? '0') || 0) + 1;
    window.localStorage.setItem('goldwash-launch-count', String(launchCount));
    launchCountRef.current = launchCount;
    let cancelled = false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    fetch(VERSION_URL, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        clearTimeout(timer);
        if (cancelled || !data || typeof data.version !== 'string') return;
        if (compareSemver(data.version, APP_VERSION) <= 0) return;
        // "بعدين" بتسجّل الإصدار + عدّاد الفتحات وقت الرفض ("version:launchCount")؛
        // التنبيه يتخطّى بس لو لسه ما عدّاش 4 فتحات من الرفض.
        const dismissedRaw = window.localStorage.getItem('goldwash-update-dismissed');
        if (dismissedRaw) {
          const [dismissedVersion, dismissedAt] = dismissedRaw.split(':');
          if (
            dismissedVersion === data.version &&
            dismissedAt !== undefined &&
            dismissedAt !== '' &&
            launchCount - Number(dismissedAt) < 4
          )
            return;
        }
        setAvailableUpdate({
          version: data.version,
          apkUrl: typeof data.apkUrl === 'string' ? data.apkUrl : '',
          sha256: typeof data.sha256 === 'string' ? data.sha256 : undefined,
          notes: typeof data.notes === 'string' ? data.notes : undefined,
        });
      })
      .catch(() => {
        // مفيش نت أو الملف مش موجود — نتجاهل بصمت
      });
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  /** تحديث جوّه التطبيق من غير لينكات: يحمّل الـ APK ويفتح مثبّت أندرويد —
   *  نفس طريقة ind toktok. التثبيت بيتم عادي على أي نسبة بطارية،
   *  والمودال فيه "حدّث الآن" + "بعدين" بس، من غير أي زر تاني. */
  async function installUpdate(apkUrl: string, expectedSha256?: string) {
    if (updateBusy) return;
    setUpdateBusy(true);
    setUpdateProgress(0);
    setUpdateError('');
    try {
      // امسح أي نسخة قديمة متعلّقة قبل التحميل
      try {
        await Filesystem.deleteFile({ path: 'gold-wash-update.apk', directory: Directory.Cache });
      } catch {
        /* مفيش ملف قديم */
      }
      const listener = await Filesystem.addListener('progress', (p) => {
        if (p.contentLength > 0)
          setUpdateProgress(Math.round((p.bytes / p.contentLength) * 100));
      });
      try {
        const result = await Filesystem.downloadFile({
          url: apkUrl,
          path: 'gold-wash-update.apk',
          directory: Directory.Cache,
          progress: true,
        });
        // تحقق من سلامة الـ APK قبل التثبيت — لو الـ sha256 اللي في
        // version.json مش مطابق للملف اللي اتحمّل، مفيش تثبيت (ممكن يكون
        // ملف تالف أو متبدّل). لو version.json مفيهوش sha256، بنكمل زي قبل كده.
        if (expectedSha256) {
          const { data } = await Filesystem.readFile({
            path: 'gold-wash-update.apk',
            directory: Directory.Cache,
          });
          const actual = await sha256HexOfBase64(typeof data === 'string' ? data : '');
          if (actual && actual.toLowerCase() !== expectedSha256.toLowerCase()) {
            setUpdateError('الملف اللي اتحمّل مش سليم — جرّب «حدّث الآن» تاني.');
            return;
          }
        }
        let filePath = result.path ?? '';
        if (!filePath.startsWith('/')) {
          const { uri } = await Filesystem.getUri({
            path: 'gold-wash-update.apk',
            directory: Directory.Cache,
          });
          filePath = uri.replace(/^file:\/\//, '');
        }
        await FileOpener.open({
          filePath,
          contentType: 'application/vnd.android.package-archive',
        });
        // مثبّت أندرويد اتفتح — التطبيق هيروح خلفية لحد ما التثبيت يخلص
        setAvailableUpdate(null);
      } finally {
        await listener.remove();
      }
    } catch {
      setUpdateError('تعذر تحميل التحديث — تأكد من النت وجرب «حدّث الآن» تاني.');
    } finally {
      setUpdateBusy(false);
      setUpdateProgress(0);
    }
  }

  /** SHA-256 لملف مقروء Base64 — null لو المتصفح مش بيدعم التشفير. */
  async function sha256HexOfBase64(b64: string): Promise<string | null> {
    try {
      const subtle = (globalThis.crypto as Crypto | undefined)?.subtle;
      if (!subtle) return null;
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const hash = await subtle.digest('SHA-256', bytes);
      return [...new Uint8Array(hash)]
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      return null;
    }
  }

  // "بعدين" بتأجّل التنبيه 4 فتحات بس: بنخزّن عدد الفتحات الحالي مع الإصدار
  const dismissUpdate = () => {
    if (availableUpdate) {
      localStorage.setItem(
        'goldwash-update-dismissed',
        `${availableUpdate.version}:${launchCountRef.current}`,
      );
    }
    setAvailableUpdate(null);
  };

  // مودال التحديث — بيظهر لما يكون فيه إصدار أحدث (قابل للتجاهل، مش إجباري)
  const updateModal = availableUpdate ? (
    <div className="gw-update-overlay" onClick={dismissUpdate}>
      <div className="gw-update-modal" onClick={(e) => e.stopPropagation()}>
        <div className="gw-update-icon">⬆️</div>
        <h2>يوجد تحديث جديد (v{availableUpdate.version})</h2>
        {availableUpdate.notes && <p className="gw-muted">{availableUpdate.notes}</p>}
        <p className="gw-muted">لو دوست «بعدين» التنبيه هيظهر تاني بعد 4 فتحات.</p>
        {updateError && <p className="gw-update-error">{updateError}</p>}
        <div className="gw-update-actions">
          <button
            type="button"
            className="gw-btn gw-btn-gold"
            disabled={updateBusy || !availableUpdate.apkUrl}
            onClick={() => void installUpdate(availableUpdate.apkUrl, availableUpdate.sha256)}
          >
            {updateBusy
              ? updateProgress > 0
                ? `بيحمّل التحديث… ${updateProgress}%`
                : 'بيحمّل التحديث…'
              : 'حدّث الآن ⬇'}
          </button>
          <button type="button" className="gw-btn gw-btn-outline" onClick={dismissUpdate}>
            بعدين
          </button>
        </div>
      </div>
    </div>
  ) : null;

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

      {updateModal}
    </div>
  );
}

export default App;

===== FILE: src/main.tsx =====
import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

===== FILE: index.html =====
<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"
    />
    <title>Gold Wash — جولد واش</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>

===== FILE: capacitor.config.ts =====
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.goldwash.app',
  appName: 'Gold Wash',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;

===== FILE: src/screens/AuthScreen.tsx =====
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

===== FILE: src/screens/CustomerScreen.tsx =====
import React, { useCallback, useEffect, useState } from 'react';
import { Geolocation } from '@capacitor/geolocation';
import {
  createComplaint,
  createVehicle,
  getUserVehicles,
  updateVehicleLocation,
} from '../api';
import type { User, Vehicle, WashType } from '../types';

interface CustomerScreenProps {
  user: User;
}

const WEEKDAYS: { key: string; label: string; disabled?: boolean }[] = [
  { key: 'Saturday', label: 'السبت' },
  { key: 'Sunday', label: 'الأحد' },
  { key: 'Monday', label: 'الإثنين' },
  { key: 'Tuesday', label: 'الثلاثاء' },
  { key: 'Wednesday', label: 'الأربعاء' },
  { key: 'Thursday', label: 'الخميس' },
  { key: 'Friday', label: 'الجمعة (إجازة)', disabled: true },
];

const ARABIC_TO_ENGLISH_DAY: Record<string, string> = {
  Saturday: 'السبت',
  Sunday: 'الأحد',
  Monday: 'الإثنين',
  Tuesday: 'الثلاثاء',
  Wednesday: 'الأربعاء',
  Thursday: 'الخميس',
  Friday: 'الجمعة',
};

function getNextWashLabel(preferredDays: string[]): string {
  const allowed = preferredDays.filter((d) => d !== 'Friday');
  if (allowed.length === 0) return 'غير محدد';
  const order = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];
  const now = new Date();
  for (let offset = 0; offset <= 7; offset += 1) {
    const candidate = new Date(now.getTime() + offset * 86400000);
    const engDay = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(candidate);
    if (allowed.includes(engDay)) {
      const arDay = ARABIC_TO_ENGLISH_DAY[engDay] || engDay;
      if (offset === 0) return `اليوم (${arDay})`;
      if (offset === 1) return `غداً (${arDay})`;
      return `${arDay} (${candidate.toISOString().slice(0, 10)})`;
    }
  }
  const sorted = [...allowed].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return ARABIC_TO_ENGLISH_DAY[sorted[0]] || sorted[0];
}

export const CustomerScreen: React.FC<CustomerScreenProps> = ({ user }) => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loadingVehicles, setLoadingVehicles] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [makeModel, setMakeModel] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [color, setColor] = useState('أسود');
  const [washType, setWashType] = useState<WashType>('dry');
  const [weeklyFrequency, setWeeklyFrequency] = useState<number>(3);
  const [preferredDays, setPreferredDays] = useState<string[]>([
    'Saturday',
    'Monday',
    'Wednesday',
  ]);
  const [latitude, setLatitude] = useState<string>('30.0444');
  const [longitude, setLongitude] = useState<string>('31.2357');
  const [locationNotes, setLocationNotes] = useState<string>('');
  const [submittingCar, setSubmittingCar] = useState(false);
  const [locating, setLocating] = useState(false);

  const [complaintVehicleId, setComplaintVehicleId] = useState<string>('');
  const [complaintType, setComplaintType] = useState<string>('bad_wash');
  const [complaintComment, setComplaintComment] = useState<string>('');
  const [submittingComplaint, setSubmittingComplaint] = useState(false);

  const loadVehicles = useCallback(async () => {
    setLoadingVehicles(true);
    try {
      const list = await getUserVehicles(user.id);
      setVehicles(list);
      if (list.length > 0 && !complaintVehicleId) {
        setComplaintVehicleId(String(list[0].id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل السيارات.');
    } finally {
      setLoadingVehicles(false);
    }
  }, [user.id, complaintVehicleId]);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const toggleDay = (dayKey: string) => {
    if (dayKey === 'Friday') return;
    setPreferredDays((prev) =>
      prev.includes(dayKey) ? prev.filter((d) => d !== dayKey) : [...prev, dayKey]
    );
  };

  const handleFetchGps = async () => {
    setLocating(true);
    setError(null);
    try {
      const perm = await Geolocation.requestPermissions();
      if (perm.location === 'denied') {
        throw new Error('تم رفض إذن الوصول للموقع الجغرافي (GPS).');
      }
      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
      });
      setLatitude(String(pos.coords.latitude.toFixed(6)));
      setLongitude(String(pos.coords.longitude.toFixed(6)));
      setFeedback('تم تحديد موقع الركنة الحالي عبر GPS.');
    } catch (err) {
      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setLatitude(String(pos.coords.latitude.toFixed(6)));
            setLongitude(String(pos.coords.longitude.toFixed(6)));
            setFeedback('تم تحديد موقع الركنة الحالي عبر المتصفح.');
            setLocating(false);
          },
          () => {
            setError(err instanceof Error ? err.message : 'تعذر تحديد الموقع الجغرافي.');
            setLocating(false);
          }
        );
        return;
      }
      setError(err instanceof Error ? err.message : 'تعذر تحديد الموقع الجغرافي.');
    } finally {
      setLocating(false);
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setError(null);

    const latNum = Number(latitude);
    const lngNum = Number(longitude);
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      setError('يرجى إدخال خط عرض وخط طول صحيحين.');
      return;
    }

    const cleanDays = preferredDays.filter((d) => d !== 'Friday');
    if (cleanDays.length === 0) {
      setError('اختر يوماً واحداً على الأقل للغسيل (الجمعة إجازة).');
      return;
    }

    setSubmittingCar(true);
    try {
      const created = await createVehicle({
        user_id: user.id,
        make_model: makeModel,
        license_plate: licensePlate,
        color,
        wash_type: washType,
        weekly_frequency: weeklyFrequency,
        preferred_days: cleanDays,
        latitude: latNum,
        longitude: lngNum,
        location_notes: locationNotes.trim() ? locationNotes.trim() : null,
      });
      setMakeModel('');
      setLicensePlate('');
      setLocationNotes('');
      setComplaintVehicleId(String(created.id));
      setFeedback('تمت إضافة السيارة وحفظ موقع الركنة بنجاح.');
      await loadVehicles();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء إضافة السيارة.');
    } finally {
      setSubmittingCar(false);
    }
  };

  const handleUpdateCarLocation = async (car: Vehicle) => {
    setFeedback(null);
    setError(null);
    const latNum = Number(latitude);
    const lngNum = Number(longitude);
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      setError('أدخل إحداثيات صحيحة أولاً لتحديث موقع السيارة.');
      return;
    }
    try {
      await updateVehicleLocation(car.id, {
        latitude: latNum,
        longitude: lngNum,
        location_notes: locationNotes.trim() ? locationNotes.trim() : car.location_notes,
      });
      setFeedback(`تم تحديث موقع ركنة السيارة (${car.make_model}).`);
      await loadVehicles();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديث الموقع.');
    }
  };

  const handleComplaintSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setError(null);

    const vId = Number(complaintVehicleId);
    if (!vId) {
      setError('اختر السيارة المراد تقديم الشكوى عليها.');
      return;
    }

    setSubmittingComplaint(true);
    try {
      await createComplaint({
        user_id: user.id,
        vehicle_id: vId,
        complaint_type: complaintType,
        comment: complaintComment,
      });
      setComplaintComment('');
      setFeedback('تم إرسال شكواك بنجاح وسيتم تنبيه الفني على السيارة.');
      await loadVehicles();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إرسال الشكوى.');
    } finally {
      setSubmittingComplaint(false);
    }
  };

  const previewLat = Number(latitude);
  const previewLng = Number(longitude);
  const hasValidPreview = Number.isFinite(previewLat) && Number.isFinite(previewLng);
  const bbox = hasValidPreview
    ? `${(previewLng - 0.008).toFixed(6)},${(previewLat - 0.006).toFixed(6)},${(previewLng + 0.008).toFixed(6)},${(previewLat + 0.006).toFixed(6)}`
    : '';

  return (
    <div className="gw-stack">
      {feedback && <div className="gw-alert gw-alert-success">{feedback}</div>}
      {error && <div className="gw-alert gw-alert-error">{error}</div>}

      <div className="gw-card">
        <h2 className="gw-section-title">سياراتي وحالة الغسيل</h2>
        {loadingVehicles ? (
          <p className="gw-muted">جاري تحميل السيارات...</p>
        ) : vehicles.length === 0 ? (
          <p className="gw-muted">لم تقم بإضافة أي سيارة بعد.</p>
        ) : (
          <div className="gw-car-list">
            {vehicles.map((car) => {
              const latestStatusText =
                car.latest_task?.status === 'completed'
                  ? 'تم الغسيل'
                  : car.latest_task?.status === 'pending'
                    ? 'قيد الانتظار'
                    : 'لا توجد غسلة حالية';

              return (
                <div key={car.id} className="gw-subcard">
                  <div className="gw-row-between">
                    <div>
                      <strong className="gw-gold-text">{car.make_model}</strong>
                      <div className="gw-muted">
                        اللوحة: {car.license_plate} — اللون: {car.color} — النوع:{' '}
                        {car.wash_type === 'dry' ? 'غسيل جاف' : 'غسيل بالمياه'}
                      </div>
                    </div>
                    <span className="gw-badge">
                      {car.latest_task?.status === 'completed' ? 'مكتمل' : latestStatusText}
                    </span>
                  </div>

                  <div className="gw-meta-line">
                    <span>الغسلة القادمة: {getNextWashLabel(car.preferred_days)}</span>
                    <span>التكرار: {car.weekly_frequency}x أسبوعياً</span>
                  </div>

                  {car.location_notes && (
                    <div className="gw-notes-box">ملاحظات الركنة: {car.location_notes}</div>
                  )}

                  <div className="gw-actions-row">
                    <a
                      href={car.google_maps_url}
                      target="_blank"
                      rel="noreferrer"
                      className="gw-link-gold"
                    >
                      فتح موقع السيارة على خرائط جوجل
                    </a>
                    <button
                      type="button"
                      className="gw-btn gw-btn-outline"
                      onClick={() => handleUpdateCarLocation(car)}
                    >
                      تحديث الموقع بالإحداثيات الحالية
                    </button>
                  </div>

                  {car.latest_task?.status === 'completed' &&
                    car.latest_task.completion_photo_url && (
                      <div className="gw-photo-preview">
                        <div className="gw-muted">صورة إتمام الغسيل:</div>
                        <img
                          src={car.latest_task.completion_photo_url}
                          alt={`صورة غسيل ${car.make_model}`}
                          className="gw-wash-img"
                        />
                      </div>
                    )}

                  {car.complaints && car.complaints.length > 0 && (
                    <div className="gw-complaints-history">
                      {car.complaints.map((c) => (
                        <div key={c.id} className="gw-complaint-item">
                          <div>
                            <strong>شكوى:</strong> {c.comment} ({c.status})
                          </div>
                          {c.admin_response && (
                            <div className="gw-admin-reply">
                              <strong>رد الإدارة:</strong> {c.admin_response}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="gw-card">
        <h2 className="gw-section-title">إضافة سيارة جديدة وتحديد موقع الركنة</h2>
        <form onSubmit={handleAddVehicle} className="gw-form">
          <div className="gw-grid-2">
            <label className="gw-field">
              <span>ماركة وموديل السيارة</span>
              <input
                type="text"
                value={makeModel}
                onChange={(e) => setMakeModel(e.target.value)}
                placeholder="مثال: شيفروليه لانوس 2009"
                required
              />
            </label>

            <label className="gw-field">
              <span>رقم اللوحة</span>
              <input
                type="text"
                value={licensePlate}
                onChange={(e) => setLicensePlate(e.target.value)}
                placeholder="مثال: أ ب ج 1234"
                required
              />
            </label>
          </div>

          <div className="gw-grid-3">
            <label className="gw-field">
              <span>اللون</span>
              <input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="أسود"
              />
            </label>

            <label className="gw-field">
              <span>نوع الغسيل</span>
              <select
                value={washType}
                onChange={(e) => setWashType(e.target.value === 'water' ? 'water' : 'dry')}
              >
                <option value="dry">جاف (Dry)</option>
                <option value="water">مياه (Water)</option>
              </select>
            </label>

            <label className="gw-field">
              <span>عدد مرات الغسيل أسبوعياً</span>
              <input
                type="number"
                min={1}
                max={6}
                value={weeklyFrequency}
                onChange={(e) => setWeeklyFrequency(Number(e.target.value) || 2)}
              />
            </label>
          </div>

          <div className="gw-field">
            <span>الأيام المفضلة للغسيل (الجمعة إجازة ولا يتم الغسيل فيها)</span>
            <div className="gw-days-grid">
              {WEEKDAYS.map((day) => {
                const checked = !day.disabled && preferredDays.includes(day.key);
                return (
                  <label
                    key={day.key}
                    className={`gw-day-chip ${day.disabled ? 'disabled' : ''} ${checked ? 'selected' : ''}`}
                  >
                    <input
                      type="checkbox"
                      disabled={day.disabled}
                      checked={checked}
                      onChange={() => toggleDay(day.key)}
                    />
                    <span>{day.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="gw-row-between">
            <span className="gw-gold-text">موقع ركنة السيارة (GPS)</span>
            <button
              type="button"
              className="gw-btn gw-btn-outline"
              onClick={handleFetchGps}
              disabled={locating}
            >
              {locating ? 'جاري تحديد الموقع...' : 'تحديد موقعي الآن عبر GPS'}
            </button>
          </div>

          <div className="gw-grid-2">
            <label className="gw-field">
              <span>خط العرض (Latitude)</span>
              <input
                type="text"
                dir="ltr"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                required
              />
            </label>

            <label className="gw-field">
              <span>خط الطول (Longitude)</span>
              <input
                type="text"
                dir="ltr"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                required
              />
            </label>
          </div>

          {hasValidPreview && (
            <div className="gw-map-box">
              <iframe
                title="معاينة موقع السيارة على الخريطة"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${encodeURIComponent(`${previewLat},${previewLng}`)}`}
                className="gw-map-iframe"
                loading="lazy"
              />
            </div>
          )}

          <label className="gw-field">
            <span>ملاحظات مكان الركنة للفني</span>
            <input
              type="text"
              value={locationNotes}
              onChange={(e) => setLocationNotes(e.target.value)}
              placeholder="مثال: أمام العقار رقم 12 بجوار شجرة"
            />
          </label>

          <button type="submit" className="gw-btn gw-btn-gold" disabled={submittingCar}>
            {submittingCar ? 'جاري الحفظ...' : 'حفظ السيارة'}
          </button>
        </form>
      </div>

      <div className="gw-card">
        <h2 className="gw-section-title">تقديم شكوى أو ملاحظة على الغسيل</h2>
        <form onSubmit={handleComplaintSubmit} className="gw-form">
          <label className="gw-field">
            <span>اختر السيارة</span>
            <select
              value={complaintVehicleId}
              onChange={(e) => setComplaintVehicleId(e.target.value)}
              required
            >
              <option value="">اختر سيارة</option>
              {vehicles.map((v) => (
                <option key={v.id} value={String(v.id)}>
                  {v.make_model} — {v.license_plate}
                </option>
              ))}
            </select>
          </label>

          <label className="gw-field">
            <span>نوع الشكوى</span>
            <select value={complaintType} onChange={(e) => setComplaintType(e.target.value)}>
              <option value="bad_wash">جودة الغسيل غير مرضية</option>
              <option value="missed_wash">لم يتم الغسيل في الموعد</option>
              <option value="parking_issue">مشكلة في الوصول لمكان الركنة</option>
              <option value="other">ملاحظة أخرى</option>
            </select>
          </label>

          <label className="gw-field">
            <span>تفاصيل الشكوى</span>
            <textarea
              rows={3}
              value={complaintComment}
              onChange={(e) => setComplaintComment(e.target.value)}
              placeholder="اكتب ملاحظتك بوضوح ليراها الفني والإدارة..."
              required
            />
          </label>

          <button type="submit" className="gw-btn gw-btn-gold" disabled={submittingComplaint}>
            {submittingComplaint ? 'جاري الإرسال...' : 'إرسال الشكوى'}
          </button>
        </form>
      </div>
    </div>
  );
};

===== FILE: src/screens/WorkerScreen.tsx =====
import React, { useCallback, useEffect, useState } from 'react';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import {
  completeWorkerTask,
  getWorkerTaskDetail,
  getWorkerTasks,
} from '../api';
import type { User, WorkerTaskDetail, WorkerTaskItem } from '../types';

interface WorkerScreenProps {
  user: User;
}

function getTodayIsoDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export const WorkerScreen: React.FC<WorkerScreenProps> = ({ user }) => {
  const [dateStr, setDateStr] = useState<string>(getTodayIsoDate());
  const [tasks, setTasks] = useState<WorkerTaskItem[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [detail, setDetail] = useState<WorkerTaskDetail | null>(null);
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [loadingList, setLoadingList] = useState<boolean>(false);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);
  const [completing, setCompleting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadTasks = useCallback(async () => {
    setLoadingList(true);
    setError(null);
    try {
      const list = await getWorkerTasks(dateStr, user.id);
      setTasks(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل مهام اليوم.');
    } finally {
      setLoadingList(false);
    }
  }, [dateStr, user.id]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const openTaskDetail = async (taskId: number) => {
    setSelectedTaskId(taskId);
    setPhotoDataUrl('');
    setFeedback(null);
    setError(null);
    setLoadingDetail(true);
    try {
      const info = await getWorkerTaskDetail(taskId);
      setDetail(info);
      if (info.task.completion_photo_url) {
        setPhotoDataUrl(info.task.completion_photo_url);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر فتح تفاصيل المهمة.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleCapturePhoto = async () => {
    setError(null);
    try {
      const photo = await Camera.getPhoto({
        quality: 80,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera,
      });
      if (photo.dataUrl) {
        setPhotoDataUrl(photo.dataUrl);
        setFeedback('تم التقاط صورة السيارة بعد الغسيل.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر فتح الكاميرا أو التقاط الصورة.');
    }
  };

  const handleFileFallback = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
        setFeedback('تم اختيار صورة السيارة.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    if (!photoDataUrl.trim()) {
      setError('يجب التقاط صورة للسيارة بعد الغسيل قبل إتمام المهمة.');
      return;
    }

    setCompleting(true);
    setError(null);
    setFeedback(null);
    try {
      await completeWorkerTask(detail.task.id, photoDataUrl.trim());
      setFeedback('تم تسجيل إتمام الغسلة بنجاح.');
      await loadTasks();
      await openTaskDetail(detail.task.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إتمام المهمة.');
    } finally {
      setCompleting(false);
    }
  };

  const groupedByCluster = tasks.reduce<Record<string, WorkerTaskItem[]>>((acc, item) => {
    const key = item.cluster_id !== null ? `نطاق رقم #${item.cluster_id}` : 'بدون نطاق محدد';
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

  return (
    <div className="gw-stack">
      {feedback && <div className="gw-alert gw-alert-success">{feedback}</div>}
      {error && <div className="gw-alert gw-alert-error">{error}</div>}

      <div className="gw-card">
        <div className="gw-row-between">
          <h2 className="gw-section-title">مهام اليوم حسب النطاق الجغرافي</h2>
          <input
            type="date"
            value={dateStr}
            onChange={(e) => setDateStr(e.target.value)}
            className="gw-date-input"
          />
        </div>

        {loadingList ? (
          <p className="gw-muted">جاري تحميل المهام...</p>
        ) : tasks.length === 0 ? (
          <p className="gw-muted">لا توجد مهام مجدولة لهذا التاريخ.</p>
        ) : (
          <div className="gw-stack">
            {Object.entries(groupedByCluster).map(([clusterLabel, clusterTasks]) => (
              <div key={clusterLabel} className="gw-cluster-block">
                <div className="gw-cluster-header">{clusterLabel}</div>
                <div className="gw-car-list">
                  {clusterTasks.map((t) => (
                    <button
                      key={t.task_id}
                      type="button"
                      className={`gw-task-tile ${selectedTaskId === t.task_id ? 'selected' : ''}`}
                      onClick={() => openTaskDetail(t.task_id)}
                    >
                      <div className="gw-row-between">
                        <strong className="gw-gold-text">
                          {t.make_model} ({t.license_plate})
                        </strong>
                        <span className="gw-badge">
                          {t.status === 'completed' ? 'مكتمل' : 'قيد التنفيذ'}
                        </span>
                      </div>
                      <div className="gw-muted">
                        العميل: {t.customer_name} — {t.wash_type === 'dry' ? 'جاف' : 'مياه'}
                      </div>
                      {t.has_complaint && (
                        <div className="gw-complaint-tag">تنبيه: يوجد شكوى على هذه السيارة</div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {loadingDetail && <div className="gw-card">جاري تحميل تفاصيل السيارة...</div>}

      {detail && !loadingDetail && (
        <div className="gw-card">
          <h2 className="gw-section-title">تفاصيل غسلة السيارة</h2>

          {detail.complaint_alert.has_complaint && (
            <div className="gw-alert gw-alert-danger">
              <strong>تنبيه عاجل: العميل مشتكي على هذه السيارة</strong>
              <div>النوع: {detail.complaint_alert.complaint_type}</div>
              <div>تفاصيل الشكوى: {detail.complaint_alert.comment}</div>
              {detail.complaint_alert.admin_response && (
                <div>رد الإدارة: {detail.complaint_alert.admin_response}</div>
              )}
            </div>
          )}

          <div className="gw-detail-rows">
            <div>
              <strong>السيارة:</strong> {detail.vehicle.make_model} — اللوحة:{' '}
              {detail.vehicle.license_plate} — اللون: {detail.vehicle.color}
            </div>
            <div>
              <strong>نوع الغسيل:</strong>{' '}
              {detail.vehicle.wash_type === 'dry' ? 'غسيل جاف (Dry)' : 'غسيل بالمياه (Water)'}
            </div>
            <div>
              <strong>العميل:</strong> {detail.customer.full_name} —{' '}
              <span dir="ltr">{detail.customer.phone_number}</span>
            </div>
            <div>
              <strong>الإحداثيات:</strong> {detail.vehicle.location_latitude},{' '}
              {detail.vehicle.location_longitude}
            </div>
            <div>
              <strong>ملاحظات الركنة:</strong>{' '}
              {detail.vehicle.location_notes || 'لا توجد ملاحظات إضافية'}
            </div>
          </div>

          <div className="gw-actions-row">
            <a
              href={detail.google_maps_url}
              target="_blank"
              rel="noreferrer"
              className="gw-btn gw-btn-outline"
            >
              فتح الموقع على خرائط جوجل
            </a>
          </div>

          <form onSubmit={handleComplete} className="gw-form">
            <div className="gw-actions-row">
              <button
                type="button"
                className="gw-btn gw-btn-gold"
                onClick={handleCapturePhoto}
              >
                التقاط صورة من الكاميرا
              </button>
              <label className="gw-btn gw-btn-outline">
                اختيار صورة
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileFallback}
                  style={{ display: 'none' }}
                />
              </label>
            </div>

            {photoDataUrl && (
              <div className="gw-photo-preview">
                <img
                  src={photoDataUrl}
                  alt="صورة السيارة بعد الغسيل"
                  className="gw-wash-img"
                />
              </div>
            )}

            <button
              type="submit"
              className="gw-btn gw-btn-gold"
              disabled={completing || !photoDataUrl}
            >
              {completing ? 'جاري الإتمام...' : 'تأكيد إتمام الغسلة'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

===== FILE: src/screens/AdminScreen.tsx =====
import React, { useCallback, useEffect, useState } from 'react';
import {
  getAdminComplaints,
  getAdminTasks,
  getAdminUsers,
  registerWorker,
  respondToComplaint,
} from '../api';
import type {
  AdminComplaint,
  AdminTask,
  AdminUserWithVehicles,
  ComplaintStatus,
} from '../types';

export const AdminScreen: React.FC = () => {
  const [tab, setTab] = useState<'tasks' | 'complaints' | 'users'>('tasks');
  const [tasks, setTasks] = useState<AdminTask[]>([]);
  const [complaints, setComplaints] = useState<AdminComplaint[]>([]);
  const [users, setUsers] = useState<AdminUserWithVehicles[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [replyTextById, setReplyTextById] = useState<Record<number, string>>({});
  const [statusById, setStatusById] = useState<Record<number, ComplaintStatus>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  const [workerName, setWorkerName] = useState('');
  const [workerPhone, setWorkerPhone] = useState('');
  const [registeringWorker, setRegisteringWorker] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tasksData, complaintsData, usersData] = await Promise.all([
        getAdminTasks(),
        getAdminComplaints(),
        getAdminUsers(),
      ]);
      setTasks(tasksData);
      setComplaints(complaintsData);
      setUsers(usersData);

      const nextReplies: Record<number, string> = {};
      const nextStatuses: Record<number, ComplaintStatus> = {};
      for (const c of complaintsData) {
        nextReplies[c.id] = c.admin_response || '';
        nextStatuses[c.id] = c.status;
      }
      setReplyTextById(nextReplies);
      setStatusById(nextStatuses);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل بيانات الإدارة.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSendReply = async (complaintId: number) => {
    const responseText = (replyTextById[complaintId] || '').trim();
    const nextStatus = statusById[complaintId] || 'resolved';
    if (!responseText) {
      setError('اكتب نص الرد قبل الحفظ.');
      return;
    }

    setSavingId(complaintId);
    setError(null);
    setFeedback(null);
    try {
      await respondToComplaint(complaintId, {
        admin_response: responseText,
        status: nextStatus,
      });
      setFeedback(`تم حفظ الرد على الشكوى رقم #${complaintId}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ الرد.');
    } finally {
      setSavingId(null);
    }
  };

  const handleRegisterWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const name = workerName.trim();
    const phone = workerPhone.trim();
    if (!name || !phone) {
      setError('اكتب اسم عامل الغسيل ورقم موبايله قبل التسجيل.');
      return;
    }

    setRegisteringWorker(true);
    try {
      const created = await registerWorker({ full_name: name, phone_number: phone });
      setWorkerName('');
      setWorkerPhone('');
      setFeedback(`تم تسجيل عامل الغسيل ${created.full_name} (${created.phone_number}) بنجاح.`);
      await loadAll();
      setTab('users');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'تعذّر تسجيل عامل الغسيل. حاول مرة أخرى.'
      );
    } finally {
      setRegisteringWorker(false);
    }
  };

  return (
    <div className="gw-stack">
      {feedback && <div className="gw-alert gw-alert-success">{feedback}</div>}
      {error && <div className="gw-alert gw-alert-error">{error}</div>}

      <div className="gw-card">
        <h2 className="gw-section-title">تسجيل عامل غسيل</h2>
        <p className="gw-muted">
          سجّل رقم موبايل العامل هنا، وبعدها يدخل من نفس شاشة الدخول برقمه فيظهر له
          تبويبات العامل مباشرة — من غير أي اختيار دور.
        </p>
        <form onSubmit={handleRegisterWorker} className="gw-form">
          <div className="gw-grid-2">
            <label className="gw-field">
              <span>اسم عامل الغسيل</span>
              <input
                type="text"
                value={workerName}
                onChange={(e) => setWorkerName(e.target.value)}
                placeholder="مثال: محمد أحمد"
                required
              />
            </label>

            <label className="gw-field">
              <span>رقم موبايل العامل</span>
              <input
                type="tel"
                dir="ltr"
                value={workerPhone}
                onChange={(e) => setWorkerPhone(e.target.value)}
                placeholder="01012345678"
                required
              />
            </label>
          </div>

          <button type="submit" className="gw-btn gw-btn-gold" disabled={registeringWorker}>
            {registeringWorker ? 'جاري التسجيل...' : 'تسجيل عامل الغسيل'}
          </button>
        </form>
      </div>

      <div className="gw-card">
        <div className="gw-row-between">
          <h2 className="gw-section-title">لوحة تحكم الإدارة</h2>
          <button type="button" className="gw-btn gw-btn-outline" onClick={loadAll}>
            تحديث البيانات
          </button>
        </div>

        <div className="gw-auth-tabs">
          <button
            type="button"
            className={`gw-tab ${tab === 'tasks' ? 'active' : ''}`}
            onClick={() => setTab('tasks')}
          >
            المهام ({tasks.length})
          </button>
          <button
            type="button"
            className={`gw-tab ${tab === 'complaints' ? 'active' : ''}`}
            onClick={() => setTab('complaints')}
          >
            الشكاوى ({complaints.length})
          </button>
          <button
            type="button"
            className={`gw-tab ${tab === 'users' ? 'active' : ''}`}
            onClick={() => setTab('users')}
          >
            المستخدمون والسيارات ({users.length})
          </button>
        </div>

        {loading ? (
          <p className="gw-muted">جاري التحميل...</p>
        ) : tab === 'tasks' ? (
          <div className="gw-car-list">
            {tasks.length === 0 ? (
              <p className="gw-muted">لا توجد مهام مسجلة حالياً.</p>
            ) : (
              tasks.map((t) => (
                <div key={t.id} className="gw-subcard">
                  <div className="gw-row-between">
                    <strong className="gw-gold-text">
                      مهمة #{t.id} — {t.make_model} ({t.license_plate})
                    </strong>
                    <span className="gw-badge">
                      {t.status === 'completed' ? 'مكتمل' : 'قيد الانتظار'}
                    </span>
                  </div>
                  <div className="gw-muted">
                    التاريخ: {t.task_date} — النطاق: #{t.cluster_id ?? '—'} — العميل: {t.customer_name} (
                    {t.customer_phone})
                  </div>
                  {t.has_complaint && (
                    <div className="gw-complaint-tag">مرتبطة بشكوى نشطة</div>
                  )}
                  <a
                    href={t.google_maps_url}
                    target="_blank"
                    rel="noreferrer"
                    className="gw-link-gold"
                  >
                    عرض موقع السيارة
                  </a>
                </div>
              ))
            )}
          </div>
        ) : tab === 'complaints' ? (
          <div className="gw-car-list">
            {complaints.length === 0 ? (
              <p className="gw-muted">لا توجد شكاوى حالياً.</p>
            ) : (
              complaints.map((c) => (
                <div key={c.id} className="gw-subcard">
                  <div className="gw-row-between">
                    <strong className="gw-gold-text">
                      شكوى #{c.id} — {c.make_model} ({c.license_plate})
                    </strong>
                    <span className="gw-badge">{c.status}</span>
                  </div>
                  <div className="gw-muted">
                    العميل: {c.customer_name} ({c.customer_phone}) — النوع: {c.complaint_type}
                  </div>
                  <div className="gw-notes-box">{c.comment}</div>

                  <div className="gw-form">
                    <label className="gw-field">
                      <span>حالة الشكوى</span>
                      <select
                        value={statusById[c.id] || c.status}
                        onChange={(e) =>
                          setStatusById((prev) => ({
                            ...prev,
                            [c.id]: e.target.value as ComplaintStatus,
                          }))
                        }
                      >
                        <option value="open">مفتوحة (open)</option>
                        <option value="in_progress">قيد المعالجة (in_progress)</option>
                        <option value="resolved">تم الحل (resolved)</option>
                      </select>
                    </label>

                    <label className="gw-field">
                      <span>رد الإدارة للعميل</span>
                      <textarea
                        rows={2}
                        value={replyTextById[c.id] ?? ''}
                        onChange={(e) =>
                          setReplyTextById((prev) => ({
                            ...prev,
                            [c.id]: e.target.value,
                          }))
                        }
                        placeholder="اكتب رد الإدارة..."
                      />
                    </label>

                    <button
                      type="button"
                      className="gw-btn gw-btn-gold"
                      disabled={savingId === c.id}
                      onClick={() => handleSendReply(c.id)}
                    >
                      {savingId === c.id ? 'جاري الحفظ...' : 'حفظ الرد وتحديث الحالة'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="gw-car-list">
            {users.map((u) => (
              <div key={u.id} className="gw-subcard">
                <div className="gw-row-between">
                  <strong className="gw-gold-text">
                    {u.full_name} (<span dir="ltr">{u.phone_number}</span>)
                  </strong>
                  <span className="gw-badge">{u.role}</span>
                </div>
                <div className="gw-muted">عدد السيارات: {u.vehicles.length}</div>
                {u.vehicles.map((v) => (
                  <div key={v.id} className="gw-mini-car">
                    • {v.make_model} — لوحة {v.license_plate} —{' '}
                    {v.wash_type === 'dry' ? 'غسيل جاف' : 'غسيل بالمياه'} ({v.weekly_frequency}x)
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

