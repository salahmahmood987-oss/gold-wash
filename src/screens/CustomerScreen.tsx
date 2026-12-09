import { useCallback, useEffect, useState } from 'react';
import { Geolocation } from '@capacitor/geolocation';
import {
  createComplaint,
  createVehicle,
  getUserVehicles,
  updateVehicleLocation,
} from '../api';
import type { Vehicle } from '../types';
import CustomerCarsScreen from '../components/CustomerCarsScreen';
import type { CustomerCarItem } from '../components/CustomerCarsScreen';
import AddCarStep1Screen from '../components/AddCarStep1Screen';
import type { AddCarStep1Payload } from '../components/AddCarStep1Screen';
import LocationStep2Screen from '../components/LocationStep2Screen';
import type { AddressParts } from '../components/LocationStep2Screen';
import CustomerComplaintsScreen from '../components/CustomerComplaintsScreen';
import type { ComplaintPayload } from '../components/CustomerComplaintsScreen';

const DAYS = [
  { key: 'Saturday', label: 'السبت' },
  { key: 'Sunday', label: 'الأحد' },
  { key: 'Monday', label: 'الاثنين' },
  { key: 'Tuesday', label: 'الثلاثاء' },
  { key: 'Wednesday', label: 'الأربعاء' },
  { key: 'Thursday', label: 'الخميس' },
  { key: 'Friday', label: 'الجمعة (إجازة)', off: true },
];

export function CustomerScreen({ user }: { user: { id: number } }) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loadingV, setLoadingV] = useState(true);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [createdId, setCreatedId] = useState<number | null>(null);
  // مسودة الخطوة 1 — تعيد تعبئة النموذج لو رجع العميل من الخطوة 2 (كما كان).
  const [step1Draft, setStep1Draft] = useState<AddCarStep1Payload | null>(null);
  // مسودة حقول عنوان الخطوة 2 — نفس السبب.
  const [addressDraft, setAddressDraft] = useState<AddressParts | null>(null);
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [locOk, setLocOk] = useState(false);
  const [locBusy, setLocBusy] = useState(false);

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

  const mappedCars: CustomerCarItem[] = vehicles.map((v) => ({
    id: v.id,
    make_model: v.make_model,
    license_plate: v.license_plate,
    color: v.color,
    wash_type: v.wash_type,
    weekly_frequency: v.weekly_frequency,
    preferred_days: v.preferred_days.map((d) => DAYS.find((x) => x.key === d)?.label ?? d),
    status:
      v.latest_task?.status === 'completed'
        ? 'completed'
        : v.latest_task?.status === 'pending'
          ? 'pending'
          : 'none',
    location_notes: v.location_notes,
  }));

  async function saveStep1(payload: AddCarStep1Payload) {
    if (saving) return;
    setErr('');
    setMsg('');
    setSaving(true);
    try {
      if (!payload.make_model.trim() || !payload.license_plate.trim())
        throw new Error('أدخل موديل العربية ورقم اللوحة');
      setStep1Draft(payload);
      const v = await createVehicle({
        user_id: user.id,
        ...payload,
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

  const gps = useCallback(async () => {
    if (locBusy) return;
    setLocBusy(true);
    setErr('');
    try {
      const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000 });
      setLat(pos.coords.latitude);
      setLng(pos.coords.longitude);
      setLocOk(true);
    } catch {
      setErr('تعذّر تحديد موقعك — فعّل الـ GPS وحاول مجدداً');
    } finally {
      setLocBusy(false);
    }
  }, [locBusy]);

  const handleMapPick = useCallback((pickedLat: number, pickedLng: number) => {
    setLat(pickedLat);
    setLng(pickedLng);
    setLocOk(true);
  }, []);

  async function saveLocation(parts: AddressParts) {
    if (!createdId) return;
    if (saving) return;
    if (!locOk || lat === null || lng === null) {
      setErr('حدد موقع الركنة أولاً عبر GPS أو من الخريطة');
      return;
    }
    setErr('');
    setMsg('');
    setSaving(true);
    try {
      const notes: string[] = [];
      if (parts.streetName.trim()) notes.push(`الشارع: ${parts.streetName.trim()}`);
      if (parts.buildingNumber.trim()) notes.push(`رقم العمارة: ${parts.buildingNumber.trim()}`);
      if (parts.floorNumber.trim()) notes.push(`الدور: ${parts.floorNumber.trim()}`);
      if (parts.apartmentNumber.trim()) notes.push(`رقم الشقة: ${parts.apartmentNumber.trim()}`);
      if (parts.landmark.trim()) notes.push(`علامة مميزة: ${parts.landmark.trim()}`);
      if (parts.parkingNotes.trim()) notes.push(`ملاحظات الركنة: ${parts.parkingNotes.trim()}`);
      const locationNote = notes.join(' | ');
      await updateVehicleLocation(createdId, {
        latitude: lat,
        longitude: lng,
        location_notes: locationNote || null,
      });
      setMsg('تم حفظ موقع الركنة بنجاح');
      await load();
      setStep(1);
      setCreatedId(null);
      setStep1Draft(null);
      setAddressDraft(null);
      setLat(null);
      setLng(null);
      setLocOk(false);
    } catch (err: any) {
      setErr(err?.message || 'تعذّر حفظ الموقع');
    } finally {
      setSaving(false);
    }
  }

  async function sendComplaint(payload: ComplaintPayload) {
    setErr('');
    setMsg('');
    if (!payload.vehicle_id) {
      setErr('لا توجد سيارات مسجلة بعد — أضف عربيتك أولاً لتقديم شكوى');
      return;
    }
    if (!payload.comment.trim()) {
      setErr('اكتب تفاصيل الشكوى');
      return;
    }
    try {
      await createComplaint({
        user_id: user.id,
        vehicle_id: payload.vehicle_id,
        complaint_type: payload.complaint_type,
        comment: payload.comment.trim(),
      });
      setMsg('تم إرسال الشكوى بنجاح');
    } catch (err: any) {
      setErr(err?.message || 'تعذّر إرسال الشكوى');
    }
  }

  const createdCar = vehicles.find((v) => v.id === createdId);
  const carLabel = createdCar ? `${createdCar.make_model} — ${createdCar.license_plate}` : '';

  const scrollToAddCar = () => {
    document.getElementById('gw-add-car')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="flex flex-col items-center gap-3">
      {err && <div className="gw-alert red w-full max-w-[390px]">{err}</div>}
      {msg && <div className="gw-alert green w-full max-w-[390px]">{msg}</div>}

      {loadingV ? (
        <div className="gw-alert gold w-full max-w-[390px]">جارٍ تحميل السيارات…</div>
      ) : (
        <CustomerCarsScreen cars={mappedCars} onAddFirstCar={scrollToAddCar} />
      )}

      <div id="gw-add-car" className="w-full max-w-[390px]">
        {step === 1 ? (
          <AddCarStep1Screen
            initialMakeModel={step1Draft?.make_model ?? ''}
            initialLicensePlate={step1Draft?.license_plate ?? ''}
            initialColor={step1Draft?.color ?? ''}
            initialWashType={step1Draft?.wash_type ?? 'water'}
            initialWeeklyFrequency={step1Draft?.weekly_frequency ?? 1}
            initialPreferredDays={step1Draft?.preferred_days ?? []}
            onSaveAndNext={saveStep1}
          />
        ) : (
          <LocationStep2Screen
            carLabel={carLabel}
            initialAddress={addressDraft ?? undefined}
            onAddressChange={setAddressDraft}
            locationSet={locOk}
            gpsBusy={locBusy}
            lat={lat}
            lng={lng}
            onGpsClick={gps}
            onLocationChange={handleMapPick}
            onSaveLocation={saveLocation}
            onBackToStep1={() => setStep(1)}
          />
        )}
      </div>

      <CustomerComplaintsScreen
        cars={vehicles.map((v) => ({
          id: v.id,
          make_model: v.make_model,
          license_plate: v.license_plate,
        }))}
        onSubmitComplaint={sendComplaint}
      />
    </div>
  );
}
