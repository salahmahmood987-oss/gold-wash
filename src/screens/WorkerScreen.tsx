import { useCallback, useEffect, useMemo, useState } from 'react'
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera'
import { completeTask, getTaskDetail, getWorkerTasks, todayStr } from '../api'
import type { TaskDetail, WorkerTask } from '../types'
import { COMPLAINT_STATUS_AR, WASH_TYPE_AR } from '../types'
import { Card, EmptyState, ErrorBox, Field, Spinner } from '../ui'

function taskTitle(t: WorkerTask): string {
  const model = t.vehicle?.make_model ?? t.make_model ?? 'عربية'
  const plate = t.vehicle?.license_plate ?? t.license_plate ?? ''
  return plate ? `${model} — ${plate}` : model
}

function taskDate(t: WorkerTask): string {
  return t.task_date ?? t.date ?? ''
}

function taskCustomer(t: WorkerTask): string {
  return t.customer?.name ?? t.customer_name ?? 'عميل'
}

export default function WorkerScreen() {
  const [date, setDate] = useState(todayStr())
  const [tasks, setTasks] = useState<WorkerTask[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setTasks(await getWorkerTasks(date))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حصل خطأ غير متوقع.')
    } finally {
      setLoading(false)
    }
  }, [date])

  useEffect(() => {
    void load()
  }, [load])

  const grouped = useMemo(() => {
    const groups = new Map<string, WorkerTask[]>()
    for (const t of tasks) {
      const key = t.cluster_id != null && t.cluster_id !== '' ? `مجموعة ${t.cluster_id}` : 'بدون مجموعة'
      const list = groups.get(key) ?? []
      list.push(t)
      groups.set(key, list)
    }
    return [...groups.entries()]
  }, [tasks])

  const doneCount = tasks.filter((t) => t.status === 'completed').length

  return (
    <div className="stack">
      <div className="row-between">
        <h2>🧽 مهام الغسيل</h2>
        <button className="btn small outline" type="button" onClick={() => void load()}>
          ↻ تحديث
        </button>
      </div>

      <Field label="تاريخ المهام">
        <input type="date" dir="ltr" value={date} onChange={(e) => setDate(e.target.value || todayStr())} />
      </Field>

      {loading ? (
        <Spinner label="جارٍ تحميل المهام…" />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => void load()} />
      ) : tasks.length === 0 ? (
        <EmptyState icon="🧽" text={`مفيش مهام غسيل في ${date === todayStr() ? 'النهاردة' : date} — يومك فاضي 🎉`} />
      ) : (
        <>
          <p className="muted">
            {tasks.length} مهمة — تم إنجاز {doneCount} • متبقي {tasks.length - doneCount}
          </p>
          {grouped.map(([cluster, list]) => (
            <div key={cluster}>
              <h3 className="cluster-title">📍 {cluster} ({list.length})</h3>
              <div className="stack">
                {list.map((t) => (
                  <Card key={t.id} className={t.status === 'completed' ? 'done-card' : ''}>
                    <div className="row-between">
                      <strong>{taskTitle(t)}</strong>
                      <span className={`badge ${t.status === 'completed' ? 'badge-done' : 'badge-pending'}`}>
                        {t.status === 'completed' ? '✅ تم' : '⏳ معلّقة'}
                      </span>
                    </div>
                    <p className="muted">
                      العميل: {taskCustomer(t)}
                      {t.wash_type || t.vehicle?.wash_type
                        ? ` • ${WASH_TYPE_AR[(t.wash_type ?? t.vehicle?.wash_type) as 'dry' | 'water']}`
                        : ''}
                      {taskDate(t) ? ` • ${taskDate(t)}` : ''}
                    </p>
                    {t.has_complaint ? (
                      <p className="complaint-alert">⚠️ فيه شكوى على المهمة دي — افتح التفاصيل قبل ما تبدأ.</p>
                    ) : null}
                    <button
                      className="btn small"
                      type="button"
                      onClick={() => setSelectedId(selectedId === t.id ? null : t.id)}
                    >
                      {selectedId === t.id ? 'إخفاء التفاصيل' : 'عرض التفاصيل وإتمام المهمة'}
                    </button>
                    {selectedId === t.id ? (
                      <TaskDetailView taskId={t.id} onCompleted={() => void load()} />
                    ) : null}
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  )
}

function TaskDetailView({ taskId, onCompleted }: { taskId: number; onCompleted: () => void }) {
  const [detail, setDetail] = useState<TaskDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [photo, setPhoto] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError('')
    getTaskDetail(taskId)
      .then((d) => {
        if (alive) setDetail(d)
      })
      .catch((err: unknown) => {
        if (alive) setError(err instanceof Error ? err.message : 'حصل خطأ غير متوقع.')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [taskId])

  async function takePhoto() {
    setError('')
    try {
      const result = await Camera.getPhoto({
        quality: 70,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera,
        allowEditing: false,
      })
      if (result.dataUrl) {
        setPhoto(result.dataUrl)
      } else {
        setError('متاخدتش صورة — حاول تاني.')
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : ''
      if (msg.includes('cancel') || msg.includes('User cancelled')) {
        setError('لغيت التصوير — صوّر العربية بعد الغسيل عشان تكمل المهمة.')
      } else {
        setError('تعذّر فتح الكاميرا — تأكد إن التطبيق مسموح له بالكاميرا وحاول تاني.')
      }
    }
  }

  async function submitComplete() {
    if (!photo || !detail) return
    setBusy(true)
    setError('')
    try {
      await completeTask(detail.task.id, photo)
      setDone(true)
      onCompleted()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حصل خطأ غير متوقع.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Spinner label="جارٍ تحميل التفاصيل…" />
  if (error && !detail) return <ErrorBox message={error} />
  if (!detail) return null

  const { task, vehicle, customer, complaint_alert } = detail
  const mapsUrl = vehicle.location.google_maps_url

  return (
    <div className="task-detail">
      {complaint_alert.has_complaint ? (
        <div className="complaint-box" role="alert">
          <strong>⚠️ تنبيه: فيه شكوى على المهمة دي</strong>
          <p>
            النوع: {complaint_alert.type ?? '—'} • الحالة:{' '}
            {complaint_alert.status
              ? (COMPLAINT_STATUS_AR[complaint_alert.status as keyof typeof COMPLAINT_STATUS_AR] ?? complaint_alert.status)
              : '—'}
          </p>
          {complaint_alert.comment ? <p>تعليق العميل: {complaint_alert.comment}</p> : null}
          {complaint_alert.admin_response ? <p>رد الإدارة: {complaint_alert.admin_response}</p> : null}
        </div>
      ) : null}

      <p>
        <strong>العربية:</strong> {vehicle.make_model} — {vehicle.license_plate} ({vehicle.color})
      </p>
      <p>
        <strong>نوع الغسيل:</strong> {WASH_TYPE_AR[vehicle.wash_type] ?? vehicle.wash_type}
      </p>
      <p>
        <strong>العميل:</strong> {customer.name} — <a href={`tel:${customer.phone}`} dir="ltr">{customer.phone}</a>
      </p>
      {vehicle.location.notes ? (
        <p>
          <strong>ملاحظات الموقع:</strong> {vehicle.location.notes}
        </p>
      ) : null}
      <a className="btn small outline" href={mapsUrl} target="_blank" rel="noreferrer">
        🗺️ فتح اللوكيشن في Google Maps
      </a>

      {task.status === 'completed' ? (
        <p className="done-note">✅ المهمة دي اتعملت خلاص.</p>
      ) : done ? (
        <p className="done-note">✅ تم تسجيل إتمام الغسلة وإرسال الصورة للعميل.</p>
      ) : (
        <div className="stack">
          {photo ? (
            <img className="photo-preview" src={photo} alt="صورة إتمام الغسيل" />
          ) : null}
          <div className="btn-row">
            <button className="btn small" type="button" onClick={() => void takePhoto()}>
              📷 صوّر العربية بعد الغسيل
            </button>
            <button
              className="btn small gold"
              type="button"
              disabled={!photo || busy}
              onClick={() => void submitComplete()}
            >
              {busy ? 'جارٍ الإرسال…' : '✅ إتمام المهمة'}
            </button>
          </div>
          {!photo ? (
            <p className="muted small">لازم صورة للعربية بعد الغسيل عشان تكمل المهمة.</p>
          ) : null}
        </div>
      )}
      {error ? <ErrorBox message={error} /> : null}
    </div>
  )
}
