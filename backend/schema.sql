-- Gold Wash — Database Schema
-- ============================
-- التشغيل: psql "$DATABASE_URL" -f schema.sql
-- متطلبات: PostgreSQL + PostGIS
-- ملاحظة: daily_tasks.complaint_id بيشاور على complaints
-- و complaints.daily_task_id بيشاور على daily_tasks (مرجع دائري)،
-- فالجداول بتتنشئ الأول من غير أحد الـ FKs، وبعدين بيتضاف بـ ALTER TABLE.

CREATE EXTENSION IF NOT EXISTS postgis;

-- المستخدمين: عميل / أدمن / عامل
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone_number TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin', 'worker')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- عربيات العميل (عربية واحدة أو أكتر لكل عميل)
CREATE TABLE IF NOT EXISTS vehicles (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id),
  make_model TEXT NOT NULL,
  license_plate TEXT NOT NULL,
  color TEXT DEFAULT 'أسود',
  wash_type TEXT DEFAULT 'dry',
  weekly_frequency INT DEFAULT 2,
  preferred_days TEXT[] DEFAULT '{}',
  location geometry(Point, 4326),
  location_latitude DOUBLE PRECISION,
  location_longitude DOUBLE PRECISION,
  google_maps_url TEXT,
  location_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- مهام الغسيل اليومية (بيولّدها scheduler.js كل يوم 5 مساءً)
-- عمود complaint_id من غير FK هنا عشان المرجع الدائري مع complaints؛
-- الـ FK بيتضاف في آخر الملف بـ ALTER TABLE.
CREATE TABLE IF NOT EXISTS daily_tasks (
  id SERIAL PRIMARY KEY,
  vehicle_id INT NOT NULL REFERENCES vehicles(id),
  task_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  cluster_id INT,
  assigned_worker_id INT REFERENCES users(id),
  has_complaint BOOLEAN DEFAULT FALSE,
  complaint_id INT,
  completion_photo_url TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- يمنع تكرار نفس العربية في نفس اليوم حتى لو الـ scheduler اتشغّل مرتين
CREATE UNIQUE INDEX IF NOT EXISTS daily_tasks_vehicle_date_unique
  ON daily_tasks (vehicle_id, task_date);

-- فهرس لقوائم مهام اليوم (GET /worker/tasks و GET /admin/tasks)
CREATE INDEX IF NOT EXISTS daily_tasks_task_date_idx
  ON daily_tasks (task_date);

-- شكاوى العملاء
CREATE TABLE IF NOT EXISTS complaints (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id),
  vehicle_id INT NOT NULL REFERENCES vehicles(id),
  daily_task_id INT REFERENCES daily_tasks(id),
  worker_id INT REFERENCES users(id),
  complaint_type TEXT DEFAULT 'bad_wash',
  comment TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  admin_response TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- إغلاق المرجع الدائري: daily_tasks.complaint_id -> complaints(id)
-- (اتأجل لحد هنا لأن جدول complaints ماكانش موجود وقت إنشاء daily_tasks)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'daily_tasks_complaint_id_fkey'
  ) THEN
    ALTER TABLE daily_tasks
      ADD CONSTRAINT daily_tasks_complaint_id_fkey
      FOREIGN KEY (complaint_id) REFERENCES complaints(id);
  END IF;
END $$;

-- ============================================================
-- زرع حساب الأدمن: من قاعدة البيانات فقط — مفيش أي endpoint
-- في الـ API يقدر ينشئ أدمن (POST /users بيعمل 'customer' دايماً).
-- بدّل رقم التليفون والاسم بالقيم الحقيقية، وشيل التعليق، ونفّذ:
-- ============================================================
-- INSERT INTO users (full_name, phone_number, role)
-- VALUES ('الأدمن', '+20XXXXXXXXXX', 'admin')
-- ON CONFLICT (phone_number) DO UPDATE SET role = 'admin';
