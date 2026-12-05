/** الأنواع — مطابقة لعقد الباك إند في gold-wash-backend/routes.js */

export type Role = 'customer' | 'worker' | 'admin'

export type WashType = 'dry' | 'water'

export type TaskStatus = 'pending' | 'completed'

export type ComplaintStatus = 'open' | 'in_progress' | 'resolved'

export interface User {
  id: number
  full_name: string
  phone_number: string
  role: Role
}

export interface Vehicle {
  id: number
  user_id: number
  make_model: string
  license_plate: string
  color: string
  wash_type: WashType
  weekly_frequency: number
  preferred_days: string[]
  location_latitude: number | null
  location_longitude: number | null
  google_maps_url: string | null
  location_notes: string | null
}

/** مهمة في قايمة الغسّال / الأدمن — شكل الرد قد يختلف شوية حسب الـ route،
 *  فكل الحقول اللي مش مضمونة optional والواجهة بتتعامل مع غيابها. */
export interface WorkerTask {
  id: number
  task_date?: string
  date?: string
  status: TaskStatus
  cluster_id?: string | number | null
  has_complaint?: boolean
  completion_photo_url?: string | null
  vehicle_id?: number
  make_model?: string
  license_plate?: string
  color?: string
  wash_type?: WashType
  customer_name?: string
  customer_phone?: string
  location_notes?: string | null
  latitude?: number | null
  longitude?: number | null
  google_maps_url?: string | null
  /** لو الـ route رجّع العربية متداخلة */
  vehicle?: Partial<Vehicle>
  customer?: { name?: string; phone?: string }
}

export interface ComplaintAlert {
  has_complaint: boolean
  complaint_id?: number | null
  type?: string | null
  comment?: string | null
  status?: string | null
  admin_response?: string | null
}

export interface TaskDetail {
  task: {
    id: number
    date: string
    status: TaskStatus
    cluster_id?: string | number | null
    completion_photo_url?: string | null
  }
  vehicle: {
    id: number
    make_model: string
    license_plate: string
    color: string
    wash_type: WashType
    location: {
      latitude: number
      longitude: number
      google_maps_url: string
      notes: string | null
    }
  }
  customer: {
    name: string
    phone: string
  }
  complaint_alert: ComplaintAlert
}

export interface Complaint {
  id: number
  user_id: number
  vehicle_id: number
  daily_task_id?: number | null
  worker_id?: number | null
  complaint_type: string
  comment: string
  status: ComplaintStatus
  admin_response?: string | null
  created_at?: string
}

export interface CreateVehicleInput {
  user_id: number
  make_model: string
  license_plate: string
  color: string
  wash_type: WashType
  weekly_frequency: number
  preferred_days: string[]
  latitude: number
  longitude: number
  location_notes?: string
}

export interface CreateComplaintInput {
  user_id: number
  vehicle_id: number
  daily_task_id?: number | null
  complaint_type: string
  comment: string
}

/** أيام الأسبوع المتاحة للغسيل — الجمعة مستثناة دايماً (الباك إند بيفلترها برضه). */
export const WEEK_DAYS: { en: string; ar: string }[] = [
  { en: 'Saturday', ar: 'السبت' },
  { en: 'Sunday', ar: 'الأحد' },
  { en: 'Monday', ar: 'الاثنين' },
  { en: 'Tuesday', ar: 'الثلاثاء' },
  { en: 'Wednesday', ar: 'الأربعاء' },
  { en: 'Thursday', ar: 'الخميس' },
]

export const COMPLAINT_TYPES: { value: string; ar: string }[] = [
  { value: 'bad_wash', ar: 'غسيل سيئ' },
  { value: 'damage', ar: 'تلف أو خدش في العربية' },
  { value: 'late', ar: 'تأخير في الغسيل' },
  { value: 'other', ar: 'أخرى' },
]

export const COMPLAINT_STATUS_AR: Record<ComplaintStatus, string> = {
  open: 'مفتوحة',
  in_progress: 'قيد المعالجة',
  resolved: 'تم حلها',
}

export const WASH_TYPE_AR: Record<WashType, string> = {
  dry: 'غسيل جاف',
  water: 'غسيل بالمياه',
}
