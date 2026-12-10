import { useEffect, useState } from 'react';
import { AlertCircle, Car, MessageSquareWarning, Send } from 'lucide-react';

export interface ComplaintCarItem {
  id: number;
  make_model: string;
  license_plate: string;
}

export interface ComplaintPayload {
  vehicle_id: number;
  complaint_type: string;
  comment: string;
}

const DEFAULT_CARS: ComplaintCarItem[] = [
  { id: 1, make_model: 'لانوس 2009', license_plate: 'ا ف ن' },
  { id: 2, make_model: 'تيوتا', license_plate: 'سعد' },
];

const COMPLAINT_TYPES = [
  { value: 'bad_wash', label: 'جودة الغسيل غير مرضية' },
  { value: 'missed_wash', label: 'لم يتم الغسيل في الموعد' },
  { value: 'parking_issue', label: 'مشكلة في الوصول لمكان الركنة' },
  { value: 'other', label: 'ملاحظة أخرى' },
];

export default function CustomerComplaintsScreen({
  cars = DEFAULT_CARS,
  onSubmitComplaint = () => {},
}: {
  cars?: ComplaintCarItem[];
  onSubmitComplaint?: (payload: ComplaintPayload) => void;
}) {
  const [selectedCarId, setSelectedCarId] = useState(cars[0] ? String(cars[0].id) : '');
  const [complaintType, setComplaintType] = useState(COMPLAINT_TYPES[0].value);
  const [details, setDetails] = useState('');

  // السيارات تأتي من السيرفر بعد التحميل — اختر أول عربية متى ما وصلت.
  useEffect(() => {
    if (cars.length > 0 && !cars.some((c) => String(c.id) === selectedCarId)) {
      setSelectedCarId(String(cars[0].id));
    }
  }, [cars, selectedCarId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cars.length) return;
    onSubmitComplaint({
      vehicle_id: Number(selectedCarId),
      complaint_type: complaintType,
      comment: details.trim(),
    });
    setDetails('');
  };

  return (
    <div
      dir="rtl"
      className="w-full max-w-[390px] flex flex-col gap-3"
      style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
    >
      <section className="rounded-[16px] bg-gradient-to-b from-[#1C1C22] via-[#141418] to-[#111115] border border-[rgba(212,175,55,0.32)] p-4 shadow-[0_14px_28px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(245,215,127,0.22)]">
        <div className="pb-3 mb-3 border-b border-[rgba(212,175,55,0.18)]">
          <h1 className="text-[20px] font-black text-[#F7F4EB] flex items-center gap-2">
            <MessageSquareWarning className="w-5 h-5 text-[#D4AF37]" />
            <span>تقديم شكوى أو ملاحظة</span>
          </h1>
        </div>

        {cars.length === 0 ? (
          <div className="rounded-[16px] bg-[#1C1C22] border border-[rgba(212,175,55,0.28)] p-4 flex items-start gap-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <AlertCircle className="w-5 h-5 shrink-0 text-[#D4AF37] mt-0.5" />
            <p className="text-[13px] font-semibold text-[#B5AE9A] leading-relaxed">
              لا توجد سيارات مسجلة بعد — أضف عربيتك من النموذج بالأعلى لتتمكن من تقديم شكوى
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div className="rounded-[16px] bg-[#1C1C22] border border-[rgba(212,175,55,0.22)] p-3 flex flex-col gap-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-bold text-[#F7F4EB] inline-flex items-center gap-1.5">
                  <Car className="w-4 h-4 text-[#D4AF37]" />
                  <span>اختر السيارة</span>
                </span>
                <select
                  value={selectedCarId}
                  onChange={(e) => setSelectedCarId(e.target.value)}
                  required
                  className="w-full rounded-[12px] bg-[#0B0B0D] text-[#F7F4EB] text-[16px] font-bold px-3.5 py-2.5 border border-[rgba(212,175,55,0.32)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#D4AF37]"
                >
                  {cars.map((car) => (
                    <option key={car.id} value={String(car.id)}>
                      {car.make_model} — {car.license_plate}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-bold text-[#F7F4EB]">نوع الشكوى</span>
                <select
                  value={complaintType}
                  onChange={(e) => setComplaintType(e.target.value)}
                  className="w-full rounded-[12px] bg-[#0B0B0D] text-[#F7F4EB] text-[16px] font-bold px-3.5 py-2.5 border border-[rgba(212,175,55,0.32)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#D4AF37]"
                >
                  {COMPLAINT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <span className="text-[12px] font-semibold text-[#B5AE9A]">
                  غسيل سيئ / غسلة فائتة / مشكلة ركنة / أخرى
                </span>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-bold text-[#F7F4EB]">تفاصيل الشكوى</span>
                <textarea
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="اكتب تفاصيل الشكوى والملاحظات هنا بوضوح…"
                  required
                  className="w-full rounded-[12px] bg-[#0B0B0D] text-[#F7F4EB] placeholder-[#B5AE9A]/60 text-[16px] font-semibold px-3.5 py-2.5 border border-[rgba(212,175,55,0.32)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#D4AF37]"
                />
              </label>
            </div>

            <div className="rounded-[12px] bg-[#D4AF37]/10 border border-[rgba(212,175,55,0.28)] px-3 py-2.5 text-[13px] font-semibold text-[#F5D77F] leading-relaxed flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#D4AF37] mt-0.5" />
              <span>سيتم مراجعة الشكوى فورًا من قبل المشرف والمتابعة معك.</span>
            </div>

            <button
              type="submit"
              className="mt-1 w-full rounded-[12px] py-3 px-4 text-[16px] font-black text-[#0B0B0D] bg-gradient-to-b from-[#F5D77F] via-[#D4AF37] to-[#C9A227] border border-[#F5D77F]/60 shadow-[0_5px_0_#7A5E10,0_10px_20px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.55)] active:translate-y-[4px] active:bg-gradient-to-b active:from-[#C9A227] active:to-[#9E7C16] active:shadow-[0_1px_0_#7A5E10,0_4px_10px_rgba(0,0,0,0.8),inset_0_2px_6px_rgba(0,0,0,0.45)] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>إرسال الشكوى</span>
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
