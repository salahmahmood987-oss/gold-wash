import React, { useCallback, useEffect, useState } from 'react';
import {
  getAdminComplaints,
  getAdminTasks,
  getAdminUsers,
  registerWorker,
  respondToComplaint,
} from '../api';
import type {
  AdminComplaint,
  AdminTask,
  AdminUserWithVehicles,
  ComplaintStatus,
} from '../types';

export const AdminScreen: React.FC = () => {
  const [tab, setTab] = useState<'tasks' | 'complaints' | 'users'>('tasks');
  const [tasks, setTasks] = useState<AdminTask[]>([]);
  const [complaints, setComplaints] = useState<AdminComplaint[]>([]);
  const [users, setUsers] = useState<AdminUserWithVehicles[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [replyTextById, setReplyTextById] = useState<Record<number, string>>({});
  const [statusById, setStatusById] = useState<Record<number, ComplaintStatus>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  const [workerName, setWorkerName] = useState('');
  const [workerPhone, setWorkerPhone] = useState('');
  const [registeringWorker, setRegisteringWorker] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tasksData, complaintsData, usersData] = await Promise.all([
        getAdminTasks(),
        getAdminComplaints(),
        getAdminUsers(),
      ]);
      setTasks(tasksData);
      setComplaints(complaintsData);
      setUsers(usersData);

      const nextReplies: Record<number, string> = {};
      const nextStatuses: Record<number, ComplaintStatus> = {};
      for (const c of complaintsData) {
        nextReplies[c.id] = c.admin_response || '';
        nextStatuses[c.id] = c.status;
      }
      setReplyTextById(nextReplies);
      setStatusById(nextStatuses);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل بيانات الإدارة.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSendReply = async (complaintId: number) => {
    const responseText = (replyTextById[complaintId] || '').trim();
    const nextStatus = statusById[complaintId] || 'resolved';
    if (!responseText) {
      setError('اكتب نص الرد قبل الحفظ.');
      return;
    }

    setSavingId(complaintId);
    setError(null);
    setFeedback(null);
    try {
      await respondToComplaint(complaintId, {
        admin_response: responseText,
        status: nextStatus,
      });
      setFeedback(`تم حفظ الرد على الشكوى رقم #${complaintId}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ الرد.');
    } finally {
      setSavingId(null);
    }
  };

  const handleRegisterWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const name = workerName.trim();
    const phone = workerPhone.trim();
    if (!name || !phone) {
      setError('اكتب اسم عامل الغسيل ورقم موبايله قبل التسجيل.');
      return;
    }

    setRegisteringWorker(true);
    try {
      const created = await registerWorker({ full_name: name, phone_number: phone });
      setWorkerName('');
      setWorkerPhone('');
      setFeedback(`تم تسجيل عامل الغسيل ${created.full_name} (${created.phone_number}) بنجاح.`);
      await loadAll();
      setTab('users');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'تعذّر تسجيل عامل الغسيل. حاول مرة أخرى.'
      );
    } finally {
      setRegisteringWorker(false);
    }
  };

  return (
    <div className="gw-stack">
      {feedback && <div className="gw-alert gw-alert-success">{feedback}</div>}
      {error && <div className="gw-alert gw-alert-error">{error}</div>}

      <div className="gw-card">
        <h2 className="gw-section-title">تسجيل عامل غسيل</h2>
        <p className="gw-muted">
          سجّل رقم موبايل العامل هنا، وبعدها يدخل من نفس شاشة الدخول برقمه فيظهر له
          تبويبات العامل مباشرة — من غير أي اختيار دور.
        </p>
        <form onSubmit={handleRegisterWorker} className="gw-form">
          <div className="gw-grid-2">
            <label className="gw-field">
              <span>اسم عامل الغسيل</span>
              <input
                type="text"
                value={workerName}
                onChange={(e) => setWorkerName(e.target.value)}
                placeholder="مثال: محمد أحمد"
                required
              />
            </label>

            <label className="gw-field">
              <span>رقم موبايل العامل</span>
              <input
                type="tel"
                dir="ltr"
                value={workerPhone}
                onChange={(e) => setWorkerPhone(e.target.value)}
                placeholder="01012345678"
                required
              />
            </label>
          </div>

          <button type="submit" className="gw-btn gw-btn-gold" disabled={registeringWorker}>
            {registeringWorker ? 'جاري التسجيل...' : 'تسجيل عامل الغسيل'}
          </button>
        </form>
      </div>

      <div className="gw-card">
        <div className="gw-row-between">
          <h2 className="gw-section-title">لوحة تحكم الإدارة</h2>
          <button type="button" className="gw-btn gw-btn-outline" onClick={loadAll}>
            تحديث البيانات
          </button>
        </div>

        <div className="gw-auth-tabs">
          <button
            type="button"
            className={`gw-tab ${tab === 'tasks' ? 'active' : ''}`}
            onClick={() => setTab('tasks')}
          >
            المهام ({tasks.length})
          </button>
          <button
            type="button"
            className={`gw-tab ${tab === 'complaints' ? 'active' : ''}`}
            onClick={() => setTab('complaints')}
          >
            الشكاوى ({complaints.length})
          </button>
          <button
            type="button"
            className={`gw-tab ${tab === 'users' ? 'active' : ''}`}
            onClick={() => setTab('users')}
          >
            المستخدمون والسيارات ({users.length})
          </button>
        </div>

        {loading ? (
          <p className="gw-muted">جاري التحميل...</p>
        ) : tab === 'tasks' ? (
          <div className="gw-car-list">
            {tasks.length === 0 ? (
              <p className="gw-muted">لا توجد مهام مسجلة حالياً.</p>
            ) : (
              tasks.map((t) => (
                <div key={t.id} className="gw-subcard">
                  <div className="gw-row-between">
                    <strong className="gw-gold-text">
                      مهمة #{t.id} — {t.make_model} ({t.license_plate})
                    </strong>
                    <span className="gw-badge">
                      {t.status === 'completed' ? 'مكتمل' : 'قيد الانتظار'}
                    </span>
                  </div>
                  <div className="gw-muted">
                    التاريخ: {t.task_date} — النطاق: #{t.cluster_id ?? '—'} — العميل: {t.customer_name} (
                    {t.customer_phone})
                  </div>
                  {t.has_complaint && (
                    <div className="gw-complaint-tag">مرتبطة بشكوى نشطة</div>
                  )}
                  <a
                    href={t.google_maps_url ?? undefined}
                    target="_blank"
                    rel="noreferrer"
                    className="gw-link-gold"
                  >
                    عرض موقع السيارة
                  </a>
                </div>
              ))
            )}
          </div>
        ) : tab === 'complaints' ? (
          <div className="gw-car-list">
            {complaints.length === 0 ? (
              <p className="gw-muted">لا توجد شكاوى حالياً.</p>
            ) : (
              complaints.map((c) => (
                <div key={c.id} className="gw-subcard">
                  <div className="gw-row-between">
                    <strong className="gw-gold-text">
                      شكوى #{c.id} — {c.make_model} ({c.license_plate})
                    </strong>
                    <span className="gw-badge">{c.status}</span>
                  </div>
                  <div className="gw-muted">
                    العميل: {c.customer_name} ({c.customer_phone}) — النوع: {c.complaint_type}
                  </div>
                  <div className="gw-notes-box">{c.comment}</div>

                  <div className="gw-form">
                    <label className="gw-field">
                      <span>حالة الشكوى</span>
                      <select
                        value={statusById[c.id] || c.status}
                        onChange={(e) =>
                          setStatusById((prev) => ({
                            ...prev,
                            [c.id]: e.target.value as ComplaintStatus,
                          }))
                        }
                      >
                        <option value="open">مفتوحة (open)</option>
                        <option value="in_progress">قيد المعالجة (in_progress)</option>
                        <option value="resolved">تم الحل (resolved)</option>
                      </select>
                    </label>

                    <label className="gw-field">
                      <span>رد الإدارة للعميل</span>
                      <textarea
                        rows={2}
                        value={replyTextById[c.id] ?? ''}
                        onChange={(e) =>
                          setReplyTextById((prev) => ({
                            ...prev,
                            [c.id]: e.target.value,
                          }))
                        }
                        placeholder="اكتب رد الإدارة..."
                      />
                    </label>

                    <button
                      type="button"
                      className="gw-btn gw-btn-gold"
                      disabled={savingId === c.id}
                      onClick={() => handleSendReply(c.id)}
                    >
                      {savingId === c.id ? 'جاري الحفظ...' : 'حفظ الرد وتحديث الحالة'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="gw-car-list">
            {users.map((u) => (
              <div key={u.id} className="gw-subcard">
                <div className="gw-row-between">
                  <strong className="gw-gold-text">
                    {u.full_name} (<span dir="ltr">{u.phone_number}</span>)
                  </strong>
                  <span className="gw-badge">{u.role}</span>
                </div>
                <div className="gw-muted">عدد السيارات: {u.vehicles.length}</div>
                {u.vehicles.map((v) => (
                  <div key={v.id} className="gw-mini-car">
                    • {v.make_model} — لوحة {v.license_plate} —{' '}
                    {v.wash_type === 'dry' ? 'غسيل جاف' : 'غسيل بالمياه'} ({v.weekly_frequency}x)
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
