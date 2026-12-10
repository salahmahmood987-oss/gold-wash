-- Gold Wash — D1 schema (Cloudflare Workers + D1).
-- Port of ~/workspace/gold-wash-backend/schema.sql (Postgres + PostGIS).
--
-- Differences from the Postgres original:
--  * No PostGIS: the `location` geometry column is dropped. Coordinates
--    live in location_latitude / location_longitude (REAL) and
--    google_maps_url is built by the Worker exactly as before.
--  * preferred_days (Postgres text[]) is stored as a JSON text column,
--    e.g. '["Saturday","Monday","Wednesday"]'; the Worker parses it
--    back into a string[] on every read.
--  * created_at / completed_at are ISO-8601 text (D1 has no TIMESTAMPTZ).
--  * has_complaint is INTEGER 0/1 (D1 has no BOOLEAN type).
--  * task_date is TEXT 'YYYY-MM-DD'.

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  phone_number TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin', 'worker')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vehicles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  make_model TEXT NOT NULL,
  license_plate TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT 'أسود',
  wash_type TEXT NOT NULL DEFAULT 'dry' CHECK (wash_type IN ('dry', 'water')),
  weekly_frequency INTEGER NOT NULL DEFAULT 2 CHECK (weekly_frequency >= 1 AND weekly_frequency <= 6),
  preferred_days TEXT NOT NULL DEFAULT '["Saturday","Monday","Wednesday"]',
  location_latitude REAL,
  location_longitude REAL,
  google_maps_url TEXT,
  location_notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS daily_tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  task_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
  cluster_id INTEGER,
  assigned_worker_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  has_complaint INTEGER NOT NULL DEFAULT 0,
  complaint_id INTEGER REFERENCES complaints(id) ON DELETE SET NULL,
  completion_photo_url TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (vehicle_id, task_date)
);

CREATE TABLE IF NOT EXISTS complaints (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  daily_task_id INTEGER REFERENCES daily_tasks(id) ON DELETE SET NULL,
  worker_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  complaint_type TEXT NOT NULL DEFAULT 'bad_wash',
  comment TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
  admin_response TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_vehicles_user_id ON vehicles(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_tasks_task_date ON daily_tasks(task_date);
CREATE INDEX IF NOT EXISTS idx_daily_tasks_cluster ON daily_tasks(task_date, cluster_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status, created_at DESC);
