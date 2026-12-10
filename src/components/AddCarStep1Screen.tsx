import { useState } from 'react';
import { Ban, Calendar, Car, Check, ChevronLeft, Droplets } from 'lucide-react';
import type { WashType } from '../types';

export interface AddCarStep1Payload {
  make_model: string;
  license_plate: string;
  color: string;
  wash_type: WashType;
  weekly_frequency: number;
  preferred_days: string[];
}

const DAYS = [
  { key: 'Saturday', label: 'السبت' },
  { key: 'Sunday', label: 'الأحد' },
  { key: 'Monday', label: 'الاثنين' },
  { key: 'Tuesday', label: 'الثلاثاء' },
  { key: 'Wednesday', label: 'الأربعاء' },
  { key: 'Thursday', label: 'الخميس' },
];

export default function AddCarStep1Screen({
  initialMakeModel = '',
  initialLicensePlate = '',
  initialColor = '',
  initialWashType = 'water',
  initialWeeklyFrequency = 1,
  initialPreferredDays = [],
  onSaveAndNext = () => {},
}: {
  initialMakeModel?: string;
  initialLicensePlate?: string;
  initialColor?: string;
  initialWashType?: WashType;
  initialWeeklyFrequency?: number;
  initialPreferredDays?: string[];
  onSaveAndNext?: (payload: AddCarStep1Payload) => void;
}) {
  const [makeModel, setMakeModel] = useState(initialMakeModel);
  const [licensePlate, setLicensePlate] = useState(initialLicensePlate);
  const [color, setColor] = useState(initialColor);
  const [washType, setWashType] = useState<WashType>(initialWashType);
  const [weeklyFrequency, setWeeklyFrequency] = useState(initialWeeklyFrequency);
  const [preferredDays, setPreferredDays] = useState<string[]>(initialPreferredDays);

  const toggleDay = (dayKey: string) => {
    setPreferredDays((prev) =>
      prev.includes(dayKey) ? prev.filter((d) => d !== dayKey) : [...prev, dayKey]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveAndNext({
      make_model: makeModel.trim(),
      license_plate: licensePlate.trim(),
      color: color.trim(),
      wash_type: washType,
      weekly_frequency: Number(weeklyFrequency) || 1,
      preferred_days: preferredDays,
    });
  };

  return (
    <div
      dir="rtl"
      className="w-full max-w-[390px] flex flex-col gap-3"
      style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
    >
      <section className="rounded-[16px] bg-gradient-to-b from-[#1C1C22] via-[#141418] to-[#111115] border border-[rgba(212,175,55,0.32)] p-4 shadow-[0_14px_28px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(245,215,127,0.22)]">
        {/* مؤشر الخطوات */}
        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[rgba(212,175,55,0.18)]">
          <h1 className="text-[20px] font-black text-[#F7F4EB] flex items-center gap-2">
            <Car className="w-5 h-5 text-[#D4AF37]" />
            <span>إضافة عربية — الخطوة 1 من 2</span>
          </h1>
          <span className="shrink-0 rounded-[12px] px-2.5 py-1 text-[12px] font-bold text-[#0B0B0D] bg-[#D4AF37] inline-flex items-center gap-1">
            <Car className="w-3.5 h-3.5" />
            <span>الخطوة 1 من 2: بيانات العربية</span>
          </span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {/* الموديل واللوحة */}
          <div className="rounded-[16px] bg-[#1C1C22] border border-[rgba(212,175,55,0.22)] p-3 flex flex-col gap-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-bold text-[#F7F4EB]">الموديل</span>
              <input
                type="text"
                value={makeModel}
                onChange={(e) => setMakeModel(e.target.value)}
                placeholder="مثال: لانوس 2009 أو تيوتا"
                required
                className="w-full rounded-[12px] bg-[#0B0B0D] text-[#F7F4EB] placeholder-[#B5AE9A]/60 text-[16px] font-bold px-3.5 py-2.5 border border-[rgba(212,175,55,0.32)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#D4AF37]"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-bold text-[#F7F4EB]">رقم اللوحة</span>
              <input
                type="text"
                value={licensePlate}
                onChange={(e) => setLicensePlate(e.target.value)}
                placeholder="مثال: ا ف ن"
                required
                className="w-full rounded-[12px] bg-[#0B0B0D] text-[#F7F4EB] placeholder-[#B5AE9A]/60 text-[16px] font-bold px-3.5 py-2.5 border border-[rgba(212,175,55,0.32)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#D4AF37]"
              />
            </label>
          </div>

          {/* اللون ونوع الغسيل والتكرار */}
          <div className="rounded-[16px] bg-[#1C1C22] border border-[rgba(212,175,55,0.22)] p-3 flex flex-col gap-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-bold text-[#F7F4EB]">اللون</span>
                <input
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder="أسود"
                  className="w-full rounded-[12px] bg-[#0B0B0D] text-[#F7F4EB] placeholder-[#B5AE9A]/60 text-[16px] font-bold px-3 py-2 border border-[rgba(212,175,55,0.32)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#D4AF37]"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-bold text-[#F7F4EB] inline-flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>نوع الغسيل</span>
                </span>
                <select
                  value={washType}
                  onChange={(e) => setWashType(e.target.value === 'dry' ? 'dry' : 'water')}
                  className="w-full rounded-[12px] bg-[#0B0B0D] text-[#F7F4EB] text-[16px] font-bold px-3 py-2 border border-[rgba(212,175,55,0.32)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#D4AF37]"
                >
                  <option value="water">مياه</option>
                  <option value="dry">جاف</option>
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-bold text-[#F7F4EB]">عدد مرات الغسيل أسبوعياً</span>
              <input
                type="number"
                min={1}
                max={6}
                value={weeklyFrequency}
                onChange={(e) => setWeeklyFrequency(Number(e.target.value) || 1)}
                className="w-full rounded-[12px] bg-[#0B0B0D] text-[#F5D77F] text-[16px] font-black px-3.5 py-2 border border-[rgba(212,175,55,0.32)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#D4AF37]"
              />
            </label>
          </div>

          {/* الأيام المفضلة + الجمعة إجازة */}
          <div className="rounded-[16px] bg-[#1C1C22] border border-[rgba(212,175,55,0.22)] p-3 flex flex-col gap-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <div className="text-[13px] font-bold text-[#F7F4EB] flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#D4AF37]" />
              <span>الأيام المفضلة</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {DAYS.map((day) => {
                const selected = preferredDays.includes(day.key);
                return (
                  <button
                    key={day.key}
                    type="button"
                    onClick={() => toggleDay(day.key)}
                    className={`rounded-[12px] py-2 px-2.5 text-[13px] font-bold border flex items-center justify-between gap-1 transition-all cursor-pointer ${
                      selected
                        ? 'bg-gradient-to-b from-[#F5D77F] via-[#D4AF37] to-[#C9A227] text-[#0B0B0D] border-[#F5D77F]/60 shadow-[0_3px_0_#7A5E10,inset_0_1px_0_rgba(255,255,255,0.55)]'
                        : 'bg-[#141418] text-[#B5AE9A] border-[rgba(212,175,55,0.25)] shadow-[0_3px_0_#070709] active:translate-y-[2px]'
                    }`}
                  >
                    <span>{day.label}</span>
                    {selected && <Check className="w-3.5 h-3.5 text-[#0B0B0D] shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div
              aria-disabled="true"
              className="rounded-[12px] bg-[#141418]/80 border border-[rgba(212,175,55,0.16)] px-3 py-2 text-[13px] font-semibold text-[#B5AE9A]/70 flex items-center justify-between gap-2 opacity-75 cursor-not-allowed select-none"
            >
              <span className="inline-flex items-center gap-1.5 font-bold">
                <Ban className="w-4 h-4 text-[#EF4444]" />
                <span>الجمعة (إجازة)</span>
              </span>
              <span className="text-[12px] font-bold">يوم إجازة — لا توجد غسلة</span>
            </div>
          </div>

          <button
            type="submit"
            className="mt-1 w-full rounded-[12px] py-3 px-4 text-[16px] font-black text-[#0B0B0D] bg-gradient-to-b from-[#F5D77F] via-[#D4AF37] to-[#C9A227] border border-[#F5D77F]/60 shadow-[0_5px_0_#7A5E10,0_10px_20px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.55)] active:translate-y-[4px] active:bg-gradient-to-b active:from-[#C9A227] active:to-[#9E7C16] active:shadow-[0_1px_0_#7A5E10,0_4px_10px_rgba(0,0,0,0.8),inset_0_2px_6px_rgba(0,0,0,0.45)] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>حفظ بيانات العربية والانتقال للموقع</span>
            <ChevronLeft className="w-5 h-5" />
          </button>
        </form>
      </section>
    </div>
  );
}
