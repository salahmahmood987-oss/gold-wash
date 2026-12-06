CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  phone_number VARCHAR(30) UNIQUE NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin', 'worker')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vehicles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  make_model VARCHAR(120) NOT NULL,
  license_plate VARCHAR(40) NOT NULL,
  color VARCHAR(40) NOT NULL DEFAULT 'أسود',
  wash_type VARCHAR(20) NOT NULL DEFAULT 'dry' CHECK (wash_type IN ('dry', 'water')),
  weekly_frequency INTEGER NOT NULL DEFAULT 2 CHECK (weekly_frequency >= 1 AND weekly_frequency <= 6),
  preferred_days TEXT[] NOT NULL DEFAULT ARRAY['Saturday', 'Monday', 'Wednesday'],
  location GEOMETRY(Point, 4326) NOT NULL,
  location_latitude DOUBLE PRECISION NOT NULL,
  location_longitude DOUBLE PRECISION NOT NULL,
  google_maps_url TEXT NOT NULL,
  location_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS daily_tasks (
  id SERIAL PRIMARY KEY,
  vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  task_date DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
  cluster_id INTEGER,
  assigned_worker_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  has_complaint BOOLEAN NOT NULL DEFAULT FALSE,
  complaint_id INTEGER,
  completion_photo_url TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_daily_tasks_vehicle_date UNIQUE (vehicle_id, task_date)
);

CREATE TABLE IF NOT EXISTS complaints (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  daily_task_id INTEGER REFERENCES daily_tasks(id) ON DELETE SET NULL,
  worker_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  complaint_type VARCHAR(40) NOT NULL DEFAULT 'bad_wash',
  comment TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
  admin_response TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'fk_daily_tasks_complaint'
  ) THEN
    ALTER TABLE daily_tasks
      ADD CONSTRAINT fk_daily_tasks_complaint
      FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_vehicles_user_id ON vehicles(user_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_location_gist ON vehicles USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_daily_tasks_task_date ON daily_tasks(task_date);
CREATE INDEX IF NOT EXISTS idx_daily_tasks_cluster ON daily_tasks(task_date, cluster_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status, created_at DESC);

-- ============================================================
-- Admin seed: COMMENTED OUT on purpose (fixed 2026-12-06).
-- The bundle shipped this INSERT live with placeholder phone
-- '01000000000'. Login is phone-only (POST /auth/login, no
-- password/OTP), so anyone typing 01000000000 would get
-- admin access. Seed the real admin from the DB only, with
-- the real phone number, after replacing the values below:
-- ============================================================
-- INSERT INTO users (full_name, phone_number, role)
-- VALUES ('إدارة جولد واش', '+20XXXXXXXXXX', 'admin')
-- ON CONFLICT (phone_number) DO UPDATE
-- SET role = 'admin';
