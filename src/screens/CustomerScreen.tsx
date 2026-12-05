import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { createComplaint, createVehicle, getUserVehicles, updateVehicleLocation } from '../api'
import type { User, Vehicle, WashType } from '../types'
import { COMPLAINT_TYPES, WASH_TYPE_AR, WEEK_DAYS } from '../types'
import { Card, EmptyState, ErrorBox, Field, Spinner } from '../ui'

interface Props {
  user: User
}

function gpsPosition(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('المتصفح أو الجهاز مش بيدعم تحديد الموقع.'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('لازم تسمح للتطبيق بالوصول لموقعك عشان نحدد مكان الركنة.'))
        } else {
          reject(new Error('تعذّر تحديد موقعك — تأكد إن الـ GPS شغال وحاول تاني.'))
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    )
  })
}

export default function CustomerScreen({ user }: Props) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [showComplaintFor, setShowComplaintFor] = useState<number | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setVehicles(await getUserVehicles(user.id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حصل خطأ غير متوقع.')
    } finally {
      setLoading(false)
    }
  }, [user.id])

  useEffect(() => {
    void load()
  }, [load])

  if (loading) return <Spinner label="جارٍ تحميل عربياتك…" />
  if (error) return <ErrorBox message={error} onRetry={() => void load()} />

  return (
    <div className="stack">
      <div className="row-between">
        <h2>🚗 عربياتي</h2>
        <button className="btn gold small" type="button" onClick={() => setShowAdd((v) => !v)}>
          {showAdd ? 'إلغاء' : '＋ إضافة عربية'}
        </button>
      </div>

      {showAdd ? (
        <AddVehicleForm
          userId={user.id}
          onDone={() => {
            setShowAdd(false)
            void load()
          }}
          onCancel={() => setShowAdd(false)}
        />
      ) : null}

      {vehicles.length === 0 ? (
        <EmptyState icon="🚗" text="لسه مضفتش أي عربية — ضيف أول عربية عشان نبدأ نغسلهالك." />
      ) : (
        vehicles.map((v) => (
          <VehicleCard
            key={v.id}
            vehicle={v}
            onComplaint={() => setShowComplaintFor(v.id)}
            onLocationUpdated={() => void load()}
          />
        ))
      )}

      {showComplaintFor !== null ? (
        <ComplaintForm
          userId={user.id}
          vehicleId={showComplaintFor}
          vehicleLabel={
            vehicles.find((v) => v.id === showComplaintFor)?.make_model ?? 'العربية'
          }
          onDone={() => setShowComplaintFor(null)}
          onCancel={() => setShowComplaintFor(null)}
        />
      ) : null}

      <Card className="note-card">
        <h3>🧽 حالة الغسيل</h3>
        <p>
          مواعيد الغسيل بتتحدد من الأيام المفضلة اللي اخترتها لكل عربية (من غير الجمعة).
        </p>
        <p className="muted small">
          حالة الغسيل لحظة بلحظة (اتغسلت ولا لسه) لسه محتاجة endpoint في الباك إند — مثال:{' '}
          <code dir="ltr">GET /api/users/:id/tasks</code> — اطلبه من فريق الباك إند عشان يظهر هنا.
        </p>
      </Card>
    </div>
  )
}

function VehicleCard({
  vehicle: v,
  onComplaint,
  onLocationUpdated,
}: {
  vehicle: Vehicle
  onComplaint: () => void
  onLocationUpdated: () => void
}) {
  const [locBusy, setLocBusy] = useState(false)
  const [locMsg, setLocMsg] = useState('')

  async function refreshLocation() {
    setLocBusy(true)
    setLocMsg('')
    try {
      const { lat, lng } = await gpsPosition()
      await updateVehicleLocation(v.id, lat, lng)
      setLocMsg('✅ تم تحديث موقع الركنة.')
      onLocationUpdated()
    } catch (err) {
      setLocMsg(err instanceof Error ? err.message : 'حصل خطأ غير متوقع.')
    } finally {
      setLocBusy(false)
    }
  }

  const dayNames = (v.preferred_days ?? [])
    .map((d) => WEEK_DAYS.find((w) => w.en === d)?.ar ?? d)
    .join('، ')

  return (
    <Card>
      <div className="row-between">
        <strong>
          {v.make_model} — {v.license_plate}
        </strong>
        <span className="badge">{WASH_TYPE_AR[v.wash_type] ?? v.wash_type}</span>
      </div>
      <p className="muted">
        اللون: {v.color} • {v.weekly_frequency} مرات في الأسبوع
      </p>
      <p className="muted">الأيام المفضلة: {dayNames || '—'}</p>
      {v.location_notes ? <p className="muted">📍 ملاحظات الموقع: {v.location_notes}</p> : null}
      {v.google_maps_url ? (
        <a className="btn small outline" href={v.google_maps_url} target="_blank" rel="noreferrer">
          📍 فتح موقع الركنة على الخريطة
        </a>
      ) : (
        <p className="muted small">مفيش موقع ركنة مسجّل للعربية دي.</p>
      )}
      {locMsg ? <p className="small">{locMsg}</p> : null}
      <div className="btn-row">
        <button className="btn small" type="button" onClick={() => void refreshLocation()} disabled={locBusy}>
          {locBusy ? 'جارٍ تحديد الموقع…' : '📍 تحديث موقع الركنة (GPS)'}
        </button>
        <button className="btn small danger-outline" type="button" onClick={onComplaint}>
          ⚠️ تقديم شكوى
        </button>
      </div>
    </Card>
  )
}

function AddVehicleForm({
  userId,
  onDone,
  onCancel,
}: {
  userId: number
  onDone: () => void
  onCancel: () => void
}) {
  const [makeModel, setMakeModel] = useState('')
  const [plate, setPlate] = useState('')
  const [color, setColor] = useState('')
  const [washType, setWashType] = useState<WashType>('dry')
  const [frequency, setFrequency] = useState(2)
  const [days, setDays] = useState<string[]>(['Saturday', 'Monday', 'Wednesday'])
  const [lat, setLat] = useState('')
  const [lng, setLng] = useState('')
  const [notes, setNotes] = useState('')
  const [gpsBusy, setGpsBusy] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function toggleDay(day: string) {
    setDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]))
  }

  async function useGps() {
    setGpsBusy(true)
    setError('')
    try {
      const { lat: la, lng: ln } = await gpsPosition()
      setLat(String(la))
      setLng(String(ln))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حصل خطأ غير متوقع.')
    } finally {
      setGpsBusy(false)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const latitude = Number(lat)
    const longitude = Number(lng)
    if (!makeModel.trim() || !plate.trim()) {
      setError('اكتب موديل العربية ورقم اللوحة.')
      return
    }
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      setError('لازم تحدد موقع الركنة — دوس «تحديد موقعي بالـ GPS» أو اكتب الإحداثيات يدوياً.')
      return
    }
    if (days.length === 0) {
      setError('اختار يوم واحد على الأقل من الأيام المفضلة.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await createVehicle({
        user_id: userId,
        make_model: makeModel.trim(),
        license_plate: plate.trim(),
        color: color.trim() || 'أسود',
        wash_type: washType,
        weekly_frequency: frequency,
        preferred_days: days,
        latitude,
        longitude,
        location_notes: notes.trim() || undefined,
      })
      onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حصل خطأ غير متوقع.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <h3>إضافة عربية جديدة</h3>
      <form onSubmit={(e) => void handleSubmit(e)} className="stack">
        <Field label="الموديل (الماركة والموديل)">
          <input type="text" placeholder="مثال: تويوتا كورولا 2020" value={makeModel} onChange={(e) => setMakeModel(e.target.value)} />
        </Field>
        <Field label="رقم اللوحة">
          <input type="text" placeholder="مثال: س ع أ 1234" value={plate} onChange={(e) => setPlate(e.target.value)} />
        </Field>
        <Field label="اللون">
          <input type="text" placeholder="مثال: أسود" value={color} onChange={(e) => setColor(e.target.value)} />
        </Field>
        <Field label="نوع الغسيل">
          <div className="segmented">
            <button type="button" className={washType === 'dry' ? 'active' : ''} onClick={() => setWashType('dry')}>
              🧴 غسيل جاف
            </button>
            <button type="button" className={washType === 'water' ? 'active' : ''} onClick={() => setWashType('water')}>
              💧 غسيل بالمياه
            </button>
          </div>
        </Field>
        <Field label="عدد مرات الغسيل في الأسبوع">
          <input
            type="number"
            min={1}
            max={6}
            value={frequency}
            onChange={(e) => setFrequency(Math.max(1, Math.min(6, Number(e.target.value) || 1)))}
          />
        </Field>
        <Field label="الأيام المفضلة (الجمعة مستثناة)">
          <div className="chips">
            {WEEK_DAYS.map((d) => (
              <button
                key={d.en}
                type="button"
                className={`chip ${days.includes(d.en) ? 'active' : ''}`}
                onClick={() => toggleDay(d.en)}
                aria-pressed={days.includes(d.en)}
              >
                {d.ar}
              </button>
            ))}
          </div>
        </Field>
        <Field label="موقع الركنة">
          <div className="btn-row">
            <button className="btn small" type="button" onClick={() => void useGps()} disabled={gpsBusy}>
              {gpsBusy ? 'جارٍ تحديد الموقع…' : '📍 تحديد موقعي بالـ GPS'}
            </button>
          </div>
          <div className="coords-row">
            <input type="number" step="any" dir="ltr" placeholder="خط العرض (Latitude)" value={lat} onChange={(e) => setLat(e.target.value)} />
            <input type="number" step="any" dir="ltr" placeholder="خط الطول (Longitude)" value={lng} onChange={(e) => setLng(e.target.value)} />
          </div>
        </Field>
        <Field label="ملاحظات الموقع (اختياري)">
          <input type="text" placeholder="مثال: قدام العمارة رقم 5، الدور الأرضي" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        {error ? <ErrorBox message={error} /> : null}
        <div className="btn-row">
          <button className="btn gold" type="submit" disabled={busy}>
            {busy ? 'جارٍ الحفظ…' : 'حفظ العربية'}
          </button>
          <button className="btn outline" type="button" onClick={onCancel}>
            إلغاء
          </button>
        </div>
      </form>
    </Card>
  )
}

function ComplaintForm({
  userId,
  vehicleId,
  vehicleLabel,
  onDone,
  onCancel,
}: {
  userId: number
  vehicleId: number
  vehicleLabel: string
  onDone: () => void
  onCancel: () => void
}) {
  const [type, setType] = useState(COMPLAINT_TYPES[0].value)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!comment.trim()) {
      setError('اكتب تعليق يوضح الشكوى.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await createComplaint({
        user_id: userId,
        vehicle_id: vehicleId,
        complaint_type: type,
        comment: comment.trim(),
      })
      setDone(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حصل خطأ غير متوقع.')
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <Card>
        <p>✅ تم تسجيل الشكوى وتنبيه العامل بها — الإدارة هترد عليك قريب.</p>
        <button className="btn gold" type="button" onClick={onDone}>
          تمام
        </button>
      </Card>
    )
  }

  return (
    <Card>
      <h3>⚠️ شكوى على: {vehicleLabel}</h3>
      <form onSubmit={(e) => void handleSubmit(e)} className="stack">
        <Field label="نوع الشكوى">
          <select value={type} onChange={(e) => setType(e.target.value)}>
            {COMPLAINT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.ar}
              </option>
            ))}
          </select>
        </Field>
        <Field label="التعليق">
          <textarea rows={3} placeholder="اشرح اللي حصل…" value={comment} onChange={(e) => setComment(e.target.value)} />
        </Field>
        {error ? <ErrorBox message={error} /> : null}
        <div className="btn-row">
          <button className="btn gold" type="submit" disabled={busy}>
            {busy ? 'جارٍ الإرسال…' : 'إرسال الشكوى'}
          </button>
          <button className="btn outline" type="button" onClick={onCancel}>
            إلغاء
          </button>
        </div>
      </form>
    </Card>
  )
}
