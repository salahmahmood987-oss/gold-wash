export type UserRole = 'customer' | 'admin' | 'worker';

export type WashType = 'dry' | 'water';

export type ComplaintStatus = 'open' | 'in_progress' | 'resolved';

export interface User {
  id: number;
  full_name: string;
  phone_number: string;
  role: UserRole;
  created_at?: string;
}

export interface VehicleTaskSummary {
  id: number;
  task_date: string;
  status: 'pending' | 'completed';
  completion_photo_url: string | null;
  completed_at: string | null;
}

export interface VehicleComplaintSummary {
  id: number;
  complaint_type: string;
  comment: string;
  status: ComplaintStatus;
  admin_response: string | null;
  created_at: string;
}

export interface Vehicle {
  id: number;
  user_id: number;
  make_model: string;
  license_plate: string;
  color: string;
  wash_type: WashType;
  weekly_frequency: number;
  preferred_days: string[];
  location_latitude: number | null;
  location_longitude: number | null;
  google_maps_url: string | null;
  location_notes: string | null;
  created_at?: string;
  latest_task?: VehicleTaskSummary | null;
  complaints?: VehicleComplaintSummary[];
}

export interface WorkerTaskItem {
  task_id: number;
  vehicle_id: number;
  task_date: string;
  status: 'pending' | 'completed';
  cluster_id: number | null;
  assigned_worker_id: number | null;
  has_complaint: boolean;
  complaint_id: number | null;
  completion_photo_url: string | null;
  completed_at: string | null;
  make_model: string;
  license_plate: string;
  color: string;
  wash_type: WashType;
  location_latitude: number | null;
  location_longitude: number | null;
  google_maps_url: string | null;
  location_notes: string | null;
  customer_name: string;
  customer_phone: string;
}

export interface WorkerTaskDetail {
  task: {
    id: number;
    vehicle_id: number;
    task_date: string;
    status: 'pending' | 'completed';
    cluster_id: number | null;
    assigned_worker_id: number | null;
    has_complaint: boolean;
    complaint_id: number | null;
    completion_photo_url: string | null;
    completed_at: string | null;
  };
  vehicle: {
    id: number;
    make_model: string;
    license_plate: string;
    color: string;
    wash_type: WashType;
    weekly_frequency: number;
    preferred_days: string[];
    location_latitude: number | null;
    location_longitude: number | null;
    google_maps_url: string | null;
    location_notes: string | null;
  };
  customer: {
    id: number;
    full_name: string;
    phone_number: string;
  };
  google_maps_url: string;
  complaint_alert:
    | {
        has_complaint: true;
        complaint_id: number | null;
        complaint_type: string;
        comment: string;
        status: ComplaintStatus;
        admin_response: string | null;
        created_at: string | null;
      }
    | {
        has_complaint: false;
      };
}

export interface AdminComplaint {
  id: number;
  user_id: number;
  vehicle_id: number;
  daily_task_id: number | null;
  worker_id: number | null;
  complaint_type: string;
  comment: string;
  status: ComplaintStatus;
  admin_response: string | null;
  created_at: string;
  customer_name: string;
  customer_phone: string;
  make_model: string;
  license_plate: string;
  worker_name: string | null;
}

export interface AdminTask {
  id: number;
  vehicle_id: number;
  task_date: string;
  status: 'pending' | 'completed';
  cluster_id: number | null;
  assigned_worker_id: number | null;
  has_complaint: boolean;
  complaint_id: number | null;
  completion_photo_url: string | null;
  completed_at: string | null;
  make_model: string;
  license_plate: string;
  wash_type: WashType;
  location_latitude: number | null;
  location_longitude: number | null;
  google_maps_url: string | null;
  customer_name: string;
  customer_phone: string;
  worker_name: string | null;
}

export interface AdminUserWithVehicles extends User {
  vehicles: Vehicle[];
}
