// Gold Wash — CustomerScreen.tsx من جيميناي (2026-12-07 ~18:29) — الفلو الجديد خطوتين
// المصدر: محادثة Gemini https://gemini.google.com/app/a804ec2afec3b2c1
// كود جيميناي حرفياً كما سلّمه. ملاحظات التنفيذ:
// - بيبعت latitude: null و longitude: null في createVehicle — الباك إند لازم يقبل null
//   (POST /vehicles) و api.ts لازم تتعدل لـ number | null.
// - بيستخدم car.latest_task?.status و car.latest_task.completion_photo_url —
//   اتأكد إن VehicleTaskSummary في src/types.ts فيها الحقلين دول.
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

  // الخطوة 1: بيانات السيارة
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
  const [submittingCar, setSubmittingCar] = useState(false);

  // الخطوة 2: تحديد موقع الركنة للسيارة المضافة حديثاً أو للتعديل
  const [activeVehicleIdForLocation, setActiveVehicleIdForLocation] = useState<number | null>(null);
  const [streetName, setStreetName] = useState('');
  const [buildingNumber, setBuildingNumber] = useState('');
  const [landmark, setLandmark] = useState('');
  const [parkingNotes, setParkingNotes] = useState('');

  // الإحداثيات محفوظة مخفية في الخلفية لخدمة الغسّال
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [gpsSuccess, setGpsSuccess] = useState(false);
  const [locating, setLocating] = useState(false);
  const [submittingLocation, setSubmittingLocation] = useState(false);

  // الشكاوى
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

  // 1. التقاط إحداثيات GPS صامتاً في الخلفية بدون أرقام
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
      setLatitude(Number(pos.coords.latitude.toFixed(6)));
      setLongitude(Number(pos.coords.longitude.toFixed(6)));
      setGpsSuccess(true);
      setFeedback('تم تحديد موقعك الحالي عبر GPS بنجاح.');
    } catch (err) {
      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setLatitude(Number(pos.coords.latitude.toFixed(6)));
            setLongitude(Number(pos.coords.longitude.toFixed(6)));
            setGpsSuccess(true);
            setFeedback('تم تحديد موقعك الحالي عبر المتصفح بنجاح.');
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

  // 2. الخطوة الأولى: حفظ بيانات العربية فقط (بدون طلب موقع)
  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setError(null);

    const cleanDays = preferredDays.filter((d) => d !== 'Friday');
    if (cleanDays.length === 0) {
      setError('اختر يوماً واحداً على الأقل للغسيل (الجمعة إجازة).');
      return;
    }

    setSubmittingCar(true);
    try {
      // إرسال الحقول كـ undefined/null للإحداثيات الحسابية لحين خطوة الموقع
      const payload: any = {
        user_id: user.id,
        make_model: makeModel,
        license_plate: licensePlate,
        color,
        wash_type: washType,
        weekly_frequency: weeklyFrequency,
        preferred_days: cleanDays,
        latitude: null,
        longitude: null,
        location_notes: null,
      };

      const created = await createVehicle(payload);
      setMakeModel('');
      setLicensePlate('');
      setComplaintVehicleId(String(created.id));

      // الانتقال التلقائي للخطوة الثانية (تحديد موقع العربية المسجلة)
      setActiveVehicleIdForLocation(created.id);
      setGpsSuccess(false);
      setLatitude(null);
      setLongitude(null);
      setStreetName('');
      setBuildingNumber('');
      setLandmark('');
      setParkingNotes('');

      setFeedback('تم حفظ العربية بنجاح! يرجى الآن تحديد عنوان ومكان ركنتها بالأسفل.');
      await loadVehicles();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء إضافة السيارة.');
    } finally {
      setSubmittingCar(false);
    }
  };

  // 3. الخطوة الثانية: حفظ عنوان وموقع الركنة المجمّع في location_notes
  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVehicleIdForLocation) {
      setError('يرجى اختيار السيارة أولاً لتحديد موقعها.');
      return;
    }

    if (!gpsSuccess || latitude === null || longitude === null) {
      setError('يرجى الضغط على زر «تحديد موقعي الآن عبر GPS» أولاً.');
      return;
    }

    setSubmittingLocation(true);
    setFeedback(null);
    setError(null);

    // تجميع الحقول النصية في نص واحد مجمّع يقرأه الغسّال بوضوح
    const fullNotesParts = [];
    if (streetName.trim()) fullNotesParts.push(`الشارع: ${streetName.trim()}`);
    if (buildingNumber.trim()) fullNotesParts.push(`رقم العمارة: ${buildingNumber.trim()}`);
    if (landmark.trim()) fullNotesParts.push(`علامة مميزة: ${landmark.trim()}`);
    if (parkingNotes.trim()) fullNotesParts.push(`ملاحظات الركنة: ${parkingNotes.trim()}`);

    const combinedLocationNotes = fullNotesParts.join(' | ');

    try {
      await updateVehicleLocation(activeVehicleIdForLocation, {
        latitude,
        longitude,
        location_notes: combinedLocationNotes || null,
      });

      setFeedback('تم حفظ موقع وتفاصيل مكان الركنة للسيارة بنجاح.');
      setActiveVehicleIdForLocation(null);
      setGpsSuccess(false);
      setLatitude(null);
      setLongitude(null);
      await loadVehicles();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ موقع السيارة.');
    } finally {
      setSubmittingLocation(false);
    }
  };

  // بدء تعديل موقع سيارة قائمة من القائمة
  const startUpdateCarLocation = (car: Vehicle) => {
    setActiveVehicleIdForLocation(car.id);
    setGpsSuccess(false);
    setLatitude(null);
    setLongitude(null);
    setStreetName('');
    setBuildingNumber('');
    setLandmark('');
    setParkingNotes(car.location_notes || '');
    setFeedback(`قم بتحديث عنوان وموقع ركنة السيارة (${car.make_model}).`);

    // سحب بصري لسلسلة التعديل
    window.scrollTo({ top: document.body.scrollHeight / 2, behavior: 'smooth' });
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

  return (
    <div className="gw-stack">
      {feedback && <div className="gw-alert gw-alert-success">{feedback}</div>}
      {error && <div className="gw-alert gw-alert-error">{error}</div>}

      {/* 1. قائمة السيارات المسجلة */}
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

                  {car.location_notes ? (
                    <div className="gw-notes-box">
                      <strong>تفاصيل العنوان والركنة:</strong> {car.location_notes}
                    </div>
                  ) : (
                    <div className="gw-muted" style={{ color: '#fca5a5' }}>
                      ⚠️ لم يتم تحديد موقع الركنة لهذه السيارة بعد.
                    </div>
                  )}

                  <div className="gw-actions-row">
                    <button
                      type="button"
                      className="gw-btn gw-btn-outline gw-btn-small"
                      onClick={() => startUpdateCarLocation(car)}
                    >
                      تحديد أو تحديث مكان الركنة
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
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. الخطوة الأولى: إضافة سيارة جديدة (بيانات فقط) */}
      <div className="gw-card">
        <h2 className="gw-section-title">إضافة سيارة جديدة (الخطوة 1 من 2)</h2>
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
              <span>التكرار أسبوعياً</span>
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
            <span>الأيام المفضلة للغسيل (الجمعة إجازة)</span>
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

          <button type="submit" className="gw-btn gw-btn-gold" disabled={submittingCar}>
            {submittingCar ? 'جاري الحفظ...' : 'حفظ السيارة والانتقال لتحديد الموقع ⬅'}
          </button>
        </form>
      </div>

      {/* 3. الخطوة الثانية: تحديد موقع وعنوان الركنة للسيارة */}
      {activeVehicleIdForLocation && (
        <div className="gw-card" style={{ borderColor: 'var(--gw-gold)' }}>
          <h2 className="gw-section-title">
            تحديد موقع وركنة السيارة (الخطوة 2 من 2)
          </h2>
          <p className="gw-muted">
            حدد موقعك الحالي عبر زر GPS واكتب تفاصيل العنوان ليصلك عامل الغسيل بدقة.
          </p>

          <form onSubmit={handleSaveLocation} className="gw-form">
            <button
              type="button"
              className={`gw-btn gw-gps-btn ${gpsSuccess ? 'located' : ''}`}
              onClick={handleFetchGps}
              disabled={locating}
            >
              {locating
                ? 'جاري تحديد موقعك الجغرافي...'
                : gpsSuccess
                  ? 'تم تحديد موقعك بنجاح ✓ (اضغط لإعادة التحديد)'
                  : '📍 تحديد موقعي الآن عبر GPS'}
            </button>

            <div className="gw-grid-2">
              <label className="gw-field">
                <span>اسم الشارع</span>
                <input
                  type="text"
                  value={streetName}
                  onChange={(e) => setStreetName(e.target.value)}
                  placeholder="مثال: شارع مصطفى النحاس"
                  required
                />
              </label>

              <label className="gw-field">
                <span>رقم العمارة / المبنى</span>
                <input
                  type="text"
                  value={buildingNumber}
                  onChange={(e) => setBuildingNumber(e.target.value)}
                  placeholder="مثال: عمارة رقم 14"
                  required
                />
              </label>
            </div>

            <label className="gw-field">
              <span>علامة مميزة قريبة</span>
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="مثال: بجوار صيدلية العزبي / أمام مسجد الإيمان"
              />
            </label>

            <label className="gw-field">
              <span>ملاحظات مكان الركنة للفني</span>
              <input
                type="text"
                value={parkingNotes}
                onChange={(e) => setParkingNotes(e.target.value)}
                placeholder="مثال: ركنة الصف الثاني خلف الشجرة / الجراج السفلي"
              />
            </label>

            <button
              type="submit"
              className="gw-btn gw-btn-gold"
              disabled={submittingLocation || !gpsSuccess}
            >
              {submittingLocation ? 'جاري حفظ الموقع...' : 'حفظ الموقع والعنوان النهائي'}
            </button>
          </form>
        </div>
      )}

      {/* 4. تقديم شكوى */}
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
