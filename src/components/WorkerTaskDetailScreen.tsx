import {
  AlertTriangle,
  Camera,
  Car,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  ImagePlus,
  MapPin,
  Phone,
  User,
} from 'lucide-react';

export interface WorkerTaskDetailView {
  task_id: number;
  car_label: string;
  customer_name: string;
  customer_phone: string;
  address: string;
  wash_type: string;
  status: 'pending' | 'completed';
  google_maps_url: string;
  complaint_alert: string | null;
  completion_photo_url: string;
}

interface WorkerTaskDetailScreenProps {
  task: WorkerTaskDetailView;
  photoUrl: string;
  onTakePhoto: () => void;
  onFilePhoto: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCompleteTask: (payload: { task_id: number; photo_url: string }) => void;
  saving?: boolean;
  onBack?: () => void;
}

export function WorkerTaskDetailScreen({
  task,
  photoUrl,
  onTakePhoto,
  onFilePhoto,
  onCompleteTask,
  saving = false,
  onBack,
}: WorkerTaskDetailScreenProps) {
  const isCompleted = task.status === 'completed';
  const canComplete = Boolean(photoUrl.trim()) && !isCompleted && !saving;

  const handleComplete = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!photoUrl.trim()) return;
    onCompleteTask({ task_id: task.task_id, photo_url: photoUrl.trim() });
  };

  return (
    <div
      dir="rtl"
      className="w-full max-w-[390px] flex flex-col gap-3"
      style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
    >
      <section className="rounded-[16px] bg-gradient-to-b from-[#1C1C22] via-[#141418] to-[#111115] border border-[rgba(212,175,55,0.32)] p-4 shadow-[0_14px_28px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(245,215,127,0.22)] flex flex-col gap-3">
        {/* رجوع للمهام */}
        {onBack && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onBack}
              className="text-[13px] font-bold text-[#F5D77F] inline-flex items-center gap-0.5 cursor-pointer bg-transparent border-0 p-0"
            >
              <span>رجوع للمهام</span>
              <ChevronRight className="w-4 h-4 text-[#D4AF37]" />
            </button>
          </div>
        )}

        {/* العنوان وشارة الحالة */}
        <div className="flex flex-col items-center gap-2 pb-3 border-b border-[rgba(212,175,55,0.18)]">
          <h1 className="text-[20px] font-black text-[#F7F4EB] text-center leading-snug">
            تفاصيل غسلة السيارة #{task.task_id}
          </h1>
          <span
            className={`rounded-[12px] px-2.5 py-1 text-[12px] font-bold border inline-flex items-center gap-1 ${
              isCompleted
                ? 'text-[#22C55E] bg-[#22C55E]/15 border-[#22C55E]/50'
                : 'text-[#F5D77F] bg-[#D4AF37]/15 border-[#D4AF37]/50'
            }`}
          >
            {isCompleted ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <Clock className="w-3.5 h-3.5" />
            )}
            <span>{isCompleted ? 'مكتمل' : 'قيد الانتظار'}</span>
          </span>
        </div>

        {/* تنبيه أحمر عند وجود شكوى نشطة */}
        {task.complaint_alert && (
          <div className="rounded-[16px] bg-[#EF4444]/15 border border-[#EF4444] p-3 text-[13px] font-bold text-[#FCA5A5] flex items-start gap-2 shadow-[0_6px_14px_rgba(239,68,68,0.2)]">
            <AlertTriangle className="w-4 h-4 shrink-0 text-[#EF4444] mt-0.5" />
            <span>{task.complaint_alert}</span>
          </div>
        )}

        {/* بيانات المهمة الأساسية */}
        <div className="rounded-[16px] bg-[#1C1C22] border border-[rgba(212,175,55,0.24)] p-3 flex flex-col gap-2.5 text-[13px] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          <div className="flex items-start justify-between gap-2 pb-2 border-b border-[rgba(212,175,55,0.14)]">
            <span className="text-[#B5AE9A] font-semibold inline-flex items-center gap-1.5 shrink-0">
              <Car className="w-4 h-4 text-[#D4AF37]" />
              <span>العربية</span>
            </span>
            <strong className="text-[16px] font-bold text-[#F7F4EB] text-left">
              {task.car_label}
            </strong>
          </div>

          <div className="flex items-start justify-between gap-2 pb-2 border-b border-[rgba(212,175,55,0.14)]">
            <span className="text-[#B5AE9A] font-semibold inline-flex items-center gap-1.5 shrink-0">
              <User className="w-4 h-4 text-[#D4AF37]" />
              <span>العميل</span>
            </span>
            <strong className="font-bold text-[#F7F4EB] text-left">{task.customer_name}</strong>
          </div>

          <div className="flex items-start justify-between gap-2 pb-2 border-b border-[rgba(212,175,55,0.14)]">
            <span className="text-[#B5AE9A] font-semibold inline-flex items-center gap-1.5 shrink-0">
              <Phone className="w-4 h-4 text-[#D4AF37]" />
              <span>رقم الهاتف</span>
            </span>
            <strong dir="ltr" className="font-bold text-[#F5D77F] text-left">
              {task.customer_phone}
            </strong>
          </div>

          <div className="flex items-start justify-between gap-2 pb-2 border-b border-[rgba(212,175,55,0.14)]">
            <span className="text-[#B5AE9A] font-semibold inline-flex items-center gap-1.5 shrink-0">
              <MapPin className="w-4 h-4 text-[#D4AF37]" />
              <span>العنوان</span>
            </span>
            <strong className="font-bold text-[#F7F4EB] text-left">{task.address}</strong>
          </div>

          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[rgba(212,175,55,0.14)]">
            <span className="text-[#B5AE9A] font-semibold">الغسيل</span>
            <strong className="font-bold text-[#F5D77F]">{task.wash_type}</strong>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[#B5AE9A] font-semibold">الحالة</span>
            <strong
              className={`font-bold ${isCompleted ? 'text-[#22C55E]' : 'text-[#F5D77F]'}`}
            >
              {isCompleted ? 'مكتمل' : 'قيد الانتظار'}
            </strong>
          </div>
        </div>

        {/* فتح الموقع في خرائط جوجل (للعامل فقط) */}
        {task.google_maps_url && (
          <a
            href={task.google_maps_url}
            target="_blank"
            rel="noreferrer"
            className="w-full rounded-[12px] py-2.5 px-4 text-[13px] font-bold text-[#F5D77F] bg-gradient-to-b from-[#1C1C22] to-[#141418] border border-[rgba(212,175,55,0.35)] shadow-[0_4px_0_#070709,0_6px_14px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] active:translate-y-[3px] active:bg-[#141418] active:shadow-[0_1px_0_#070709] transition-all inline-flex items-center justify-center gap-2"
          >
            <ExternalLink className="w-4 h-4 text-[#D4AF37]" />
            <span>فتح الموقع في خرائط جوجل</span>
          </a>
        )}

        {/* تصوير وإتمام المهمة */}
        <form onSubmit={handleComplete} className="flex flex-col gap-3">
          <div className="text-[15px] font-bold text-[#F7F4EB] text-center">
            إثبات إتمام الغسيل (مطلوب صورة)
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onTakePhoto}
              className="rounded-[12px] py-2.5 px-3 text-[13px] font-bold text-[#F7F4EB] bg-gradient-to-b from-[#1C1C22] to-[#141418] border border-[rgba(212,175,55,0.35)] shadow-[0_4px_0_#070709,0_6px_14px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] active:translate-y-[3px] active:bg-[#141418] active:shadow-[0_1px_0_#070709] transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Camera className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <span>📷 التقاط صورة الإتمام</span>
            </button>

            <label className="rounded-[12px] py-2.5 px-3 text-[13px] font-bold text-[#F7F4EB] bg-gradient-to-b from-[#1C1C22] to-[#141418] border border-[rgba(212,175,55,0.35)] shadow-[0_4px_0_#070709,0_6px_14px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] active:translate-y-[3px] active:bg-[#141418] active:shadow-[0_1px_0_#070709] transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <ImagePlus className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <span>اختيار صورة</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={onFilePhoto}
                className="hidden"
              />
            </label>
          </div>

          {photoUrl ? (
            <div className="rounded-[16px] overflow-hidden bg-[#1C1C22] border border-[rgba(212,175,55,0.35)] p-2 shadow-[0_6px_16px_rgba(0,0,0,0.7)]">
              <img
                src={photoUrl}
                alt="صورة إتمام الغسلة"
                className="w-full max-h-48 object-cover rounded-[12px]"
              />
            </div>
          ) : (
            <div className="rounded-[16px] border border-dashed border-[rgba(212,175,55,0.4)] bg-[#141418] p-4 text-center text-[13px] font-semibold text-[#B5AE9A]">
              الرجاء تصوير السيارة بعد إتمام الغسيل
            </div>
          )}

          <button
            type="submit"
            disabled={!canComplete}
            className="w-full rounded-[12px] py-3.5 px-4 text-[16px] font-black text-[#0B0B0D] bg-gradient-to-b from-[#F5D77F] via-[#D4AF37] to-[#C9A227] border border-[#F5D77F]/60 shadow-[0_5px_0_#7A5E10,0_10px_20px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.55)] active:translate-y-[4px] active:bg-gradient-to-b active:from-[#C9A227] active:to-[#9E7C16] active:shadow-[0_1px_0_#7A5E10] disabled:opacity-45 disabled:cursor-not-allowed disabled:shadow-none disabled:active:translate-y-0 transition-all cursor-pointer"
          >
            {saving ? 'جارٍ الحفظ…' : 'إتمام المهمة ✓'}
          </button>
        </form>
      </section>
    </div>
  );
}
