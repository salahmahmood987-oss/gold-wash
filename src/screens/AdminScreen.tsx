import { useCallback, useEffect, useState } from 'react';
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
import {
  AdminDashboardScreen,
} from '../components/AdminDashboardScreen';
import type {
  AdminDashboardComplaint,
  AdminDashboardTask,
  AdminDashboardUser,
  RegisterWorkerInput,
  UpdateComplaintInput,
} from '../components/AdminDashboardScreen';

const ROLE_LABELS: Record<string, string> = {
  admin: 'مشرف',
  worker: 'عامل غسيل',
  customer: 'عميل',
};

function mapTask(t: AdminTask): AdminDashboardTask {
  return {
    id: t.id,
    car: t.make_model,
    date: t.task_date,
    cluster_id: t.cluster_id,
    customer: t.customer_name,
    status: t.status,
    has_complaint: t.has_complaint,
  };
}

function mapComplaint(c: AdminComplaint): AdminDashboardComplaint {
  return {
    id: c.id,
    customer: c.customer_name,
    car: c.make_model,
    comment: c.comment,
    status: c.status,
    admin_response: c.admin_response,
  };
}

function mapUser(u: AdminUserWithVehicles): AdminDashboardUser {
  return {
    id: u.id,
    name: u.full_name,
    role: u.role,
    roleLabel: ROLE_LABELS[u.role] ?? u.role,
    phone: u.phone_number,
    cars: (u.vehicles ?? []).map((v) => v.make_model),
  };
}

export function AdminScreen() {
  const [tasks, setTasks] = useState<AdminTask[]>([]);
  const [complaints, setComplaints] = useState<AdminComplaint[]>([]);
  const [users, setUsers] = useState<AdminUserWithVehicles[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const [t, c, u] = await Promise.all([getAdminTasks(), getAdminComplaints(), getAdminUsers()]);
      setTasks(t);
      setComplaints(c);
      setUsers(u);
    } catch {
      setErr('تعذّر تحميل بيانات لوحة المشرف');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function addWorker(input: RegisterWorkerInput): Promise<boolean> {
    setErr('');
    setMsg('');
    const phone = input.phone_number.trim().replace(/[^0-9]/g, '');
    if (
      !input.full_name.trim() ||
      !(/^01[0-9]{9}$/.test(phone) || /^20[0-9]{10}$/.test(phone))
    ) {
      setErr('أدخل اسم العامل ورقم موبايل مصري صحيح');
      return false;
    }
    try {
      await registerWorker({ full_name: input.full_name.trim(), phone_number: phone });
      setMsg('تم تسجيل العامل بنجاح');
      await load();
      return true;
    } catch (err: unknown) {
      setErr(err instanceof Error ? err.message : 'تعذّر تسجيل العامل');
      return false;
    }
  }

  async function changeComplaint(input: UpdateComplaintInput): Promise<boolean> {
    setErr('');
    setMsg('');
    const c = complaints.find((x) => x.id === input.id);
    // السيرفر يشترط نص رد غير فارغ — نستخدم المكتوب، وإلا الرد المحفوظ من قبل.
    const text = input.admin_response.trim() || (c?.admin_response ?? '').trim();
    if (!text) {
      setErr('اكتب رد الإدارة قبل تحديث الشكوى');
      return false;
    }
    try {
      await respondToComplaint(input.id, {
        admin_response: text,
        status: input.status as ComplaintStatus,
      });
      setMsg('تم تحديث الشكوى بنجاح');
      await load();
      return true;
    } catch {
      setErr('تعذّر تحديث الشكوى');
      return false;
    }
  }

  return (
    <div
      dir="rtl"
      className="w-full max-w-[390px] mx-auto flex flex-col gap-3"
      style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
    >
      {loading && (
        <div className="rounded-[12px] bg-[#D4AF37]/15 border border-[rgba(212,175,55,0.4)] px-3 py-2 text-[13px] font-bold text-[#F5D77F]">
          جارٍ تحميل البيانات…
        </div>
      )}
      {err && (
        <div className="rounded-[12px] bg-[#EF4444]/15 border border-[#EF4444]/60 px-3 py-2 text-[13px] font-bold text-[#FCA5A5]">
          {err}
        </div>
      )}
      {msg && (
        <div className="rounded-[12px] bg-[#22C55E]/15 border border-[#22C55E]/50 px-3 py-2 text-[13px] font-bold text-[#86EFAC]">
          {msg}
        </div>
      )}

      <AdminDashboardScreen
        initialTab="tasks"
        tasks={tasks.map(mapTask)}
        complaints={complaints.map(mapComplaint)}
        users={users.map(mapUser)}
        onRegisterWorker={addWorker}
        onUpdateComplaint={changeComplaint}
      />
    </div>
  );
}
