# Gold Wash — البرومبت الكامل (انسخه وابعتُه لأي نموذج ذكاء اصطناعي)

Build the complete "Gold Wash" project — a mobile car wash service (cars washed at their parking spot). Deliver EVERYTHING: backend + database + mobile app, full working code for every file, no placeholders, no TODOs, no sample/fake data.

## TECH STACK
- Backend: Node.js + Express 4 + PostgreSQL with PostGIS, pg, node-cron, helmet, cors, dotenv. Entry server.js, PORT from env (default 3000).
- Mobile app: React 19 + TypeScript + Vite + Capacitor 8, appId com.goldwash.app, app name Gold Wash. Build an Android APK with GitHub Actions. UI in Arabic (Egyptian), RTL, gold (#D4AF37 / #C9A227) and black theme, modern clean design.

## DATABASE (PostgreSQL + PostGIS, CREATE EXTENSION postgis)
- users(id serial pk, full_name, phone_number unique, role: customer/admin/worker, created_at)
- vehicles(id, user_id fk, make_model, license_plate, color default 'أسود', wash_type default 'dry', weekly_frequency default 2, preferred_days text[] e.g. ['Saturday','Monday','Wednesday'], location Point 4326, location_latitude, location_longitude, google_maps_url, location_notes)
- daily_tasks(id, vehicle_id fk, task_date date, status: pending/completed, cluster_id int, assigned_worker_id nullable, has_complaint boolean default false, complaint_id nullable, completion_photo_url, completed_at, unique(vehicle_id, task_date))
- complaints(id, user_id, vehicle_id, daily_task_id nullable, worker_id nullable, complaint_type default 'bad_wash', comment, status: open/in_progress/resolved, admin_response)

## BACKEND API (base /api, JSON, Arabic error messages)
1. POST /users {full_name, phone_number, role} — create or update by phone (ON CONFLICT phone DO UPDATE full_name). IMPORTANT: never allow role=admin from the client; only customer/worker, admin is seeded in DB.
2. POST /auth/login {phone_number} — return user if exists else 404.
3. POST /vehicles {user_id, make_model, license_plate, color, wash_type, weekly_frequency, preferred_days, latitude, longitude, location_notes} — filter 'Friday' out of preferred_days (no washing on Friday, default days Sat/Mon/Wed), store location with ST_SetSRID(ST_MakePoint(longitude, latitude), 4326), build google_maps_url = https://www.google.com/maps?q=lat,lng.
4. PUT /vehicles/:id/location {latitude, longitude, location_notes}
5. GET /users/:id/vehicles — customer's cars.
6. GET /worker/tasks?date=YYYY-MM-DD — worker's tasks for the day, ordered by cluster.
7. GET /worker/tasks/:taskId — task + vehicle + customer name/phone + location + google_maps_url + complaint alert if has_complaint.
8. POST /worker/tasks/:taskId/complete {completion_photo_url} — status=completed, completed_at=now.
9. POST /complaints {user_id, vehicle_id, daily_task_id?, complaint_type, comment} — in a transaction: find the task, insert complaint status=open, set daily_tasks.has_complaint=true and complaint_id.
10. GET /admin/complaints, GET /admin/tasks, GET /admin/users.
11. PATCH /complaints/:id/respond {admin_response, status} — status open/in_progress/resolved.
12. 404 handler returns {error:'المسار المطلوب غير موجود.'}.

## SCHEDULER (scheduler.js, node-cron)
- Runs every day at 17:00 Africa/Cairo ('0 17 * * *'). Generates tomorrow's tasks: every vehicle whose preferred_days contains tomorrow's weekday gets a daily_tasks row (status pending). Skip Friday entirely. Idempotent: never duplicate (vehicle_id, task_date). Group nearby cars (grid ~0.02 degrees = about 2km) into the same integer cluster_id. assigned_worker_id stays NULL (admin assigns later). Must not crash the server if DATABASE_URL is missing — log a warning only. Export generateDailyTasks() and getTomorrowInCairo().

## MOBILE APP SCREENS
- Login/Register with phone number (no SMS in v1).
- Customer: my cars (add car form: make/model, plate, color, wash type, weekly frequency, preferred days checkboxes except Friday, parking location via GPS + map + notes), wash status / next wash day, file a complaint.
- Worker: today's tasks grouped by cluster, task details (car, customer, location, Google Maps button, complaint alert banner), complete task with a photo from the camera.
- Admin: all tasks, all complaints + reply, users and cars lists.
- API base URL in one config file (src/config.ts) so it can be changed in one place.
- No online payment in v1.

## DELIVERABLES
Output the complete project as numbered files with full code: package.json files, server.js, routes.js, scheduler.js, schema.sql, .env.example, capacitor.config.ts, vite.config.ts, src/App.tsx, src/config.ts, src/api.ts, all screens/components, android project files, .github/workflows/build-apk.yml. Then list the exact commands to install, verify (node --check, tsc -b --force, npm run build) and run everything. If anything is unclear, choose the simplest working option and say what you chose.
