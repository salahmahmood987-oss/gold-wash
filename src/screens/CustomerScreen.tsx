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
  const [latitude, setLatitude] = useState<string>('30.0444');
  const [longitude, setLongitude] = useState<string>('31.2357');
  const [locationNotes, setLocationNotes] = useState<string>('');
  const [submittingCar, setSubmittingCar] = useState(false);
  const [locating, setLocating] = useState(false);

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
      setLatitude(String(pos.coords.latitude.toFixed(6)));
      setLongitude(String(pos.coords.longitude.toFixed(6)));
      setFeedback('تم تحديد موقع الركنة الحالي عبر GPS.');
    } catch (err) {
      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setLatitude(String(pos.coords.latitude.toFixed(6)));
            setLongitude(String(pos.coords.longitude.toFixed(6)));
            setFeedback('تم تحديد موقع الركنة الحالي عبر المتصفح.');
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

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setError(null);

    const latNum = Number(latitude);
    const lngNum = Number(longitude);
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      setError('يرجى إدخال خط عرض وخط طول صحيحين.');
      return;
    }

    const cleanDays = preferredDays.filter((d) => d !== 'Friday');
    if (cleanDays.length === 0) {
      setError('اختر يوماً واحداً على الأقل للغسيل (الجمعة إجازة).');
      return;
    }

    setSubmittingCar(true);
    try {
      const created = await createVehicle({
        user_id: user.id,
        make_model: makeModel,
        license_plate: licensePlate,
        color,
        wash_type: washType,
        weekly_frequency: weeklyFrequency,
        preferred_days: cleanDays,
        latitude: latNum,
        longitude: lngNum,
        location_notes: locationNotes.trim() ? locationNotes.trim() : null,
      });
      setMakeModel('');
      setLicensePlate('');
      setLocationNotes('');
      setComplaintVehicleId(String(created.id));
      setFeedback('تمت إضافة السيارة وحفظ موقع الركنة بنجاح.');
      await loadVehicles();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء إضافة السيارة.');
    } finally {
      setSubmittingCar(false);
    }
  };

  const handleUpdateCarLocation = async (car: Vehicle) => {
    setFeedback(null);
    setError(null);
    const latNum = Number(latitude);
    const lngNum = Number(longitude);
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      setError('أدخل إحداثيات صحيحة أولاً لتحديث موقع السيارة.');
      return;
    }
    try {
      await updateVehicleLocation(car.id, {
        latitude: latNum,
        longitude: lngNum,
        location_notes: locationNotes.trim() ? locationNotes.trim() : car.location_notes,
      });
      setFeedback(`تم تحديث موقع ركنة السيارة (${car.make_model}).`);
      await loadVehicles();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديث الموقع.');
    }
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

  const previewLat = Number(latitude);
  const previewLng = Number(longitude);
  const hasValidPreview = Number.isFinite(previewLat) && Number.isFinite(previewLng);
  const bbox = hasValidPreview
    ? `${(previewLng - 0.008).toFixed(6)},${(previewLat - 0.006).toFixed(6)},${(previewLng + 0.008).toFixed(6)},${(previewLat + 0.006).toFixed(6)}`
    : '';

  return (
    <div className="gw-stack">
      {feedback && <div className="gw-alert gw-alert-success">{feedback}</div>}
      {error && <div className="gw-alert gw-alert-error">{error}</div>}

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

                  {car.location_notes && (
                    <div className="gw-notes-box">ملاحظات الركنة: {car.location_notes}</div>
                  )}

                  <div className="gw-actions-row">
                    <a
                      href={car.google_maps_url}
                      target="_blank"
                      rel="noreferrer"
                      className="gw-link-gold"
                    >
                      فتح موقع السيارة على خرائط جوجل
                    </a>
                    <button
                      type="button"
                      className="gw-btn gw-btn-outline"
                      onClick={() => handleUpdateCarLocation(car)}
                    >
                      تحديث الموقع بالإحداثيات الحالية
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

                  {car.complaints && car.complaints.length > 0 && (
                    <div className="gw-complaints-history">
                      {car.complaints.map((c) => (
                        <div key={c.id} className="gw-complaint-item">
                          <div>
                            <strong>شكوى:</strong> {c.comment} ({c.status})
                          </div>
                          {c.admin_response && (
                            <div className="gw-admin-reply">
                              <strong>رد الإدارة:</strong> {c.admin_response}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="gw-card">
        <h2 className="gw-section-title">إضافة سيارة جديدة وتحديد موقع الركنة</h2>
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
              <span>عدد مرات الغسيل أسبوعياً</span>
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
            <span>الأيام المفضلة للغسيل (الجمعة إجازة ولا يتم الغسيل فيها)</span>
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

          <div className="gw-row-between">
            <span className="gw-gold-text">موقع ركنة السيارة (GPS)</span>
            <button
              type="button"
              className="gw-btn gw-btn-outline"
              onClick={handleFetchGps}
              disabled={locating}
            >
              {locating ? 'جاري تحديد الموقع...' : 'تحديد موقعي الآن عبر GPS'}
            </button>
          </div>

          <div className="gw-grid-2">
            <label className="gw-field">
              <span>خط العرض (Latitude)</span>
              <input
                type="text"
                dir="ltr"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                required
              />
            </label>

            <label className="gw-field">
              <span>خط الطول (Longitude)</span>
              <input
                type="text"
                dir="ltr"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                required
              />
            </label>
          </div>

          {hasValidPreview && (
            <div className="gw-map-box">
              <iframe
                title="معاينة موقع السيارة على الخريطة"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${encodeURIComponent(`${previewLat},${previewLng}`)}`}
                className="gw-map-iframe"
                loading="lazy"
              />
            </div>
          )}

          <label className="gw-field">
            <span>ملاحظات مكان الركنة للفني</span>
            <input
              type="text"
              value={locationNotes}
              onChange={(e) => setLocationNotes(e.target.value)}
              placeholder="مثال: أمام العقار رقم 12 بجوار شجرة"
            />
          </label>

          <button type="submit" className="gw-btn gw-btn-gold" disabled={submittingCar}>
            {submittingCar ? 'جاري الحفظ...' : 'حفظ السيارة'}
          </button>
        </form>
      </div>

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
