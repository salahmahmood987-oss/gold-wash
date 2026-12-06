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
          <h1 className="gw-brand">
            <img src="/gold-wash-icon.svg" alt="Gold Wash" width={36} height={36} style={{ verticalAlign: 'middle' }} /> Gold Wash
          </h1>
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
