import { useCallback, useEffect, useState } from 'react';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import {
  completeWorkerTask,
  getWorkerTaskDetail,
  getWorkerTasks,
} from '../api';
import type { User, WorkerTaskDetail, WorkerTaskItem } from '../types';
import { WorkerTasksScreen } from '../components/WorkerTasksScreen';
import type { WorkerTaskSummary } from '../components/WorkerTasksScreen';
import { WorkerTaskDetailScreen } from '../components/WorkerTaskDetailScreen';
import type { WorkerTaskDetailView } from '../components/WorkerTaskDetailScreen';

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

  async function finish(payload: { task_id: number; photo_url: string }) {
    if (!detail) return;
    if (!payload.photo_url) {
      setErr('التقط صورة الإتمام أولاً');
      return;
    }
    setSaving(true);
    setErr('');
    setMsg('');
    try {
      await completeWorkerTask(payload.task_id, payload.photo_url);
      setMsg('تم إتمام المهمة بنجاح');
      setPhoto('');
      await load();
      await openTask(payload.task_id);
    } catch (err: unknown) {
      setErr(err instanceof Error ? err.message : 'تعذّر إتمام المهمة');
    } finally {
      setSaving(false);
    }
  }

  const taskSummaries: WorkerTaskSummary[] = tasks.map((t) => ({
    task_id: t.task_id,
    cluster_id: t.cluster_id,
    make_model: t.make_model,
    license_plate: t.license_plate,
    wash_type: t.wash_type,
    customer_name: t.customer_name,
    address: t.location_notes ?? '',
    status: t.status,
    has_complaint: t.has_complaint,
  }));

  const detailView: WorkerTaskDetailView | null = detail
    ? {
        task_id: detail.task.id,
        car_label: `${detail.vehicle.make_model} — ${detail.vehicle.license_plate}`,
        customer_name: detail.customer.full_name,
        customer_phone: detail.customer.phone_number,
        address: detail.vehicle.location_notes ?? '',
        wash_type: detail.vehicle.wash_type === 'dry' ? 'جاف' : 'مياه',
        status: detail.task.status,
        google_maps_url: detail.google_maps_url || detail.vehicle.google_maps_url || '',
        complaint_alert: detail.complaint_alert.has_complaint
          ? `تنبيه: توجد شكوى نشطة على هذه السيارة — ${detail.complaint_alert.comment}`
          : null,
        completion_photo_url: detail.task.completion_photo_url ?? '',
      }
    : null;

  return (
    <div className="gw-stack">
      {err && <div className="gw-alert red">{err}</div>}
      {msg && <div className="gw-alert green">{msg}</div>}

      <WorkerTasksScreen
        initialDate={date}
        tasks={taskSummaries}
        selectedTaskId={selectedTaskId}
        onSelectTask={(taskId) => {
          void openTask(taskId);
        }}
        onDateChange={(next) => setDate(next)}
        loading={loading}
      />

      {loadingDetail && (
        <div
          dir="rtl"
          className="w-full max-w-[390px] rounded-[16px] bg-[#1C1C22] border border-dashed border-[rgba(212,175,55,0.32)] p-4 text-center"
          style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
        >
          <p className="text-[13px] font-semibold text-[#B5AE9A] leading-relaxed">
            جارٍ تحميل تفاصيل المهمة…
          </p>
        </div>
      )}

      {detailView && !loadingDetail && (
        <WorkerTaskDetailScreen
          task={detailView}
          photoUrl={photo}
          onTakePhoto={() => {
            void takePhoto();
          }}
          onFilePhoto={onFilePhoto}
          onCompleteTask={(payload) => {
            void finish(payload);
          }}
          saving={saving}
          onBack={() => {
            setSelectedTaskId(null);
            setDetail(null);
            setPhoto('');
          }}
        />
      )}
    </div>
  );
}
