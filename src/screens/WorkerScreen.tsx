import React, { useCallback, useEffect, useState } from 'react';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import {
  completeWorkerTask,
  getWorkerTaskDetail,
  getWorkerTasks,
} from '../api';
import type { User, WorkerTaskDetail, WorkerTaskItem } from '../types';

interface WorkerScreenProps {
  user: User;
}

function getTodayIsoDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export const WorkerScreen: React.FC<WorkerScreenProps> = ({ user }) => {
  const [dateStr, setDateStr] = useState<string>(getTodayIsoDate());
  const [tasks, setTasks] = useState<WorkerTaskItem[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [detail, setDetail] = useState<WorkerTaskDetail | null>(null);
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [loadingList, setLoadingList] = useState<boolean>(false);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);
  const [completing, setCompleting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadTasks = useCallback(async () => {
    setLoadingList(true);
    setError(null);
    try {
      const list = await getWorkerTasks(dateStr, user.id);
      setTasks(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل مهام اليوم.');
    } finally {
      setLoadingList(false);
    }
  }, [dateStr, user.id]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const openTaskDetail = async (taskId: number) => {
    setSelectedTaskId(taskId);
    setPhotoDataUrl('');
    setFeedback(null);
    setError(null);
    setLoadingDetail(true);
    try {
      const info = await getWorkerTaskDetail(taskId);
      setDetail(info);
      if (info.task.completion_photo_url) {
        setPhotoDataUrl(info.task.completion_photo_url);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر فتح تفاصيل المهمة.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleCapturePhoto = async () => {
    setError(null);
    try {
      const photo = await Camera.getPhoto({
        quality: 80,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera,
      });
      if (photo.dataUrl) {
        setPhotoDataUrl(photo.dataUrl);
        setFeedback('تم التقاط صورة السيارة بعد الغسيل.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر فتح الكاميرا أو التقاط الصورة.');
    }
  };

  const handleFileFallback = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
        setFeedback('تم اختيار صورة السيارة.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    if (!photoDataUrl.trim()) {
      setError('يجب التقاط صورة للسيارة بعد الغسيل قبل إتمام المهمة.');
      return;
    }

    setCompleting(true);
    setError(null);
    setFeedback(null);
    try {
      await completeWorkerTask(detail.task.id, photoDataUrl.trim());
      setFeedback('تم تسجيل إتمام الغسلة بنجاح.');
      await loadTasks();
      await openTaskDetail(detail.task.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إتمام المهمة.');
    } finally {
      setCompleting(false);
    }
  };

  const groupedByCluster = tasks.reduce<Record<string, WorkerTaskItem[]>>((acc, item) => {
    const key = item.cluster_id !== null ? `نطاق رقم #${item.cluster_id}` : 'بدون نطاق محدد';
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

  return (
    <div className="gw-stack">
      {feedback && <div className="gw-alert gw-alert-success">{feedback}</div>}
      {error && <div className="gw-alert gw-alert-error">{error}</div>}

      <div className="gw-card">
        <div className="gw-row-between">
          <h2 className="gw-section-title">مهام اليوم حسب النطاق الجغرافي</h2>
          <input
            type="date"
            value={dateStr}
            onChange={(e) => setDateStr(e.target.value)}
            className="gw-date-input"
          />
        </div>

        {loadingList ? (
          <p className="gw-muted">جاري تحميل المهام...</p>
        ) : tasks.length === 0 ? (
          <p className="gw-muted">لا توجد مهام مجدولة لهذا التاريخ.</p>
        ) : (
          <div className="gw-stack">
            {Object.entries(groupedByCluster).map(([clusterLabel, clusterTasks]) => (
              <div key={clusterLabel} className="gw-cluster-block">
                <div className="gw-cluster-header">{clusterLabel}</div>
                <div className="gw-car-list">
                  {clusterTasks.map((t) => (
                    <button
                      key={t.task_id}
                      type="button"
                      className={`gw-task-tile ${selectedTaskId === t.task_id ? 'selected' : ''}`}
                      onClick={() => openTaskDetail(t.task_id)}
                    >
                      <div className="gw-row-between">
                        <strong className="gw-gold-text">
                          {t.make_model} ({t.license_plate})
                        </strong>
                        <span className="gw-badge">
                          {t.status === 'completed' ? 'مكتمل' : 'قيد التنفيذ'}
                        </span>
                      </div>
                      <div className="gw-muted">
                        العميل: {t.customer_name} — {t.wash_type === 'dry' ? 'جاف' : 'مياه'}
                      </div>
                      {t.has_complaint && (
                        <div className="gw-complaint-tag">تنبيه: يوجد شكوى على هذه السيارة</div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {loadingDetail && <div className="gw-card">جاري تحميل تفاصيل السيارة...</div>}

      {detail && !loadingDetail && (
        <div className="gw-card">
          <h2 className="gw-section-title">تفاصيل غسلة السيارة</h2>

          {detail.complaint_alert.has_complaint && (
            <div className="gw-alert gw-alert-danger">
              <strong>تنبيه عاجل: العميل مشتكي على هذه السيارة</strong>
              <div>النوع: {detail.complaint_alert.complaint_type}</div>
              <div>تفاصيل الشكوى: {detail.complaint_alert.comment}</div>
              {detail.complaint_alert.admin_response && (
                <div>رد الإدارة: {detail.complaint_alert.admin_response}</div>
              )}
            </div>
          )}

          <div className="gw-detail-rows">
            <div>
              <strong>السيارة:</strong> {detail.vehicle.make_model} — اللوحة:{' '}
              {detail.vehicle.license_plate} — اللون: {detail.vehicle.color}
            </div>
            <div>
              <strong>نوع الغسيل:</strong>{' '}
              {detail.vehicle.wash_type === 'dry' ? 'غسيل جاف (Dry)' : 'غسيل بالمياه (Water)'}
            </div>
            <div>
              <strong>العميل:</strong> {detail.customer.full_name} —{' '}
              <span dir="ltr">{detail.customer.phone_number}</span>
            </div>
            <div>
              <strong>الإحداثيات:</strong> {detail.vehicle.location_latitude},{' '}
              {detail.vehicle.location_longitude}
            </div>
            <div>
              <strong>ملاحظات الركنة:</strong>{' '}
              {detail.vehicle.location_notes || 'لا توجد ملاحظات إضافية'}
            </div>
          </div>

          <div className="gw-actions-row">
            <a
              href={detail.google_maps_url}
              target="_blank"
              rel="noreferrer"
              className="gw-btn gw-btn-outline"
            >
              فتح الموقع على خرائط جوجل
            </a>
          </div>

          <form onSubmit={handleComplete} className="gw-form">
            <div className="gw-actions-row">
              <button
                type="button"
                className="gw-btn gw-btn-gold"
                onClick={handleCapturePhoto}
              >
                التقاط صورة من الكاميرا
              </button>
              <label className="gw-btn gw-btn-outline">
                اختيار صورة
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileFallback}
                  style={{ display: 'none' }}
                />
              </label>
            </div>

            {photoDataUrl && (
              <div className="gw-photo-preview">
                <img
                  src={photoDataUrl}
                  alt="صورة السيارة بعد الغسيل"
                  className="gw-wash-img"
                />
              </div>
            )}

            <button
              type="submit"
              className="gw-btn gw-btn-gold"
              disabled={completing || !photoDataUrl}
            >
              {completing ? 'جاري الإتمام...' : 'تأكيد إتمام الغسلة'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
