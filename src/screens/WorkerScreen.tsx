import React, { useCallback, useEffect, useState } from 'react';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import {
  completeWorkerTask,
  getWorkerTaskDetail,
  getWorkerTasks,
} from '../api';
import type { User, WorkerTaskDetail, WorkerTaskItem } from '../types';

function getTodayIsoDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function WorkerScreen({ user }: { user: User }) {
  const [date, setDate] = useState(() => getTodayIsoDate());
  const [tasks, setTasks] = useState<WorkerTaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [detail, setDetail] = useState<WorkerTaskDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [photo, setPhoto] = useState<string>('');
  const [saving, setSaving] = useState(false);

  // العامل الحقيقي يشوف مهامه (غير المُسندة + المُسندة له)؛
  // المشرف وهو بيتصفّح واجهة العامل يشوف كل مهام اليوم من غير فلترة.
  const load = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const list = await getWorkerTasks(date, user.role === 'worker' ? user.id : undefined);
      setTasks(list);
    } catch {
      setErr('تعذّر تحميل مهام اليوم');
    } finally {
      setLoading(false);
    }
  }, [date, user.id, user.role]);
  useEffect(() => {
    load();
  }, [load]);

  async function openTask(taskId: number) {
    setSelectedTaskId(taskId);
    setPhoto('');
    setErr('');
    setMsg('');
    setLoadingDetail(true);
    try {
      const info = await getWorkerTaskDetail(taskId);
      setDetail(info);
      if (info.task.completion_photo_url) setPhoto(info.task.completion_photo_url);
    } catch {
      setErr('تعذّر تحميل تفاصيل المهمة');
    } finally {
      setLoadingDetail(false);
    }
  }

  async function takePhoto() {
    try {
      const p = await Camera.getPhoto({
        quality: 80,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera,
      });
      if (p.dataUrl) {
        setPhoto(p.dataUrl);
        setMsg('تم التقاط صورة السيارة بعد الغسيل.');
      }
    } catch {
      setErr('تعذّر التقاط الصورة');
    }
  }

  function onFilePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhoto(reader.result);
        setMsg('تم اختيار صورة السيارة.');
      }
    };
    reader.readAsDataURL(file);
  }

  async function finish() {
    if (!detail) return;
    if (!photo) {
      setErr('التقط صورة الإتمام أولاً');
      return;
    }
    setSaving(true);
    setErr('');
    setMsg('');
    try {
      await completeWorkerTask(detail.task.id, photo);
      setMsg('تم إتمام المهمة بنجاح');
      setPhoto('');
      await load();
      await openTask(detail.task.id);
    } catch (err: any) {
      setErr(err?.message || 'تعذّر إتمام المهمة');
    } finally {
      setSaving(false);
    }
  }

  const badge = (s: string) => {
    if (s === 'completed') return <span className="gw-badge green">مكتمل</span>;
    return <span className="gw-badge">قيد الانتظار</span>;
  };

  // تجميع للعرض فقط حسب النطاق (cluster_id) — البيانات نفسها مسطّحة كما يرجّعها الـ API.
  const grouped = tasks.reduce<Record<string, WorkerTaskItem[]>>((acc, t) => {
    const key = t.cluster_id !== null ? `نطاق رقم #${t.cluster_id}` : 'بدون نطاق محدد';
    if (!acc[key]) acc[key] = [];
    acc[key].push(t);
    return acc;
  }, {});

  return (
    <div className="gw-stack">
      {err && <div className="gw-alert red">{err}</div>}
      {msg && <div className="gw-alert green">{msg}</div>}
      <section className="gw-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <h2 style={{ margin: 0 }}>مهام اليوم</h2>
          <input
            className="gw-date-input"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={{ maxWidth: 200 }}
          />
        </div>
        {loading ? (
          <p className="gw-note">جارٍ تحميل المهام…</p>
        ) : tasks.length === 0 ? (
          <div className="gw-empty">لا توجد مهام مجدولة في هذا اليوم.</div>
        ) : (
          Object.entries(grouped).map(([label, clusterTasks]) => (
            <div key={label} className="gw-cluster">
              <h3 style={{ margin: '0 0 10px' }}>📍 {label}</h3>
              {clusterTasks.map((t) => (
                <article
                  key={t.task_id}
                  className={`gw-subcard gw-task ${selectedTaskId === t.task_id ? 'selected' : ''}`}
                  style={{ marginBottom: 10 }}
                  onClick={() => {
                    void openTask(t.task_id);
                  }}
                >
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <strong>{t.make_model}</strong>
                    <span className="gw-note">#{t.task_id}</span>
                    {badge(t.status)}
                    {t.has_complaint && <span className="gw-badge red">تنبيه: يوجد شكوى على هذه السيارة</span>}
                  </div>
                  <div className="gw-note" style={{ marginTop: 6 }}>
                    اللوحة: {t.license_plate} • العميل: {t.customer_name} • الغسيل:{' '}
                    {t.wash_type === 'dry' ? 'جاف' : 'مياه'}
                  </div>
                  <div className="gw-note">العنوان: {t.location_notes || '—'}</div>
                </article>
              ))}
            </div>
          ))
        )}
      </section>

      {loadingDetail && (
        <section className="gw-card">
          <p className="gw-note">جارٍ تحميل تفاصيل المهمة…</p>
        </section>
      )}

      {detail && !loadingDetail && (
        <section className="gw-card">
          <h2 style={{ marginTop: 0 }}>تفاصيل غسلة السيارة #{detail.task.id}</h2>
          {detail.complaint_alert.has_complaint && (
            <div className="gw-alert red">
              تنبيه: توجد شكوى نشطة على هذه السيارة — راجع التفاصيل قبل بدء الغسيل.
            </div>
          )}
          <div className="gw-kv">
            <b>العربية</b>
            <span>
              {detail.vehicle.make_model} — {detail.vehicle.license_plate}
            </span>
            <b>العميل</b>
            <span>
              {detail.customer.full_name} ({detail.customer.phone_number})
            </span>
            <b>العنوان</b>
            <span>{detail.vehicle.location_notes || '—'}</span>
            <b>الغسيل</b>
            <span>{detail.vehicle.wash_type === 'dry' ? 'جاف' : 'مياه'}</span>
            <b>الحالة</b>
            <span>{detail.task.status === 'completed' ? 'مكتمل' : 'قيد الانتظار'}</span>
          </div>
          {detail.google_maps_url && (
            <a
              className="gw-btn gw-btn-outline"
              style={{ display: 'inline-block', marginTop: 12, textDecoration: 'none' }}
              href={detail.google_maps_url}
              target="_blank"
              rel="noreferrer"
            >
              فتح الموقع في خرائط جوجل
            </a>
          )}
          <div style={{ marginTop: 14 }}>
            <button className="gw-btn gw-btn-outline" onClick={takePhoto}>
              📷 التقاط صورة الإتمام
            </button>
            <label className="gw-btn gw-btn-outline" style={{ marginInlineStart: 8 }}>
              اختيار صورة
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={onFilePhoto}
                style={{ display: 'none' }}
              />
            </label>
            {photo && <p className="gw-note">تم التقاط الصورة ✓</p>}
          </div>
          {photo && <img src={photo} alt="صورة الإتمام" className="gw-photo" style={{ marginTop: 12 }} />}
          <button
            className="gw-btn gw-btn-gold gw-btn-block"
            style={{ marginTop: 12 }}
            onClick={finish}
            disabled={saving || !photo}
          >
            {saving ? 'جارٍ الحفظ…' : 'إتمام المهمة'}
          </button>
        </section>
      )}
    </div>
  );
}
