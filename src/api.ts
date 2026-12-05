import { API_BASE_URL, API_URL_IS_PLACEHOLDER } from './config'
import type {
  Complaint,
  CreateComplaintInput,
  CreateVehicleInput,
  TaskDetail,
  User,
  Vehicle,
  WorkerTask,
} from './types'

/** خطأ API برسالة عربية جاهزة للعرض للمستخدم مباشرة. */
export class ApiError extends Error {
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (API_URL_IS_PLACEHOLDER) {
    throw new ApiError(
      'رابط الباك إند لسه مش متظبط — غيّر API_BASE_URL في src/config.ts لرابط السيرفر الحقيقي.',
    )
  }

  let res: Response
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers ?? {}),
      },
    })
  } catch {
    throw new ApiError('تعذّر الاتصال بالسيرفر — تأكد من الإنترنت وحاول تاني.')
  }

  let data: unknown = null
  try {
    data = await res.json()
  } catch {
    // الرد مش JSON — نكمّل برسالة عامة حسب الحالة
  }

  if (!res.ok) {
    const serverMsg =
      data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : null
    if (res.status === 404) {
      throw new ApiError(serverMsg ?? 'الحاجة المطلوبة مش موجودة.', 404)
    }
    if (res.status === 400) {
      throw new ApiError(serverMsg ?? 'البيانات المُرسلة ناقصة أو غلط.', 400)
    }
    throw new ApiError(serverMsg ?? `حصل خطأ في السيرفر (كود ${res.status}) — حاول تاني.`, res.status)
  }

  return data as T
}

/** بعض الـ routes بترجّع مصفوفة مباشرة، وبعضها بيرجّع {tasks: [...]} أو {vehicles: [...]} */
function asList<T>(data: unknown, key: string): T[] {
  if (Array.isArray(data)) return data as T[]
  if (data && typeof data === 'object' && key in data) {
    const list = (data as Record<string, unknown>)[key]
    if (Array.isArray(list)) return list as T[]
  }
  return []
}

/** تاريخ اليوم بصيغة YYYY-MM-DD (بتوقيت الجهاز). */
export function todayStr(offsetDays = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/* ---------- Auth / users ---------- */

/** الدخول برقم التليفون. بيرمي ApiError بكود 404 لو الرقم مش مسجّل. */
export async function login(phone_number: string): Promise<User> {
  const data = await request<{ user: User }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ phone_number }),
  })
  if (!data.user) throw new ApiError('رد السيرفر ناقص — مفيش بيانات مستخدم.')
  return data.user
}

/** إنشاء حساب عميل جديد (role دايماً customer في الباك إند). */
export async function registerUser(full_name: string, phone_number: string): Promise<User> {
  const data = await request<{ user: User }>('/users', {
    method: 'POST',
    body: JSON.stringify({ full_name, phone_number }),
  })
  if (!data.user) throw new ApiError('رد السيرفر ناقص — مفيش بيانات مستخدم.')
  return data.user
}

/** عربيات مستخدم معيّن. */
export async function getUserVehicles(userId: number): Promise<Vehicle[]> {
  const data = await request<unknown>(`/users/${userId}/vehicles`)
  return asList<Vehicle>(data, 'vehicles')
}

/* ---------- Vehicles ---------- */

export async function createVehicle(input: CreateVehicleInput): Promise<Vehicle> {
  const data = await request<{ vehicle: Vehicle }>('/vehicles', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  if (!data.vehicle) throw new ApiError('رد السيرفر ناقص — العربية متسجّلتش.')
  return data.vehicle
}

export async function updateVehicleLocation(
  vehicleId: number,
  latitude: number,
  longitude: number,
  location_notes?: string,
): Promise<Vehicle> {
  const data = await request<{ vehicle: Vehicle }>(`/vehicles/${vehicleId}/location`, {
    method: 'PUT',
    body: JSON.stringify({ latitude, longitude, location_notes }),
  })
  if (!data.vehicle) throw new ApiError('رد السيرفر ناقص — الموقع متسجّلش.')
  return data.vehicle
}

/* ---------- Worker ---------- */

export async function getWorkerTasks(date: string): Promise<WorkerTask[]> {
  const data = await request<unknown>(`/worker/tasks?date=${encodeURIComponent(date)}`)
  return asList<WorkerTask>(data, 'tasks')
}

export async function getTaskDetail(taskId: number): Promise<TaskDetail> {
  const data = await request<TaskDetail>(`/worker/tasks/${taskId}`)
  if (!data.task || !data.vehicle) throw new ApiError('رد السيرفر ناقص — بيانات المهمة مش كاملة.')
  return data
}

/**
 * إتمام المهمة. الصورة بتتبعت كـ base64 data URL في completion_photo_url
 * لأن مفيش endpoint رفع صور ولا Storage في الباك إند.
 */
export async function completeTask(taskId: number, completion_photo_url: string): Promise<void> {
  await request(`/worker/tasks/${taskId}/complete`, {
    method: 'POST',
    body: JSON.stringify({ completion_photo_url }),
  })
}

/* ---------- Complaints ---------- */

export async function createComplaint(input: CreateComplaintInput): Promise<Complaint> {
  const data = await request<{ complaint: Complaint }>('/complaints', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  if (!data.complaint) throw new ApiError('رد السيرفر ناقص — الشكوى متسجّلتش.')
  return data.complaint
}

export async function respondComplaint(
  complaintId: number,
  admin_response: string,
  status: 'open' | 'in_progress' | 'resolved',
): Promise<Complaint> {
  const data = await request<{ complaint: Complaint }>(`/complaints/${complaintId}/respond`, {
    method: 'PATCH',
    body: JSON.stringify({ admin_response, status }),
  })
  if (!data.complaint) throw new ApiError('رد السيرفر ناقص — الرد متسجّلش.')
  return data.complaint
}

/* ---------- Admin ---------- */

export async function getAdminComplaints(): Promise<Complaint[]> {
  const data = await request<unknown>('/admin/complaints')
  return asList<Complaint>(data, 'complaints')
}

export async function getAdminTasks(date: string): Promise<WorkerTask[]> {
  const data = await request<unknown>(`/admin/tasks?date=${encodeURIComponent(date)}`)
  return asList<WorkerTask>(data, 'tasks')
}
