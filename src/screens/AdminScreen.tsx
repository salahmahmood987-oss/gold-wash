import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { getAdminComplaints, getAdminTasks, getUserVehicles, respondComplaint, todayStr } from '../api'
import type { Complaint, ComplaintStatus, Vehicle, WorkerTask } from '../types'
import { COMPLAINT_STATUS_AR, WASH_TYPE_AR } from '../types'
import { Card, EmptyState, ErrorBox, Field, Spinner } from '../ui'

type Tab = 'complaints' | 'tasks' | 'users'

export default function AdminScreen() {
  const [tab, setTab] = useState<Tab>('complaints')

  return (
    <div className="stack">
      <h2>🛡️ لوحة الأدمن</h2>
      <div className="segmented">
        <button type="button" className={tab === 'complaints' ? 'active' : ''} onClick={() => setTab('complaints')}>
          💬 الشكاوى
        </button>
        <button type="button" className={tab === 'tasks' ? 'active' : ''} onClick={() => setTab('tasks')}>
          🧽 مهام اليوم
        </button>
        <button type="button" className={tab === 'users' ? 'active' : ''} onClick={() => setTab('users')}>
          👥 المستخدمون والعربيات
        </button>
      </div>

      {tab === 'complaints' ? <ComplaintsTab /> : null}
      {tab === 'tasks' ? <AdminTasksTab /> : null}
      {tab === 'users' ? <UsersTab /> : null}
    </div>
  )
}

function ComplaintsTab() {
  const [complaints, setComplaints] = useState<Complaint[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<'all' | ComplaintStatus>('all')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setComplaints(await getAdminComplaints())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حصل خطأ غير متوقع.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const shown = filter === 'all' ? complaints : complaints.filter((c) => c.status === filter)
  const openCount = complaints.filter((c) => c.status === 'open').length

  if (loading) return <Spinner label="جارٍ تحميل الشكاوى…" />
  if (error) return <ErrorBox message={error} onRetry={() => void load()} />

  return (
    <div className="stack">
      <div className="row-between">
        <p className="muted">
          {complaints.length} شكوى — {openCount} مفتوحة
        </p>
        <button className="btn small outline" type="button" onClick={() => void load()}>
          ↻ تحديث
        </button>
      </div>
      <div className="chips">
        {(
          [
            ['all', 'الكل'],
            ['open', 'مفتوحة'],
            ['in_progress', 'قيد المعالجة'],
            ['resolved', 'تم حلها'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={`chip ${filter === value ? 'active' : ''}`}
            onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <EmptyState icon="💬" text="مفيش شكاوى في الفئة دي." />
      ) : (
        shown.map((c) => (
          <ComplaintCard key={c.id} complaint={c} onUpdated={() => void load()} />
        ))
      )}
    </div>
  )
}

function ComplaintCard({ complaint: c, onUpdated }: { complaint: Complaint; onUpdated: () => void }) {
  const [response, setResponse] = useState(c.admin_response ?? '')
  const [status, setStatus] = useState<ComplaintStatus>(c.status)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!response.trim()) {
      setError('اكتب نص الرد قبل ما تبعته.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await respondComplaint(c.id, response.trim(), status)
      setSaved(true)
      onUpdated()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حصل خطأ غير متوقع.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <div className="row-between">
        <strong>شكوى #{c.id}</strong>
        <span className="badge">{COMPLAINT_STATUS_AR[c.status]}</span>
      </div>
      <p className="muted small">
        نوع الشكوى: {c.complaint_type} • عربية رقم {c.vehicle_id}
        {c.daily_task_id ? ` • مهمة #${c.daily_task_id}` : ''}
      </p>
      <p>💬 {c.comment}</p>
      {c.admin_response ? (
        <p className="muted small">الرد الحالي: {c.admin_response}</p>
      ) : null}
      <form onSubmit={(e) => void handleSubmit(e)} className="stack">
        <Field label="نص الرد">
          <textarea rows={3} placeholder="اكتب ردك للعميل…" value={response} onChange={(e) => setResponse(e.target.value)} />
        </Field>
        <Field label="تغيير الحالة">
          <select value={status} onChange={(e) => setStatus(e.target.value as ComplaintStatus)}>
            <option value="open">مفتوحة</option>
            <option value="in_progress">قيد المعالجة</option>
            <option value="resolved">تم حلها</option>
          </select>
        </Field>
        {error ? <ErrorBox message={error} /> : null}
        {saved ? <p className="done-note">✅ تم إرسال الرد للعميل.</p> : null}
        <button className="btn gold small" type="submit" disabled={busy}>
          {busy ? 'جارٍ الإرسال…' : 'إرسال الرد'}
        </button>
      </form>
    </Card>
  )
}

function AdminTasksTab() {
  const [date, setDate] = useState(todayStr())
  const [tasks, setTasks] = useState<WorkerTask[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setTasks(await getAdminTasks(date))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حصل خطأ غير متوقع.')
    } finally {
      setLoading(false)
    }
  }, [date])

  useEffect(() => {
    void load()
  }, [load])

  const doneCount = tasks.filter((t) => t.status === 'completed').length

  return (
    <div className="stack">
      <Field label="تاريخ المهام">
        <input type="date" dir="ltr" value={date} onChange={(e) => setDate(e.target.value || todayStr())} />
      </Field>
      {loading ? (
        <Spinner label="جارٍ تحميل المهام…" />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => void load()} />
      ) : tasks.length === 0 ? (
        <EmptyState icon="🧽" text="مفيش مهام في التاريخ ده." />
      ) : (
        <>
          <p className="muted">
            {tasks.length} مهمة — تم إنجاز {doneCount} • متبقي {tasks.length - doneCount}
          </p>
          {tasks.map((t) => (
            <Card key={t.id} className={t.status === 'completed' ? 'done-card' : ''}>
              <div className="row-between">
                <strong>
                  {t.vehicle?.make_model ?? t.make_model ?? 'عربية'} —{' '}
                  {t.vehicle?.license_plate ?? t.license_plate ?? ''}
                </strong>
                <span className={`badge ${t.status === 'completed' ? 'badge-done' : 'badge-pending'}`}>
                  {t.status === 'completed' ? '✅ تم' : '⏳ معلّقة'}
                </span>
              </div>
              <p className="muted">
                العميل: {t.customer?.name ?? t.customer_name ?? '—'}
                {t.cluster_id != null && t.cluster_id !== '' ? ` • مجموعة ${t.cluster_id}` : ''}
                {t.has_complaint ? ' • ⚠️ عليها شكوى' : ''}
              </p>
            </Card>
          ))}
        </>
      )}
    </div>
  )
}

function UsersTab() {
  const [userId, setUserId] = useState('')
  const [vehicles, setVehicles] = useState<Vehicle[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searchedId, setSearchedId] = useState<number | null>(null)

  async function handleSearch(e: FormEvent) {
    e.preventDefault()
    const id = Number(userId)
    if (!Number.isFinite(id) || id <= 0) {
      setError('اكتب رقم مستخدم صحيح (ID).')
      return
    }
    setLoading(true)
    setError('')
    try {
      setVehicles(await getUserVehicles(id))
      setSearchedId(id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حصل خطأ غير متوقع.')
      setVehicles(null)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="stack">
      <Card className="note-card">
        <p className="muted small">
          عرض فقط — مفيش endpoint في الباك إند بيرجّع قايمة كل المستخدمين لسه، فالبحث هنا برقم
          المستخدم (ID). لو محتاج قايمة كاملة اطلب من فريق الباك إند{' '}
          <code dir="ltr">GET /api/admin/users</code>.
        </p>
      </Card>
      <form onSubmit={(e) => void handleSearch(e)} className="stack">
        <Field label="رقم المستخدم (ID)">
          <input
            type="number"
            min={1}
            dir="ltr"
            placeholder="مثال: 1"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
          />
        </Field>
        <button className="btn gold" type="submit" disabled={loading}>
          {loading ? 'جارٍ البحث…' : 'عرض عربيات المستخدم'}
        </button>
      </form>
      {error ? <ErrorBox message={error} /> : null}
      {vehicles !== null && searchedId !== null ? (
        vehicles.length === 0 ? (
          <EmptyState icon="🚗" text={`المستخدم #${searchedId} معندوش عربيات مسجّلة.`} />
        ) : (
          vehicles.map((v) => (
            <Card key={v.id}>
              <div className="row-between">
                <strong>
                  {v.make_model} — {v.license_plate}
                </strong>
                <span className="badge">{WASH_TYPE_AR[v.wash_type] ?? v.wash_type}</span>
              </div>
              <p className="muted">
                اللون: {v.color} • {v.weekly_frequency} مرات/أسبوع • الأيام:{' '}
                {(v.preferred_days ?? []).join('، ')}
              </p>
              {v.google_maps_url ? (
                <a className="btn small outline" href={v.google_maps_url} target="_blank" rel="noreferrer">
                  📍 موقع الركنة
                </a>
              ) : null}
              {v.location_notes ? <p className="muted small">ملاحظات: {v.location_notes}</p> : null}
            </Card>
          ))
        )
      ) : null}
    </div>
  )
}
