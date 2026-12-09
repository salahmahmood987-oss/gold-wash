import { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  Droplets,
  MapPin,
  User,
} from 'lucide-react';
import type { WashType } from '../types';

export interface WorkerTaskSummary {
  task_id: number;
  cluster_id: number | null;
  make_model: string;
  license_plate: string;
  wash_type: WashType;
  customer_name: string;
  address: string;
  status: 'pending' | 'completed';
  has_complaint: boolean;
}

interface WorkerTasksScreenProps {
  initialDate: string;
  tasks: WorkerTaskSummary[];
  selectedTaskId: number | null;
  onSelectTask: (taskId: number) => void;
  onDateChange: (date: string) => void;
  loading?: boolean;
}

export function WorkerTasksScreen({
  initialDate,
  tasks,
  selectedTaskId,
  onSelectTask,
  onDateChange,
  loading = false,
}: WorkerTasksScreenProps) {
  const [dateValue, setDateValue] = useState(initialDate);

  const handleDate = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setDateValue(next);
    onDateChange(next);
  };

  const clusters = tasks.reduce<Record<string, WorkerTaskSummary[]>>((acc, item) => {
    const key = item.cluster_id !== null ? String(item.cluster_id) : 'unassigned';
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

  return (
    <div
      dir="rtl"
      className="w-full max-w-[390px] flex flex-col gap-3"
      style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
    >
      <section className="rounded-[16px] bg-gradient-to-b from-[#1C1C22] via-[#141418] to-[#111115] border border-[rgba(212,175,55,0.32)] p-4 shadow-[0_14px_28px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(245,215,127,0.22)]">
        {/* العنوان ومنتقي التاريخ */}
        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[rgba(212,175,55,0.18)]">
          <h1 className="text-[20px] font-black text-[#D4AF37]">مهام اليوم</h1>

          <label className="relative rounded-[12px] bg-[#0B0B0D] border border-[rgba(212,175,55,0.35)] px-3 py-1.5 text-[13px] font-bold text-[#F5D77F] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] inline-flex items-center gap-1.5 cursor-pointer">
            <Calendar className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <input
              type="date"
              value={dateValue}
              onChange={handleDate}
              aria-label="تاريخ المهام"
              className="bg-transparent text-[#F5D77F] text-[13px] font-bold focus:outline-none cursor-pointer"
            />
          </label>
        </div>

        {loading ? (
          <div className="rounded-[16px] bg-[#1C1C22] border border-dashed border-[rgba(212,175,55,0.32)] p-4 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <p className="text-[13px] font-semibold text-[#B5AE9A] leading-relaxed">
              جارٍ تحميل المهام…
            </p>
          </div>
        ) : tasks.length === 0 ? (
          <div className="rounded-[16px] bg-[#1C1C22] border border-dashed border-[rgba(212,175,55,0.32)] p-4 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <p className="text-[13px] font-semibold text-[#B5AE9A] leading-relaxed">
              لا توجد مهام مجدولة في هذا اليوم
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {Object.entries(clusters).map(([clusterId, clusterTasks]) => (
              <div
                key={clusterId}
                className="rounded-[16px] bg-[#141418] border border-[rgba(212,175,55,0.24)] p-3 flex flex-col gap-2.5 shadow-[0_6px_16px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.04)]"
              >
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[rgba(212,175,55,0.15)]">
                  <div className="text-[16px] font-bold text-[#F5D77F] flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    <span>
                      {clusterId === 'unassigned' ? 'بدون نطاق محدد' : `نطاق رقم #${clusterId}`}
                    </span>
                  </div>
                  <span className="rounded-[12px] px-2 py-0.5 text-[12px] font-bold text-[#B5AE9A] bg-[#1C1C22] border border-[rgba(212,175,55,0.22)]">
                    {clusterTasks.length}
                  </span>
                </div>

                {clusterTasks.map((task) => {
                  const isCompleted = task.status === 'completed';
                  const isSelected = selectedTaskId === task.task_id;
                  const washLabel = task.wash_type === 'water' ? 'غسيل مياه' : 'غسيل جاف';

                  return (
                    <button
                      key={task.task_id}
                      type="button"
                      onClick={() => onSelectTask(task.task_id)}
                      className={`w-full text-right rounded-[16px] p-3 border transition-all flex flex-col gap-2 cursor-pointer ${
                        isSelected
                          ? 'bg-gradient-to-b from-[#23232B] to-[#19191F] border-[#D4AF37] shadow-[0_5px_0_#7A5E10,0_10px_20px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(245,215,127,0.28)]'
                          : 'bg-[#1C1C22] border-[rgba(212,175,55,0.25)] shadow-[0_4px_0_#070709,0_6px_14px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.05)] active:translate-y-[3px]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-[16px] font-bold text-[#F7F4EB] flex items-center gap-1.5">
                          <Car className="w-4 h-4 text-[#D4AF37] shrink-0" />
                          <span>
                            {task.make_model}{' '}
                            <span className="text-[#D4AF37] font-black">#{task.task_id}</span>
                          </span>
                        </div>

                        <span
                          className={`shrink-0 rounded-[12px] px-2.5 py-1 text-[12px] font-bold border inline-flex items-center gap-1 ${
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

                      {task.has_complaint && (
                        <div className="rounded-[12px] bg-[#EF4444]/15 border border-[#EF4444]/60 px-2.5 py-1.5 text-[12px] font-bold text-[#FCA5A5] inline-flex items-center gap-1.5 w-fit">
                          <AlertTriangle className="w-3.5 h-3.5 text-[#EF4444] shrink-0" />
                          <span>تنبيه: يوجد شكوى على هذه السيارة</span>
                        </div>
                      )}

                      <div className="rounded-[12px] bg-[#141418] border border-[rgba(212,175,55,0.15)] p-2.5 text-[13px] font-semibold text-[#B5AE9A] flex flex-col gap-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span>
                            اللوحة:{' '}
                            <strong className="text-[#F7F4EB] font-bold">{task.license_plate}</strong>
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#F5D77F] font-bold">
                            <Droplets className="w-3.5 h-3.5 text-[#D4AF37]" />
                            <span>{washLabel}</span>
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                          <span>
                            العميل:{' '}
                            <strong className="text-[#F7F4EB] font-bold">{task.customer_name}</strong>
                          </span>
                        </div>

                        <div className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#D4AF37] shrink-0 mt-0.5" />
                          <span>
                            العنوان:{' '}
                            <strong className="text-[#F7F4EB] font-bold">{task.address}</strong>
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
