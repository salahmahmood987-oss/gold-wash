import { Car, CheckCircle2, Clock, MapPin, PlusCircle, Sparkles } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type CustomerCarStatus = 'pending' | 'completed' | 'none';

export interface CustomerCarItem {
  id: number;
  make_model: string;
  license_plate: string;
  color: string;
  wash_type: 'water' | 'dry';
  weekly_frequency: number;
  /** Arabic day labels (container maps the stored English keys). */
  preferred_days: string[];
  status: CustomerCarStatus;
  location_notes: string | null;
}

const DEFAULT_CARS: CustomerCarItem[] = [
  {
    id: 1,
    make_model: 'لانوس 2009',
    license_plate: 'ا ف ن',
    color: 'أسود',
    wash_type: 'water',
    weekly_frequency: 2,
    preferred_days: ['السبت', 'الاثنين', 'الأربعاء'],
    status: 'pending',
    location_notes: 'الشارع: مصطفى | رقم العمارة: ١',
  },
  {
    id: 2,
    make_model: 'تيوتا',
    license_plate: 'سعد',
    color: 'أسود',
    wash_type: 'water',
    weekly_frequency: 1,
    preferred_days: ['السبت'],
    status: 'none',
    location_notes: null,
  },
];

const STATUS_META: Record<CustomerCarStatus, { text: string; Icon: LucideIcon; cls: string }> = {
  none: { text: 'لا توجد غسلة حالية', Icon: Sparkles, cls: 'text-[#B5AE9A] bg-[#141418] border-[rgba(212,175,55,0.28)]' },
  pending: { text: 'قيد الانتظار', Icon: Clock, cls: 'text-[#F5D77F] bg-[#D4AF37]/15 border-[#D4AF37]/50' },
  completed: { text: 'مكتمل', Icon: CheckCircle2, cls: 'text-[#22C55E] bg-[#22C55E]/15 border-[#22C55E]/50' },
};

export default function CustomerCarsScreen({
  cars = DEFAULT_CARS,
  onAddFirstCar = () => {},
}: {
  cars?: CustomerCarItem[];
  onAddFirstCar?: () => void;
}) {
  return (
    <div
      dir="rtl"
      className="w-full max-w-[390px] flex flex-col gap-3"
      style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
    >
      <section className="rounded-[16px] bg-gradient-to-b from-[#1C1C22] via-[#141418] to-[#111115] border border-[rgba(212,175,55,0.32)] p-4 shadow-[0_14px_28px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(245,215,127,0.22)]">
        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[rgba(212,175,55,0.18)]">
          <h1 className="text-[20px] font-black text-[#F7F4EB] flex items-center gap-2">
            <Car className="w-5 h-5 text-[#D4AF37]" />
            <span>عربياتي</span>
          </h1>
          <span className="rounded-[12px] px-2.5 py-1 text-[12px] font-bold text-[#F5D77F] bg-[#1C1C22] border border-[rgba(212,175,55,0.32)]">
            {cars.length}
          </span>
        </div>

        {cars.length === 0 ? (
          <div className="rounded-[16px] bg-[#1C1C22] border border-dashed border-[rgba(212,175,55,0.32)] p-4 text-center flex flex-col items-center gap-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <p className="text-[13px] font-semibold text-[#B5AE9A] leading-relaxed">
              لا توجد سيارات مسجلة بعد — أضف أول عربية من النموذج بالأسفل
            </p>
            <button
              type="button"
              onClick={onAddFirstCar}
              className="rounded-[12px] py-2.5 px-4 text-[13px] font-black text-[#0B0B0D] bg-gradient-to-b from-[#F5D77F] via-[#D4AF37] to-[#C9A227] border border-[#F5D77F]/60 shadow-[0_4px_0_#7A5E10,0_8px_16px_rgba(0,0,0,0.7)] active:translate-y-[3px] active:bg-gradient-to-b active:from-[#C9A227] active:to-[#9E7C16] active:shadow-[0_1px_0_#7A5E10] transition-all inline-flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>إضافة عربية</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {cars.map((car) => {
              const st = STATUS_META[car.status] || STATUS_META.none;
              const StatusIcon = st.Icon;
              const washLabel = car.wash_type === 'dry' ? 'جاف' : 'مياه';

              return (
                <article
                  key={car.id}
                  className="rounded-[16px] bg-[#1C1C22] border border-[rgba(212,175,55,0.32)] p-3.5 shadow-[0_8px_18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(245,215,127,0.16)] flex flex-col gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-[16px] font-bold text-[#F7F4EB] leading-snug">
                      {car.make_model}
                    </h2>
                    <span
                      className={`shrink-0 rounded-[12px] px-2.5 py-1 text-[12px] font-bold border inline-flex items-center gap-1 ${st.cls}`}
                    >
                      <StatusIcon className="w-3.5 h-3.5" />
                      <span>{st.text}</span>
                    </span>
                  </div>

                  <div className="rounded-[12px] bg-[#141418] border border-[rgba(212,175,55,0.16)] p-2.5 text-[13px] font-semibold text-[#B5AE9A] flex flex-col gap-1.5">
                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                      <span>
                        اللوحة: <strong className="text-[#F7F4EB] font-bold">{car.license_plate}</strong>
                      </span>
                      <span>
                        اللون: <strong className="text-[#F7F4EB] font-bold">{car.color}</strong>
                      </span>
                      <span>
                        الغسيل: <strong className="text-[#F5D77F] font-bold">{washLabel}</strong>
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                      <span>
                        عدد الغسلات:{' '}
                        <strong className="text-[#F7F4EB] font-bold">
                          {car.weekly_frequency} × أسبوعياً
                        </strong>
                      </span>
                      <span>
                        أيام الغسيل:{' '}
                        <strong className="text-[#F7F4EB] font-bold">
                          {car.preferred_days.join('، ')}
                        </strong>
                      </span>
                    </div>
                  </div>

                  {car.location_notes && (
                    <div className="rounded-[12px] bg-[#141418] border border-[rgba(212,175,55,0.2)] border-r-4 border-r-[#D4AF37] px-3 py-2 text-[13px] font-semibold text-[#F7F4EB] flex items-start gap-1.5">
                      <MapPin className="w-4 h-4 shrink-0 text-[#D4AF37] mt-0.5" />
                      <span>العنوان: {car.location_notes}</span>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {cars.length > 0 && (
          <button
            type="button"
            onClick={onAddFirstCar}
            className="mt-3 w-full rounded-[12px] py-3 px-4 text-[16px] font-black text-[#0B0B0D] bg-gradient-to-b from-[#F5D77F] via-[#D4AF37] to-[#C9A227] border border-[#F5D77F]/60 shadow-[0_5px_0_#7A5E10,0_10px_20px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.55)] active:translate-y-[4px] active:bg-gradient-to-b active:from-[#C9A227] active:to-[#9E7C16] active:shadow-[0_1px_0_#7A5E10,0_4px_10px_rgba(0,0,0,0.8),inset_0_2px_6px_rgba(0,0,0,0.45)] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <PlusCircle className="w-5 h-5" />
            <span>إضافة عربية جديدة</span>
          </button>
        )}
      </section>
    </div>
  );
}
