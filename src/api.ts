import { API_BASE_URL } from './config';
import type {
  AdminComplaint,
  AdminTask,
  AdminUserWithVehicles,
  ComplaintStatus,
  User,
  Vehicle,
  WashType,
  WorkerTaskDetail,
  WorkerTaskItem,
} from './types';

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      data && typeof data.error === 'string' ? data.error : 'حدث خطأ أثناء الاتصال بالخادم.';
    throw new Error(message);
  }
  return data as T;
}

export async function loginByPhone(phoneNumber: string): Promise<User> {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone_number: phoneNumber }),
  });
  const data = await parseJsonResponse<{ user: User }>(res);
  return data.user;
}

export async function registerUser(payload: {
  full_name: string;
  phone_number: string;
  role: 'customer' | 'worker';
}): Promise<User> {
  const res = await fetch(`${API_BASE_URL}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonResponse<{ user: User }>(res);
  return data.user;
}

export async function getUserVehicles(userId: number): Promise<Vehicle[]> {
  const res = await fetch(`${API_BASE_URL}/users/${userId}/vehicles`);
  const data = await parseJsonResponse<{ vehicles: Vehicle[] }>(res);
  return data.vehicles;
}

export async function createVehicle(payload: {
  user_id: number;
  make_model: string;
  license_plate: string;
  color: string;
  wash_type: WashType;
  weekly_frequency: number;
  preferred_days: string[];
  latitude: number;
  longitude: number;
  location_notes: string | null;
}): Promise<Vehicle> {
  const res = await fetch(`${API_BASE_URL}/vehicles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonResponse<{ vehicle: Vehicle }>(res);
  return data.vehicle;
}

export async function updateVehicleLocation(
  vehicleId: number,
  payload: {
    latitude: number;
    longitude: number;
    location_notes: string | null;
  }
): Promise<Vehicle> {
  const res = await fetch(`${API_BASE_URL}/vehicles/${vehicleId}/location`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonResponse<{ vehicle: Vehicle }>(res);
  return data.vehicle;
}

export async function createComplaint(payload: {
  user_id: number;
  vehicle_id: number;
  daily_task_id?: number | null;
  complaint_type: string;
  comment: string;
}): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/complaints`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  await parseJsonResponse<{ complaint: unknown }>(res);
}

export async function getWorkerTasks(dateStr: string, workerId?: number): Promise<WorkerTaskItem[]> {
  const query = new URLSearchParams({ date: dateStr });
  if (workerId) {
    query.set('worker_id', String(workerId));
  }
  const res = await fetch(`${API_BASE_URL}/worker/tasks?${query.toString()}`);
  const data = await parseJsonResponse<{ tasks: WorkerTaskItem[] }>(res);
  return data.tasks;
}

export async function getWorkerTaskDetail(taskId: number): Promise<WorkerTaskDetail> {
  const res = await fetch(`${API_BASE_URL}/worker/tasks/${taskId}`);
  return parseJsonResponse<WorkerTaskDetail>(res);
}

export async function completeWorkerTask(
  taskId: number,
  completionPhotoUrl: string
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/worker/tasks/${taskId}/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ completion_photo_url: completionPhotoUrl }),
  });
  await parseJsonResponse<{ task: unknown }>(res);
}

export async function getAdminTasks(): Promise<AdminTask[]> {
  const res = await fetch(`${API_BASE_URL}/admin/tasks`);
  const data = await parseJsonResponse<{ tasks: AdminTask[] }>(res);
  return data.tasks;
}

export async function getAdminComplaints(): Promise<AdminComplaint[]> {
  const res = await fetch(`${API_BASE_URL}/admin/complaints`);
  const data = await parseJsonResponse<{ complaints: AdminComplaint[] }>(res);
  return data.complaints;
}

export async function getAdminUsers(): Promise<AdminUserWithVehicles[]> {
  const res = await fetch(`${API_BASE_URL}/admin/users`);
  const data = await parseJsonResponse<{ users: AdminUserWithVehicles[] }>(res);
  return data.users;
}

export async function respondToComplaint(
  complaintId: number,
  payload: {
    admin_response: string;
    status: ComplaintStatus;
  }
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/complaints/${complaintId}/respond`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  await parseJsonResponse<{ complaint: unknown }>(res);
}
