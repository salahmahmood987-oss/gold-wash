import { useEffect, useRef, useState } from 'react';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { FileOpener } from '@capacitor-community/file-opener';
import { loginByPhone } from './api';
import { AuthScreen } from './screens/AuthScreen';
import { CustomerScreen } from './screens/CustomerScreen';
import { WorkerScreen } from './screens/WorkerScreen';
import { AdminScreen } from './screens/AdminScreen';
import AppHeader from './components/AppHeader';
import UpdateModal from './components/UpdateModal';
import { AdminRoleNav } from './components/AdminRoleNav';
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
  const [role, setRole] = useState<'customer' | 'worker' | 'admin'>('customer');
  const [loading, setLoading] = useState(true);

  // شاشة البداية تظهر ثانية ونصف على الأقل — عشان الصورة المتحركة
  // (راجل بيغسل العربية) تبان فعلاً أثناء فتح التطبيق، مش مجرد ومضة.
  const [minSplashDone, setMinSplashDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMinSplashDone(true), 1500);
    return () => clearTimeout(t);
  }, []);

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

  // مودال التحديث — بيظهر لما يكون فيه إصدار أحدث (قابل للتجاهل، مش إجباري).
  // مودال Gemini مفيهوش مكان للتحميل/الخطأ، فبيظهروا كشريط رفيع تحت الكارت.
  const updateModal = availableUpdate ? (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={dismissUpdate}
    >
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-[390px]">
        <UpdateModal
          version={`v${availableUpdate.version}`}
          notes={availableUpdate.notes}
          onUpdateNow={() => void installUpdate(availableUpdate.apkUrl, availableUpdate.sha256)}
          onLater={dismissUpdate}
        />
        {updateBusy && (
          <div className="mt-3 rounded-[12px] bg-[#1C1C22] border border-[rgba(212,175,55,0.32)] px-3.5 py-2.5 text-[13px] font-bold text-[#F5D77F] leading-relaxed">
            بيحمّل التحديث… {updateProgress > 0 ? `${updateProgress}%` : ''}
            <span
              className="block h-1.5 mt-2 rounded-full bg-[#D4AF37] transition-all"
              style={{ width: `${updateProgress}%` }}
            />
          </div>
        )}
        {updateError && (
          <div className="mt-3 rounded-[12px] bg-[#EF4444]/15 border border-[#EF4444]/50 px-3.5 py-2.5 text-[13px] font-bold text-[#FCA5A5] leading-relaxed">
            {updateError}
          </div>
        )}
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

  if (loading || !minSplashDone)
    return (
      <div dir="rtl" className="gw-splash" style={{ fontFamily: "'Cairo','Tajawal',sans-serif" }}>
        <div className="gw-splash-bg" aria-hidden="true" />
        <div className="gw-splash-shade" aria-hidden="true" />
        <div className="gw-splash-shine" aria-hidden="true" />
        <span className="gw-bubble" style={{ left: '18%', width: 14, height: 14, animationDuration: '5s', animationDelay: '0s' }} aria-hidden="true" />
        <span className="gw-bubble" style={{ left: '38%', width: 10, height: 10, animationDuration: '6.5s', animationDelay: '1.2s' }} aria-hidden="true" />
        <span className="gw-bubble" style={{ left: '55%', width: 18, height: 18, animationDuration: '7s', animationDelay: '0.6s' }} aria-hidden="true" />
        <span className="gw-bubble" style={{ left: '70%', width: 11, height: 11, animationDuration: '5.5s', animationDelay: '2s' }} aria-hidden="true" />
        <span className="gw-bubble" style={{ left: '84%', width: 15, height: 15, animationDuration: '6s', animationDelay: '0.3s' }} aria-hidden="true" />
        <div className="gw-splash-loader">
          <div className="gw-splash-ring" aria-hidden="true" />
          <div className="gw-splash-text">جارٍ تحميل حسابك…</div>
          <div className="gw-splash-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </div>
      </div>
    );
  if (!user)
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#0B0B0D] text-[#F7F4EB]"
        style={{ fontFamily: "'Cairo','Tajawal',sans-serif" }}
      >
        <AuthScreen onAuthed={handleAuthed} />
      </div>
    );

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#0B0B0D] text-[#F7F4EB]"
      style={{ fontFamily: "'Cairo','Tajawal',sans-serif" }}
    >
      <div className="mx-auto flex w-full max-w-[390px] flex-col gap-3 px-4 py-4">
        <AppHeader
          userName={user.full_name}
          userRole={role}
          userPhone={user.phone_number}
          onLogout={handleLogout}
        />
        {user.role === 'admin' && <AdminRoleNav activeView={role} onSelectView={setRole} />}
        {role === 'customer' && <CustomerScreen user={user} />}
        {role === 'worker' && <WorkerScreen user={user} />}
        {role === 'admin' && <AdminScreen />}
      </div>
      {updateModal}
    </div>
  );
}

export default App;
