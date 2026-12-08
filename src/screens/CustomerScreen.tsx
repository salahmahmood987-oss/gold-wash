import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Geolocation } from '@capacitor/geolocation';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  createComplaint,
  createVehicle,
  getUserVehicles,
  updateVehicleLocation,
} from '../api';
import type { Vehicle } from '../types';

const DAYS = [
  { key: 'Saturday', label: 'السبت' },
  { key: 'Sunday', label: 'الأحد' },
  { key: 'Monday', label: 'الاثنين' },
  { key: 'Tuesday', label: 'الثلاثاء' },
  { key: 'Wednesday', label: 'الأربعاء' },
  { key: 'Thursday', label: 'الخميس' },
  { key: 'Friday', label: 'الجمعة (إجازة)', off: true },
];

// أنواع الشكاوى — نفس القائمة المعتمدة في v2.3.0 (نصوص حرفية يفهمها السيرفر).
const COMPLAINT_TYPES = [
  { id: 'bad_wash', name: 'جودة الغسيل غير مرضية' },
  { id: 'missed_wash', name: 'لم يتم الغسيل في الموعد' },
  { id: 'parking_issue', name: 'مشكلة في الوصول لمكان الركنة' },
  { id: 'other', name: 'ملاحظة أخرى' },
] as const;

export function CustomerScreen({ user }: { user: { id: number } }) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loadingV, setLoadingV] = useState(true);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [createdId, setCreatedId] = useState<number | null>(null);
  const [form, setForm] = useState({
    make_model: '',
    license_plate: '',
    color: '',
    wash_type: 'water' as 'water' | 'dry',
    weekly_frequency: 1,
    preferred_days: [] as string[],
  });
  const [street, setStreet] = useState('');
  const [building, setBuilding] = useState('');
  const [floor, setFloor] = useState('');
  const [apartment, setApartment] = useState('');
  const [landmark, setLandmark] = useState('');
  const [parkingNotes, setParkingNotes] = useState('');
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [locOk, setLocOk] = useState(false);
  const [locSource, setLocSource] = useState<'gps' | 'map' | null>(null);
  const [locBusy, setLocBusy] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [cVehicle, setCVehicle] = useState('');
  const [cType, setCType] = useState('');
  const [cText, setCText] = useState('');

  // خريطة Leaflet الحقيقية لاختيار الموقع — الضغط على نقطة يحددها (من غير أي أرقام ظاهرة).
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const load = useCallback(async () => {
    setLoadingV(true);
    try {
      const v = await getUserVehicles(user.id);
      setVehicles(v);
    } catch {
      setErr('تعذّر تحميل السيارات');
    } finally {
      setLoadingV(false);
    }
  }, [user.id]);
  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!mapOpen || !mapElRef.current || leafletMapRef.current) return;
    const center: L.LatLngExpression =
      lat !== null && lng !== null ? [lat, lng] : [27.1809, 31.1837]; // أسيوط افتراضياً
    const map = L.map(mapElRef.current).setView(center, 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    }).addTo(map);
    const pin = L.divIcon({
      className: 'gw-map-pin',
      html: '<span></span>',
      iconSize: [26, 26],
      iconAnchor: [13, 13],
    });
    map.on('click', (e: L.LeafletMouseEvent) => {
      setLat(Number(e.latlng.lat.toFixed(6)));
      setLng(Number(e.latlng.lng.toFixed(6)));
      setLocOk(true);
      setLocSource('map');
      if (markerRef.current) {
        markerRef.current.setLatLng(e.latlng);
      } else {
        markerRef.current = L.marker(e.latlng, { icon: pin }).addTo(map);
      }
    });
    leafletMapRef.current = map;
    // الحاوية كانت مخفية لحظة الإنشاء — إعادة حساب المقاس بعد الظهور.
    setTimeout(() => map.invalidateSize(), 60);
    return () => {
      map.remove();
      leafletMapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapOpen]);

  function toggleDay(d: string) {
    if (d === 'Friday') return; // الجمعة إجازة — لا تُختار
    setForm((f) => ({
      ...f,
      preferred_days: f.preferred_days.includes(d)
        ? f.preferred_days.filter((x) => x !== d)
        : [...f.preferred_days, d],
    }));
  }

  async function saveStep1(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setMsg('');
    setSaving(true);
    try {
      if (!form.make_model.trim() || !form.license_plate.trim())
        throw new Error('أدخل موديل العربية ورقم اللوحة');
      const v = await createVehicle({
        user_id: user.id,
        ...form,
        latitude: null,
        longitude: null,
        location_notes: null,
      });
      setCreatedId(v.id);
      setVehicles((prev) => [v, ...prev]);
      setMsg('تم حفظ بيانات العربية بنجاح');
      setStep(2);
    } catch (err: any) {
      setErr(err?.message || 'تعذّر حفظ العربية');
    } finally {
      setSaving(false);
    }
  }

  async function gps() {
    setLocBusy(true);
    setErr('');
    try {
      const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000 });
      setLat(pos.coords.latitude);
      setLng(pos.coords.longitude);
      setLocOk(true);
      setLocSource('gps');
    } catch {
      setErr('تعذّر تحديد موقعك — فعّل الـ GPS وحاول مجدداً');
    } finally {
      setLocBusy(false);
    }
  }

  async function saveLocation() {
    if (!createdId) return;
    if (!locOk || lat === null || lng === null) {
      setErr('حدد موقع الركنة أولاً عبر GPS أو من الخريطة');
      return;
    }
    setErr('');
    setMsg('');
    setSaving(true);
    try {
      const parts: string[] = [];
      if (street.trim()) parts.push(`الشارع: ${street.trim()}`);
      if (building.trim()) parts.push(`رقم العمارة: ${building.trim()}`);
      if (floor.trim()) parts.push(`الدور: ${floor.trim()}`);
      if (apartment.trim()) parts.push(`رقم الشقة: ${apartment.trim()}`);
      if (landmark.trim()) parts.push(`علامة مميزة: ${landmark.trim()}`);
      if (parkingNotes.trim()) parts.push(`ملاحظات الركنة: ${parkingNotes.trim()}`);
      const locationNote = parts.join(' | ');
      await updateVehicleLocation(createdId, {
        latitude: lat,
        longitude: lng,
        location_notes: locationNote || null,
      });
      setMsg('تم حفظ موقع الركنة بنجاح');
      await load();
      setStep(1);
      setCreatedId(null);
      setForm({ make_model: '', license_plate: '', color: '', wash_type: 'water', weekly_frequency: 1, preferred_days: [] });
      setStreet('');
      setBuilding('');
      setFloor('');
      setApartment('');
      setLandmark('');
      setParkingNotes('');
      setLat(null);
      setLng(null);
      setLocOk(false);
      setLocSource(null);
      setMapOpen(false);
    } catch (err: any) {
      setErr(err?.message || 'تعذّر حفظ الموقع');
    } finally {
      setSaving(false);
    }
  }

  async function sendComplaint(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setMsg('');
    if (!cVehicle) {
      setErr('لا توجد سيارات مسجلة بعد — أضف عربيتك أولاً لتقديم شكوى');
      return;
    }
    if (!cType) {
      setErr('اختر نوع الشكوى');
      return;
    }
    if (!cText.trim()) {
      setErr('اكتب تفاصيل الشكوى');
      return;
    }
    try {
      await createComplaint({
        user_id: user.id,
        vehicle_id: Number(cVehicle),
        complaint_type: cType,
        comment: cText.trim(),
      });
      setMsg('تم إرسال الشكوى بنجاح');
      setCText('');
    } catch (err: any) {
      setErr(err?.message || 'تعذّر إرسال الشكوى');
    }
  }

  const statusBadge = (v: Vehicle) => {
    const s = v.latest_task?.status;
    if (s === 'completed') return <span className="gw-badge green">مكتمل</span>;
    if (s === 'pending') return <span className="gw-badge">قيد الانتظار</span>;
    return <span className="gw-badge gray">لا توجد غسلة حالية</span>;
  };

  return (
    <div className="gw-stack">
      {err && <div className="gw-alert red">{err}</div>}
      {msg && <div className="gw-alert green">{msg}</div>}

      <section className="gw-card">
        <h2 style={{ marginTop: 0 }}>عربياتي</h2>
        {loadingV ? (
          <div className="gw-note">جارٍ تحميل السيارات…</div>
        ) : vehicles.length === 0 ? (
          <div className="gw-empty">لا توجد سيارات مسجلة بعد — أضف أول عربية من النموذج بالأسفل.</div>
        ) : (
          vehicles.map((v) => (
            <article key={v.id} className="gw-subcard" style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <strong style={{ color: 'var(--gw-gold)' }}>{v.make_model}</strong>
                {statusBadge(v)}
              </div>
              <div className="gw-note" style={{ marginTop: 6 }}>
                اللوحة: {v.license_plate} • اللون: {v.color} • الغسيل:{' '}
                {v.wash_type === 'dry' ? 'جاف' : 'مياه'}
              </div>
              <div className="gw-note">
                التكرار: {v.weekly_frequency} × أسبوعياً • الأيام: {v.preferred_days.map((d) => DAYS.find((x) => x.key === d)?.label ?? d).join('، ') || '—'}
              </div>
              {v.location_notes && (
                <div
                  className="gw-note"
                  style={{ borderInlineStart: '3px solid var(--gw-gold)', paddingInlineStart: 8, marginTop: 6 }}
                >
                  {v.location_notes}
                </div>
              )}
            </article>
          ))
        )}
      </section>

      <section className="gw-card">
        <h2 style={{ marginTop: 0 }}>إضافة عربية جديدة</h2>
        <div className="gw-steps">
          <div className={`gw-step ${step === 1 ? 'active' : ''}`}>1 — بيانات العربية</div>
          <div className={`gw-step ${step === 2 ? 'active' : ''}`}>2 — موقع الركنة</div>
        </div>
        {step === 1 ? (
          <form onSubmit={saveStep1} className="gw-stack">
            <div className="gw-grid cols-2">
              <div>
                <label className="gw-label">الموديل</label>
                <input
                  value={form.make_model}
                  onChange={(e) => setForm({ ...form, make_model: e.target.value })}
                  placeholder="مثال: تويوتا كورولا 2022"
                />
              </div>
              <div>
                <label className="gw-label">رقم اللوحة</label>
                <input
                  value={form.license_plate}
                  onChange={(e) => setForm({ ...form, license_plate: e.target.value })}
                  placeholder="مثال: س ع د 1234"
                />
              </div>
              <div>
                <label className="gw-label">اللون</label>
                <input
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                  placeholder="مثال: أبيض"
                />
              </div>
              <div>
                <label className="gw-label">نوع الغسيل</label>
                <select
                  value={form.wash_type}
                  onChange={(e) => setForm({ ...form, wash_type: e.target.value as 'water' | 'dry' })}
                >
                  <option value="water">مياه</option>
                  <option value="dry">جاف</option>
                </select>
              </div>
              <div>
                <label className="gw-label">عدد مرات الغسيل أسبوعياً</label>
                <input
                  type="number"
                  min={1}
                  max={7}
                  value={form.weekly_frequency}
                  onChange={(e) => setForm({ ...form, weekly_frequency: Number(e.target.value) || 1 })}
                />
              </div>
            </div>
            <div>
              <span className="gw-label">الأيام المفضلة</span>
              <div className="gw-day-grid">
                {DAYS.map((d) => (
                  <label
                    key={d.key}
                    className={`gw-day-chip ${form.preferred_days.includes(d.key) ? 'on' : ''} ${
                      (d as { off?: boolean }).off ? 'disabled' : ''
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={(d as { off?: boolean }).off}
                      checked={form.preferred_days.includes(d.key)}
                      onChange={() => toggleDay(d.key)}
                    />
                    <span>{d.label}</span>
                    {(d as { off?: boolean }).off && <span className="off">يوم إجازة — لا توجد غسلة</span>}
                  </label>
                ))}
              </div>
            </div>
            <button className="gw-btn gw-btn-gold gw-btn-block" disabled={saving}>
              {saving ? 'جارٍ الحفظ…' : 'حفظ بيانات العربية والانتقال للموقع'}
            </button>
          </form>
        ) : (
          <div className="gw-stack">
            <button className="gw-gps" onClick={gps} disabled={locBusy}>
              {locBusy ? 'جارٍ تحديد موقعك…' : '📍 تحديد موقعي الآن'}
            </button>
            <button className="gw-map-link" type="button" onClick={() => setMapOpen((o) => !o)}>
              🗺️ اختر من الخريطة
            </button>
            {mapOpen && (
              <div className="gw-map-box">
                <div ref={mapElRef} className="gw-map-picker" />
                <p className="gw-note" style={{ padding: '0 10px 10px' }}>
                  اضغط على نقطة في الخريطة لاختيار موقع الركنة — لن تظهر أي أرقام إحداثيات.
                </p>
              </div>
            )}
            {locOk && (
              <div className="gw-alert green">
                {locSource === 'map' ? 'تم اختيار الموقع من الخريطة ✓' : 'تم تحديد موقعك بنجاح ✓'}
              </div>
            )}
            <div className="gw-grid cols-2">
              <div>
                <label className="gw-label">اسم الشارع</label>
                <input value={street} onChange={(e) => setStreet(e.target.value)} />
              </div>
              <div>
                <label className="gw-label">رقم العمارة</label>
                <input value={building} onChange={(e) => setBuilding(e.target.value)} />
              </div>
              <div>
                <label className="gw-label">الدور</label>
                <input value={floor} onChange={(e) => setFloor(e.target.value)} />
              </div>
              <div>
                <label className="gw-label">رقم الشقة</label>
                <input value={apartment} onChange={(e) => setApartment(e.target.value)} />
              </div>
              <div>
                <label className="gw-label">علامة مميزة</label>
                <input
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="مثال: بجوار الصيدلية"
                />
              </div>
              <div>
                <label className="gw-label">ملاحظات الركنة</label>
                <input
                  value={parkingNotes}
                  onChange={(e) => setParkingNotes(e.target.value)}
                  placeholder="مثال: العربية واقفة في الجراج"
                />
              </div>
            </div>
            <button
              className="gw-btn gw-btn-gold gw-btn-block"
              onClick={saveLocation}
              disabled={saving || !locOk}
            >
              {saving ? 'جارٍ الحفظ…' : 'حفظ الموقع'}
            </button>
            <button className="gw-btn gw-btn-outline gw-btn-block" onClick={() => setStep(1)}>
              رجوع لبيانات العربية
            </button>
          </div>
        )}
      </section>

      <section className="gw-card">
        <h2 style={{ marginTop: 0 }}>تقديم شكوى</h2>
        <form onSubmit={sendComplaint} className="gw-stack">
          <div>
            <label className="gw-label">السيارة</label>
            {vehicles.length === 0 ? (
              <div className="gw-empty">
                لا توجد سيارات مسجلة بعد — أضف عربيتك من النموذج بالأعلى لتتمكن من تقديم شكوى.
              </div>
            ) : (
              <select value={cVehicle} onChange={(e) => setCVehicle(e.target.value)}>
                <option value="">اختر السيارة</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.make_model} — {v.license_plate}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div>
            <label className="gw-label">نوع الشكوى</label>
            <select value={cType} onChange={(e) => setCType(e.target.value)}>
              <option value="">اختر نوع الشكوى</option>
              {COMPLAINT_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <label className="gw-label">تفاصيل الشكوى</label>
          <textarea
            rows={4}
            value={cText}
            onChange={(e) => setCText(e.target.value)}
            placeholder="اكتب تفاصيل الشكوى هنا…"
          />
          <button className="gw-btn gw-btn-gold gw-btn-block">إرسال الشكوى</button>
        </form>
      </section>
    </div>
  );
}
