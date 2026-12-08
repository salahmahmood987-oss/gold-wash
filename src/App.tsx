import { useEffect, useRef, useState } from 'react';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { FileOpener } from '@capacitor-community/file-opener';
import { loginByPhone } from './api';
import { AuthScreen } from './screens/AuthScreen';
import { CustomerScreen } from './screens/CustomerScreen';
import { WorkerScreen } from './screens/WorkerScreen';
import { AdminScreen } from './screens/AdminScreen';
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

function GwLogo() {
  return (
    <svg viewBox="0 0 512 512" className="gw-logo" role="img" aria-label="Gold Wash">
      <rect width="512" height="512" rx="96" fill="#0b0b0d" />
      <rect x="14" y="14" width="484" height="484" rx="82" fill="none" stroke="#d4af37" strokeWidth="10" />
      <g fill="none" stroke="#d4af37" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round">
        <path d="M108 300 L150 230 Q168 200 205 195 L305 195 Q345 195 365 225 L395 270 Q408 285 408 300 L408 320 L104 320 Z" />
        <path d="M118 268 L395 268" />
        <circle cx="175" cy="330" r="34" fill="#0b0b0d" />
        <circle cx="340" cy="330" r="34" fill="#0b0b0d" />
        <path d="M118 378 Q260 405 395 378" />
      </g>
      <g fill="#d4af37">
        <path d="M422 92 L433 122 L464 134 L433 146 L422 176 L411 146 L380 134 L411 122 Z" />
        <path d="M84 120 L90 136 L106 142 L90 148 L84 164 L78 148 L62 142 L78 136 Z" />
      </g>
    </svg>
  );
}

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<'customer' | 'worker' | 'admin'>('customer');
  const [loading, setLoading] = useState(true);

  // فحص التحديثات (v2.1.0 — زي Top Service و ind toktok): عند الفتح بنفحص
  // version.json، ولو فيه إصدار أحدث بيظهر مودال "يوجد تحديث جديد" بزر تحديث
  // جوّه التطبيق. التحديث عمره ما يكون إجباري.
  const [availableUpdate, setAvailableUpdate] = useState<AvailableUpdate | null>(null);
  const [updateBusy, setUpdateBusy] = useState(false);
  const [updateProgress, setUpdateProgress] = useState(0);
  const [updateError, setUpdateError] = useState('');

  // الجلسة محفوظة في localStorage (زي v2.3.0) + إعادة تحقق عند الفتح:
  // بنعيد جلب المستخدم برقمه المخزّن عشان الدور يتحدّث لو كان قديماً
  // (مثلاً جلسة محفوظة لحساب مكرر اتحذف بعد دمج الأرقام).
  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    let stored: User | null = null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as User;
        if (parsed && parsed.id && parsed.role) stored = parsed;
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    if (stored) {
      setUser(stored);
      setRole(stored.role);
      // إعادة تحقق في الخلفية من غير ما نعلّق الفتح (لو مفيش نت بنكمّل بالمحفوظ).
      void loginByPhone(stored.phone_number)
        .then((fresh) => {
          setUser(fresh);
          setRole(fresh.role);
          try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
          } catch {
            /* تجاهل أخطاء التخزين */
          }
        })
        .catch(() => {
          /* مفيش نت أو السيرفر مش متاح — بنكمّل بالجلسة المحفوظة */
        });
    }
    setLoading(false);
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
        {availableUpdate.notes && <p className="gw-note">{availableUpdate.notes}</p>}
        <p className="gw-note">لو دوست «بعدين» التنبيه هيظهر تاني بعد 4 فتحات.</p>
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

  const handleAuthed = (authedUser: User) => {
    setUser(authedUser);
    setRole(authedUser.role);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(authedUser));
    } catch {
      /* تجاهل أخطاء التخزين */
    }
  };

  const handleLogout = () => {
    setUser(null);
    setRole('customer');
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* تجاهل أخطاء التخزين */
    }
  };

  if (loading)
    return (
      <div className="gw-app">
        <main className="gw-main">
          <div className="gw-card">جارٍ التحميل…</div>
        </main>
      </div>
    );
  if (!user) return <AuthScreen onAuthed={handleAuthed} />;

  const roleLabel =
    role === 'customer' ? 'عميل' : role === 'worker' ? 'عامل غسيل' : role === 'admin' ? 'مشرف' : role;

  return (
    <div className="gw-app">
      <header className="gw-header">
        <div className="gw-header-in">
          <GwLogo />
          <div>
            <div className="gw-title">Gold Wash</div>
            <div className="gw-sub">غسيل سيارات متنقل</div>
          </div>
          <div className="gw-head-right">
            <span className="gw-role">{roleLabel}</span>
            <span className="gw-user">{user.full_name}</span>
            <button className="gw-logout" onClick={handleLogout}>
              خروج
            </button>
          </div>
        </div>
      </header>
      <main className="gw-main">
        {user.role === 'admin' && (
          <nav className="gw-nav">
            <button className={role === 'customer' ? 'active' : ''} onClick={() => setRole('customer')}>
              واجهة عميل
            </button>
            <button className={role === 'worker' ? 'active' : ''} onClick={() => setRole('worker')}>
              واجهة عامل
            </button>
            <button className={role === 'admin' ? 'active' : ''} onClick={() => setRole('admin')}>
              لوحة المشرف
            </button>
          </nav>
        )}
        {role === 'customer' && <CustomerScreen user={user} />}
        {role === 'worker' && <WorkerScreen user={user} />}
        {role === 'admin' && <AdminScreen />}
      </main>
      {updateModal}
    </div>
  );
}

export default App;
