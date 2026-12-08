/**
 * Gold Wash API — Cloudflare Worker + D1.
 *
 * Faithful port of ~/workspace/gold-wash-backend/ (Express + Postgres +
 * PostGIS) to a single-module Worker backed by D1. Same REST contract,
 * same JSON shapes, same Arabic error messages.
 *
 * Differences from the original (unavoidable, D1 has no PostGIS):
 *  - `location` PostGIS point is dropped; location_latitude /
 *    location_longitude are stored as REAL numbers, google_maps_url
 *    is built exactly the same way.
 *  - `preferred_days` (Postgres text[]) is stored as a JSON text
 *    column and parsed back into a string[] on every read.
 *  - Task decisions from the v2 brief (override the bundle where they
 *    differ): POST /auth/login AUTO-CREATES a customer when the phone
 *    is unknown (no 404); POST /users ALWAYS forces role=customer
 *    (never admin/worker from the client); workers are created only
 *    via POST /admin/workers.
 *
 * Auth: none in v1 — same as the original backend (phone-only login,
 * no tokens). Admin endpoints are unprotected, as in the original.
 */

// ---------------------------------------------------------------------------
// Minimal D1 types (so this file typechecks without @cloudflare/workers-types)
// ---------------------------------------------------------------------------
interface D1Result<T = Record<string, unknown>> {
  results?: T[];
  success: boolean;
  meta?: { last_row_id?: number | string; changes?: number; duration?: number };
  error?: string;
}
interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(column?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}
interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(
    statements: D1PreparedStatement[]
  ): Promise<D1Result<T>[]>;
}
interface ScheduledController {
  cron: string;
  scheduledTime: number;
}
export interface Env {
  DB: D1Database;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const TIMEZONE = 'Africa/Cairo';
const GRID_SIZE_DEGREES = 0.02; // ~2 km grid bucket (same as scheduler.js)
const DEFAULT_DAYS = ['Saturday', 'Monday', 'Wednesday'];
const VALID_COMPLAINT_STATUSES = ['open', 'in_progress', 'resolved'];

type Row = Record<string, unknown>;

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------
function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
function err(message: string, status = 400): Response {
  return json({ error: message }, status);
}
function corsPreflight(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
    },
  });
}

async function readBody(req: Request): Promise<Record<string, unknown>> {
  try {
    const text = await req.text();
    if (!text) return {};
    const parsed: unknown = JSON.parse(text);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function str(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}
function num(v: unknown): number {
  return typeof v === 'number' ? v : Number(v);
}

// Normalize Egyptian phone numbers to E.164 (+20...) so the same number
// typed as 0155... / 0100... / +20155... always hits the SAME user row.
// Without this, login auto-creates a duplicate customer for the local
// format and the real admin/worker role is never found (bug 2026-12-08).
function normalizePhone(raw: string): string {
  let p = raw.replace(/[\s\-()]/g, '');
  if (p.startsWith('00')) p = '+' + p.slice(2);
  if (p.startsWith('+20') && p.length === 13) return p;
  if (p.startsWith('20') && p.length === 12) return '+' + p;
  if (p.startsWith('01') && p.length === 11) return '+20' + p.slice(1);
  if (p.startsWith('1') && p.length === 10) return '+20' + p;
  return p;
}

function buildGoogleMapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${Number(lat)},${Number(lng)}`;
}

function sanitizePreferredDays(input: unknown): string[] {
  if (!Array.isArray(input)) return [...DEFAULT_DAYS];
  const filtered = input
    .map((d) => String(d).trim())
    .filter((d) => d.length > 0 && d.toLowerCase() !== 'friday');
  return filtered.length > 0 ? filtered : [...DEFAULT_DAYS];
}

function parseDays(stored: unknown): string[] {
  if (Array.isArray(stored)) return stored.map((d) => String(d));
  if (typeof stored === 'string') {
    try {
      const parsed: unknown = JSON.parse(stored);
      if (Array.isArray(parsed)) return parsed.map((d) => String(d));
    } catch {
      return [...DEFAULT_DAYS];
    }
  }
  return [...DEFAULT_DAYS];
}

function formatDateInTimeZone(dateObj: Date, timeZone = TIMEZONE): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(dateObj);
}
function getWeekdayNameInTimeZone(dateObj: Date, timeZone = TIMEZONE): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'long',
  }).format(dateObj);
}
function getCairoTodayDateString(): string {
  return formatDateInTimeZone(new Date(), TIMEZONE);
}

/** Tomorrow in Cairo, same math as scheduler.js getTomorrowInCairo(). */
function getTomorrowInCairo(referenceDate = new Date()): { dateStr: string; weekday: string } {
  const cairoTodayStr = formatDateInTimeZone(referenceDate, TIMEZONE);
  const [year, month, day] = cairoTodayStr.split('-').map(Number);
  const tomorrowUtcMidnight = new Date(Date.UTC(year, month - 1, day + 1, 12, 0, 0));
  return {
    dateStr: formatDateInTimeZone(tomorrowUtcMidnight, TIMEZONE),
    weekday: getWeekdayNameInTimeZone(tomorrowUtcMidnight, TIMEZONE),
  };
}

/** Weekday (Cairo) of an explicit YYYY-MM-DD date string. */
function weekdayOfDateString(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const noonUtc = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return getWeekdayNameInTimeZone(noonUtc, TIMEZONE);
}

function computeClusterId(lat: unknown, lng: unknown): number {
  const safeLat = Number.isFinite(Number(lat)) ? Number(lat) : 0;
  const safeLng = Number.isFinite(Number(lng)) ? Number(lng) : 0;
  const latBucket = Math.floor(safeLat / GRID_SIZE_DEGREES);
  const lngBucket = Math.floor(safeLng / GRID_SIZE_DEGREES);
  const raw = Math.abs((latBucket * 73856093) ^ (lngBucket * 19349663));
  return (raw % 1000000) + 1;
}

function nowIso(): string {
  return new Date().toISOString();
}

// ---------------------------------------------------------------------------
// Row mappers (DB -> API shape, same field names as routes.js)
// ---------------------------------------------------------------------------
function userOut(r: Row): Row {
  return {
    id: r.id,
    full_name: r.full_name,
    phone_number: r.phone_number,
    role: r.role,
    created_at: r.created_at,
  };
}

function vehicleOut(r: Row): Row {
  return {
    id: r.id,
    user_id: r.user_id,
    make_model: r.make_model,
    license_plate: r.license_plate,
    color: r.color,
    wash_type: r.wash_type,
    weekly_frequency: r.weekly_frequency,
    preferred_days: parseDays(r.preferred_days),
    location_latitude: r.location_latitude,
    location_longitude: r.location_longitude,
    google_maps_url: r.google_maps_url,
    location_notes: r.location_notes ?? null,
    created_at: r.created_at,
  };
}

function taskOut(r: Row): Row {
  return {
    id: r.id,
    vehicle_id: r.vehicle_id,
    task_date: r.task_date,
    status: r.status,
    cluster_id: r.cluster_id,
    assigned_worker_id: r.assigned_worker_id ?? null,
    has_complaint: Boolean(r.has_complaint),
    complaint_id: r.complaint_id ?? null,
    completion_photo_url: r.completion_photo_url ?? null,
    completed_at: r.completed_at ?? null,
  };
}

function complaintOut(r: Row): Row {
  return {
    id: r.id,
    user_id: r.user_id,
    vehicle_id: r.vehicle_id,
    daily_task_id: r.daily_task_id ?? null,
    worker_id: r.worker_id ?? null,
    complaint_type: r.complaint_type,
    comment: r.comment,
    status: r.status,
    admin_response: r.admin_response ?? null,
    created_at: r.created_at,
  };
}

// ---------------------------------------------------------------------------
// Scheduler — same logic as scheduler.js generateDailyTasks()
// ---------------------------------------------------------------------------
async function generateDailyTasks(
  db: D1Database,
  overrideTarget: { dateStr: string; weekday: string } | null = null
): Promise<Record<string, unknown>> {
  const target = overrideTarget ?? getTomorrowInCairo(new Date());
  const { dateStr: taskDate, weekday } = target;

  if (weekday === 'Friday') {
    console.log(`[Gold Wash Scheduler] Skipping ${taskDate} (${weekday}) — no washing on Friday.`);
    return { skipped: true, reason: 'Friday', taskDate, createdCount: 0 };
  }

  const vehicles = await db
    .prepare(
      `SELECT id, location_latitude, location_longitude, preferred_days
       FROM vehicles ORDER BY id ASC`
    )
    .all<Row>();

  // العربيات اللي لسه من غير إحداثيات تتخطى (موقعها لسه متحددش في الخطوة 2) —
  // ممنوع تعملها مهام أو cluster بـ NaN / (0,0).
  const matching = (vehicles.results ?? []).filter(
    (v) =>
      parseDays(v.preferred_days).includes(weekday) &&
      v.location_latitude != null &&
      v.location_longitude != null &&
      Number.isFinite(Number(v.location_latitude)) &&
      Number.isFinite(Number(v.location_longitude))
  );

  let createdCount = 0;
  for (const v of matching) {
    const clusterId = computeClusterId(v.location_latitude, v.location_longitude);
    const activeComplaint = await db
      .prepare(
        `SELECT id FROM complaints
         WHERE vehicle_id = ? AND status IN ('open', 'in_progress')
         ORDER BY created_at DESC, id DESC LIMIT 1`
      )
      .bind(v.id)
      .first<Row>();
    const hasComplaint = Boolean(activeComplaint);
    const complaintId = activeComplaint ? activeComplaint.id : null;

    // INSERT OR IGNORE: UNIQUE(vehicle_id, task_date) makes it idempotent.
    const res = await db
      .prepare(
        `INSERT OR IGNORE INTO daily_tasks
           (vehicle_id, task_date, status, cluster_id, assigned_worker_id, has_complaint, complaint_id, created_at)
         VALUES (?, ?, 'pending', ?, NULL, ?, ?, ?)`
      )
      .bind(v.id, taskDate, clusterId, hasComplaint ? 1 : 0, complaintId, nowIso())
      .run();
    if ((res.meta?.changes ?? 0) > 0) createdCount += 1;
  }

  console.log(
    `[Gold Wash Scheduler] Date ${taskDate} (${weekday}): ${createdCount} new tasks created out of ${matching.length} matching vehicles.`
  );
  return {
    skipped: false,
    taskDate,
    weekday,
    matchedVehicles: matching.length,
    createdCount,
  };
}

// ---------------------------------------------------------------------------
// Route handlers
// ---------------------------------------------------------------------------
async function handleUsersPost(db: D1Database, body: Record<string, unknown>): Promise<Response> {
  const fullName = str(body.full_name);
  const phoneNumber = normalizePhone(str(body.phone_number));
  if (!fullName || !phoneNumber) {
    return err('الاسم الكامل ورقم الهاتف مطلوبان.', 400);
  }
  // Role is ALWAYS customer from this endpoint — never admin/worker.
  await db
    .prepare(
      `INSERT INTO users (full_name, phone_number, role, created_at)
       VALUES (?, ?, 'customer', ?)
       ON CONFLICT(phone_number) DO UPDATE SET full_name = excluded.full_name`
    )
    .bind(fullName, phoneNumber, nowIso())
    .run();
  const row = await db
    .prepare(`SELECT id, full_name, phone_number, role, created_at FROM users WHERE phone_number = ? LIMIT 1`)
    .bind(phoneNumber)
    .first<Row>();
  if (!row) return err('حدث خطأ أثناء حفظ بيانات المستخدم.', 500);
  return json({ user: userOut(row) }, 201);
}

async function handleLoginPost(db: D1Database, body: Record<string, unknown>): Promise<Response> {
  const phoneNumber = normalizePhone(str(body.phone_number));
  if (!phoneNumber) {
    return err('رقم الهاتف مطلوب لتسجيل الدخول.', 400);
  }
  const existing = await db
    .prepare(`SELECT id, full_name, phone_number, role, created_at FROM users WHERE phone_number = ? LIMIT 1`)
    .bind(phoneNumber)
    .first<Row>();
  if (existing) return json({ user: userOut(existing) });
  // Unknown phone: auto-create as a customer and return it (v2 brief).
  await db
    .prepare(
      `INSERT INTO users (full_name, phone_number, role, created_at)
       VALUES (?, ?, 'customer', ?)`
    )
    .bind(phoneNumber, phoneNumber, nowIso())
    .run();
  const created = await db
    .prepare(`SELECT id, full_name, phone_number, role, created_at FROM users WHERE phone_number = ? LIMIT 1`)
    .bind(phoneNumber)
    .first<Row>();
  if (!created) return err('حدث خطأ أثناء تسجيل الدخول.', 500);
  return json({ user: userOut(created) }, 201);
}

async function handleAdminWorkersPost(db: D1Database, body: Record<string, unknown>): Promise<Response> {
  const fullName = str(body.full_name);
  const phoneNumber = normalizePhone(str(body.phone_number));
  if (!fullName || !phoneNumber) {
    return err('الاسم الكامل ورقم الهاتف مطلوبان.', 400);
  }
  await db
    .prepare(
      `INSERT INTO users (full_name, phone_number, role, created_at)
       VALUES (?, ?, 'worker', ?)
       ON CONFLICT(phone_number) DO UPDATE SET full_name = excluded.full_name, role = 'worker'`
    )
    .bind(fullName, phoneNumber, nowIso())
    .run();
  const row = await db
    .prepare(`SELECT id, full_name, phone_number, role, created_at FROM users WHERE phone_number = ? LIMIT 1`)
    .bind(phoneNumber)
    .first<Row>();
  if (!row) return err('حدث خطأ أثناء حفظ بيانات العامل.', 500);
  return json({ user: userOut(row) }, 201);
}

async function handleVehiclesPost(db: D1Database, body: Record<string, unknown>): Promise<Response> {
  const userId = num(body.user_id);
  const makeModel = str(body.make_model);
  const licensePlate = str(body.license_plate);
  const color = str(body.color) || 'أسود';
  const washType = body.wash_type === 'water' ? 'water' : 'dry';
  const weeklyFrequency =
    Number.isInteger(Number(body.weekly_frequency)) && Number(body.weekly_frequency) >= 1
      ? Number(body.weekly_frequency)
      : 2;
  const preferredDays = sanitizePreferredDays(body.preferred_days);
  // الموقع اختياري عند الإنشاء (فلو الخطوتين): null يعني لسه متحددش.
  const hasCoords = body.latitude != null && body.longitude != null;
  const latitude = hasCoords ? num(body.latitude) : null;
  const longitude = hasCoords ? num(body.longitude) : null;
  const locationNotes = str(body.location_notes) || null;

  if (!Number.isInteger(userId) || userId <= 0 || !makeModel || !licensePlate) {
    return err('بيانات المستخدم ونوع السيارة ورقم اللوحة مطلوبة.', 400);
  }
  if (hasCoords && (!Number.isFinite(latitude) || !Number.isFinite(longitude))) {
    return err('إحداثيات الموقع الجغرافي (خط العرض والطول) غير صحيحة.', 400);
  }
  const userCheck = await db.prepare(`SELECT id FROM users WHERE id = ?`).bind(userId).first<Row>();
  if (!userCheck) return err('المستخدم غير موجود.', 404);

  const googleMapsUrl = hasCoords
    ? buildGoogleMapsUrl(latitude as number, longitude as number)
    : null;
  const res = await db
    .prepare(
      `INSERT INTO vehicles
         (user_id, make_model, license_plate, color, wash_type, weekly_frequency,
          preferred_days, location_latitude, location_longitude, google_maps_url, location_notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      userId, makeModel, licensePlate, color, washType, weeklyFrequency,
      JSON.stringify(preferredDays), latitude, longitude, googleMapsUrl, locationNotes, nowIso()
    )
    .run();
  const id = Number(res.meta?.last_row_id);
  const row = await db.prepare(`SELECT * FROM vehicles WHERE id = ?`).bind(id).first<Row>();
  if (!row) return err('حدث خطأ أثناء إضافة السيارة.', 500);
  return json({ vehicle: vehicleOut(row) }, 201);
}

async function handleVehicleLocationPut(
  db: D1Database,
  vehicleId: number,
  body: Record<string, unknown>
): Promise<Response> {
  const latitude = num(body.latitude);
  const longitude = num(body.longitude);
  const hasNotes = Object.prototype.hasOwnProperty.call(body, 'location_notes');
  const locationNotes = hasNotes ? str(body.location_notes) || null : undefined;

  if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
    return err('رقم السيارة غير صحيح.', 400);
  }
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return err('إحداثيات الموقع الجغرافي غير صحيحة.', 400);
  }
  const googleMapsUrl = buildGoogleMapsUrl(latitude, longitude);
  const changes = await db
    .prepare(
      hasNotes
        ? `UPDATE vehicles SET location_latitude = ?, location_longitude = ?, google_maps_url = ?, location_notes = ? WHERE id = ?`
        : `UPDATE vehicles SET location_latitude = ?, location_longitude = ?, google_maps_url = ? WHERE id = ?`
    )
    .bind(
      ...(hasNotes
        ? [latitude, longitude, googleMapsUrl, locationNotes, vehicleId]
        : [latitude, longitude, googleMapsUrl, vehicleId])
    )
    .run();
  if ((changes.meta?.changes ?? 0) === 0) return err('السيارة غير موجودة.', 404);
  const row = await db.prepare(`SELECT * FROM vehicles WHERE id = ?`).bind(vehicleId).first<Row>();
  if (!row) return err('السيارة غير موجودة.', 404);
  return json({ vehicle: vehicleOut(row) });
}

async function handleUserVehiclesGet(db: D1Database, userId: number): Promise<Response> {
  if (!Number.isInteger(userId) || userId <= 0) {
    return err('رقم المستخدم غير صحيح.', 400);
  }
  const vehicles = await db
    .prepare(`SELECT * FROM vehicles WHERE user_id = ? ORDER BY id DESC`)
    .bind(userId)
    .all<Row>();
  const out: Row[] = [];
  for (const v of vehicles.results ?? []) {
    const latestTask = await db
      .prepare(
        `SELECT id, task_date, status, completion_photo_url, completed_at
         FROM daily_tasks WHERE vehicle_id = ? ORDER BY task_date DESC, id DESC LIMIT 1`
      )
      .bind(v.id)
      .first<Row>();
    const complaints = await db
      .prepare(
        `SELECT id, complaint_type, comment, status, admin_response, created_at
         FROM complaints WHERE vehicle_id = ? ORDER BY created_at DESC, id DESC`
      )
      .bind(v.id)
      .all<Row>();
    out.push({
      ...vehicleOut(v),
      latest_task: latestTask
        ? {
            id: latestTask.id,
            task_date: latestTask.task_date,
            status: latestTask.status,
            completion_photo_url: latestTask.completion_photo_url ?? null,
            completed_at: latestTask.completed_at ?? null,
          }
        : null,
      complaints: (complaints.results ?? []).map((c) => ({
        id: c.id,
        complaint_type: c.complaint_type,
        comment: c.comment,
        status: c.status,
        admin_response: c.admin_response ?? null,
        created_at: c.created_at,
      })),
    });
  }
  return json({ vehicles: out });
}

async function handleWorkerTasksGet(db: D1Database, url: URL): Promise<Response> {
  const dateParam = str(url.searchParams.get('date')) || getCairoTodayDateString();
  const workerIdParam = url.searchParams.get('worker_id')
    ? Number(url.searchParams.get('worker_id'))
    : null;

  const rows = await db
    .prepare(
      `SELECT
          dt.id AS task_id, dt.vehicle_id, dt.task_date, dt.status, dt.cluster_id,
          dt.assigned_worker_id, dt.has_complaint, dt.complaint_id,
          dt.completion_photo_url, dt.completed_at,
          v.make_model, v.license_plate, v.color, v.wash_type,
          v.location_latitude, v.location_longitude, v.google_maps_url, v.location_notes,
          u.full_name AS customer_name, u.phone_number AS customer_phone
       FROM daily_tasks dt
       JOIN vehicles v ON v.id = dt.vehicle_id
       JOIN users u ON u.id = v.user_id
       WHERE dt.task_date = ?
       ORDER BY dt.cluster_id ASC, dt.id ASC`
    )
    .bind(dateParam)
    .all<Row>();

  let tasks = (rows.results ?? []).map((r) => ({
    task_id: r.task_id,
    vehicle_id: r.vehicle_id,
    task_date: r.task_date,
    status: r.status,
    cluster_id: r.cluster_id,
    assigned_worker_id: r.assigned_worker_id ?? null,
    has_complaint: Boolean(r.has_complaint),
    complaint_id: r.complaint_id ?? null,
    completion_photo_url: r.completion_photo_url ?? null,
    completed_at: r.completed_at ?? null,
    make_model: r.make_model,
    license_plate: r.license_plate,
    color: r.color,
    wash_type: r.wash_type,
    location_latitude: r.location_latitude,
    location_longitude: r.location_longitude,
    google_maps_url: r.google_maps_url,
    location_notes: r.location_notes ?? null,
    customer_name: r.customer_name,
    customer_phone: r.customer_phone,
  }));

  if (workerIdParam && Number.isInteger(workerIdParam) && workerIdParam > 0) {
    tasks = tasks.filter(
      (t) => t.assigned_worker_id === null || t.assigned_worker_id === workerIdParam
    );
  }
  return json({ date: dateParam, tasks });
}

async function handleWorkerTaskDetailGet(db: D1Database, taskId: number): Promise<Response> {
  if (!Number.isInteger(taskId) || taskId <= 0) {
    return err('رقم المهمة غير صحيح.', 400);
  }
  const row = await db
    .prepare(
      `SELECT
          dt.id AS task_id, dt.vehicle_id, dt.task_date, dt.status, dt.cluster_id,
          dt.assigned_worker_id, dt.has_complaint, dt.complaint_id,
          dt.completion_photo_url, dt.completed_at,
          v.make_model, v.license_plate, v.color, v.wash_type, v.weekly_frequency,
          v.preferred_days, v.location_latitude, v.location_longitude,
          v.google_maps_url, v.location_notes,
          u.id AS customer_id, u.full_name AS customer_name, u.phone_number AS customer_phone,
          c.id AS active_complaint_id, c.complaint_type, c.comment AS complaint_comment,
          c.status AS complaint_status, c.admin_response, c.created_at AS complaint_created_at
       FROM daily_tasks dt
       JOIN vehicles v ON v.id = dt.vehicle_id
       JOIN users u ON u.id = v.user_id
       LEFT JOIN complaints c ON c.id = dt.complaint_id
       WHERE dt.id = ? LIMIT 1`
    )
    .bind(taskId)
    .first<Row>();
  if (!row) return err('المهمة غير موجودة.', 404);

  const lat = Number(row.location_latitude);
  const lng = Number(row.location_longitude);
  const mapsUrl = (row.google_maps_url as string) || buildGoogleMapsUrl(lat, lng);
  const complaintAlert =
    row.has_complaint || row.active_complaint_id
      ? {
          has_complaint: true,
          complaint_id: row.active_complaint_id || row.complaint_id,
          complaint_type: row.complaint_type || 'bad_wash',
          comment: row.complaint_comment || '',
          status: row.complaint_status || 'open',
          admin_response: row.admin_response || null,
          created_at: row.complaint_created_at || null,
        }
      : { has_complaint: false };

  return json({
    task: {
      id: row.task_id,
      vehicle_id: row.vehicle_id,
      task_date: row.task_date,
      status: row.status,
      cluster_id: row.cluster_id,
      assigned_worker_id: row.assigned_worker_id ?? null,
      has_complaint: Boolean(row.has_complaint),
      complaint_id: row.complaint_id ?? null,
      completion_photo_url: row.completion_photo_url ?? null,
      completed_at: row.completed_at ?? null,
    },
    vehicle: {
      id: row.vehicle_id,
      make_model: row.make_model,
      license_plate: row.license_plate,
      color: row.color,
      wash_type: row.wash_type,
      weekly_frequency: row.weekly_frequency,
      preferred_days: parseDays(row.preferred_days),
      location_latitude: lat,
      location_longitude: lng,
      google_maps_url: mapsUrl,
      location_notes: row.location_notes ?? null,
    },
    customer: {
      id: row.customer_id,
      full_name: row.customer_name,
      phone_number: row.customer_phone,
    },
    google_maps_url: mapsUrl,
    complaint_alert: complaintAlert,
  });
}

async function handleWorkerTaskComplete(
  db: D1Database,
  taskId: number,
  body: Record<string, unknown>
): Promise<Response> {
  const completionPhotoUrl = str(body.completion_photo_url);
  if (!Number.isInteger(taskId) || taskId <= 0) {
    return err('رقم المهمة غير صحيح.', 400);
  }
  if (!completionPhotoUrl) {
    return err('صورة إتمام الغسيل مطلوبة.', 400);
  }
  const res = await db
    .prepare(
      `UPDATE daily_tasks
       SET status = 'completed', completion_photo_url = ?, completed_at = ?
       WHERE id = ?`
    )
    .bind(completionPhotoUrl, nowIso(), taskId)
    .run();
  if ((res.meta?.changes ?? 0) === 0) return err('المهمة غير موجودة.', 404);
  const row = await db.prepare(`SELECT * FROM daily_tasks WHERE id = ?`).bind(taskId).first<Row>();
  if (!row) return err('المهمة غير موجودة.', 404);
  return json({ task: taskOut(row) });
}

async function handleComplaintsPost(db: D1Database, body: Record<string, unknown>): Promise<Response> {
  const userId = num(body.user_id);
  const vehicleId = num(body.vehicle_id);
  const providedTaskId = body.daily_task_id ? num(body.daily_task_id) : null;
  const complaintType = str(body.complaint_type) || 'bad_wash';
  const comment = str(body.comment);

  if (!Number.isInteger(userId) || userId <= 0 || !Number.isInteger(vehicleId) || vehicleId <= 0) {
    return err('رقم المستخدم ورقم السيارة مطلوبان.', 400);
  }
  if (!comment) {
    return err('تفاصيل الشكوى مطلوبة.', 400);
  }

  let taskRow: Row | null = null;
  if (providedTaskId && Number.isInteger(providedTaskId) && providedTaskId > 0) {
    taskRow = await db
      .prepare(`SELECT id, assigned_worker_id FROM daily_tasks WHERE id = ? AND vehicle_id = ? LIMIT 1`)
      .bind(providedTaskId, vehicleId)
      .first<Row>();
  }
  if (!taskRow) {
    taskRow = await db
      .prepare(
        `SELECT id, assigned_worker_id FROM daily_tasks
         WHERE vehicle_id = ? ORDER BY task_date DESC, id DESC LIMIT 1`
      )
      .bind(vehicleId)
      .first<Row>();
  }

  const taskId = taskRow ? taskRow.id : null;
  const workerId = taskRow ? taskRow.assigned_worker_id ?? null : null;

  const insertRes = await db
    .prepare(
      `INSERT INTO complaints
         (user_id, vehicle_id, daily_task_id, worker_id, complaint_type, comment, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`
    )
    .bind(userId, vehicleId, taskId, workerId, complaintType, comment, nowIso())
    .run();
  const complaintId = Number(insertRes.meta?.last_row_id);
  if (taskId) {
    await db
      .prepare(`UPDATE daily_tasks SET has_complaint = 1, complaint_id = ? WHERE id = ?`)
      .bind(complaintId, taskId)
      .run();
  }
  const row = await db.prepare(`SELECT * FROM complaints WHERE id = ?`).bind(complaintId).first<Row>();
  if (!row) return err('حدث خطأ أثناء تسجيل الشكوى.', 500);
  return json({ complaint: complaintOut(row) }, 201);
}

async function handleAdminComplaintsGet(db: D1Database): Promise<Response> {
  const rows = await db
    .prepare(
      `SELECT
          c.*, u.full_name AS customer_name, u.phone_number AS customer_phone,
          v.make_model, v.license_plate, w.full_name AS worker_name
       FROM complaints c
       JOIN users u ON u.id = c.user_id
       JOIN vehicles v ON v.id = c.vehicle_id
       LEFT JOIN users w ON w.id = c.worker_id
       ORDER BY c.created_at DESC, c.id DESC`
    )
    .all<Row>();
  return json({
    complaints: (rows.results ?? []).map((r) => ({
      ...complaintOut(r),
      customer_name: r.customer_name,
      customer_phone: r.customer_phone,
      make_model: r.make_model,
      license_plate: r.license_plate,
      worker_name: r.worker_name ?? null,
    })),
  });
}

async function handleAdminTasksGet(db: D1Database): Promise<Response> {
  const rows = await db
    .prepare(
      `SELECT
          dt.*, v.make_model, v.license_plate, v.wash_type,
          v.location_latitude, v.location_longitude, v.google_maps_url,
          u.full_name AS customer_name, u.phone_number AS customer_phone,
          w.full_name AS worker_name
       FROM daily_tasks dt
       JOIN vehicles v ON v.id = dt.vehicle_id
       JOIN users u ON u.id = v.user_id
       LEFT JOIN users w ON w.id = dt.assigned_worker_id
       ORDER BY dt.task_date DESC, dt.cluster_id ASC, dt.id DESC`
    )
    .all<Row>();
  return json({
    tasks: (rows.results ?? []).map((r) => ({
      ...taskOut(r),
      make_model: r.make_model,
      license_plate: r.license_plate,
      wash_type: r.wash_type,
      location_latitude: r.location_latitude,
      location_longitude: r.location_longitude,
      google_maps_url: r.google_maps_url,
      customer_name: r.customer_name,
      customer_phone: r.customer_phone,
      worker_name: r.worker_name ?? null,
    })),
  });
}

async function handleAdminUsersGet(db: D1Database): Promise<Response> {
  const users = await db
    .prepare(`SELECT id, full_name, phone_number, role, created_at FROM users ORDER BY id ASC`)
    .all<Row>();
  const out: Row[] = [];
  for (const u of users.results ?? []) {
    const vehicles = await db
      .prepare(`SELECT * FROM vehicles WHERE user_id = ? ORDER BY id ASC`)
      .bind(u.id)
      .all<Row>();
    out.push({ ...userOut(u), vehicles: (vehicles.results ?? []).map(vehicleOut) });
  }
  return json({ users: out });
}

async function handleComplaintRespond(
  db: D1Database,
  complaintId: number,
  body: Record<string, unknown>
): Promise<Response> {
  const adminResponse = str(body.admin_response);
  const nextStatus =
    typeof body.status === 'string' && VALID_COMPLAINT_STATUSES.includes(body.status)
      ? body.status
      : 'resolved';

  if (!Number.isInteger(complaintId) || complaintId <= 0) {
    return err('رقم الشكوى غير صحيح.', 400);
  }
  if (!adminResponse) {
    return err('نص الرد مطلوب.', 400);
  }
  const res = await db
    .prepare(`UPDATE complaints SET admin_response = ?, status = ? WHERE id = ?`)
    .bind(adminResponse, nextStatus, complaintId)
    .run();
  if ((res.meta?.changes ?? 0) === 0) return err('الشكوى غير موجودة.', 404);
  const row = await db.prepare(`SELECT * FROM complaints WHERE id = ?`).bind(complaintId).first<Row>();
  if (!row) return err('الشكوى غير موجودة.', 404);
  return json({ complaint: complaintOut(row) });
}

/** Manual scheduler trigger: POST /api/admin/run-scheduler {date?} or GET ?date=YYYY-MM-DD */
async function handleRunScheduler(
  db: D1Database,
  req: Request
): Promise<Response> {
  let dateStr: string | null = null;
  if (req.method === 'POST') {
    const body = await readBody(req);
    dateStr = str(body.date) || null;
  } else {
    dateStr = str(new URL(req.url).searchParams.get('date')) || null;
  }
  try {
    const target = dateStr
      ? { dateStr, weekday: weekdayOfDateString(dateStr) }
      : getTomorrowInCairo(new Date());
    const summary = await generateDailyTasks(db, target);
    return json({ scheduler: summary });
  } catch (e) {
    console.error('[Gold Wash Scheduler] Manual run error:', e);
    return err('حدث خطأ أثناء توليد مهام الغد.', 500);
  }
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------
async function handleRequest(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const db = env.DB;

  if (req.method === 'OPTIONS') return corsPreflight();

  try {
    if (path === '/health' || path === '/api/health') {
      return json({ status: 'ok', service: 'Gold Wash API' });
    }
    if (!path.startsWith('/api/')) {
      return err('المسار المطلوب غير موجود.', 404);
    }

    const api = path.slice(4); // strip "/api"

    if (api === '/users' && req.method === 'POST') {
      return await handleUsersPost(db, await readBody(req));
    }
    if (api === '/auth/login' && req.method === 'POST') {
      return await handleLoginPost(db, await readBody(req));
    }
    if (api === '/admin/workers' && req.method === 'POST') {
      return await handleAdminWorkersPost(db, await readBody(req));
    }
    if (api === '/vehicles' && req.method === 'POST') {
      return await handleVehiclesPost(db, await readBody(req));
    }
    const locMatch = api.match(/^\/vehicles\/(\d+)\/location$/);
    if (locMatch && req.method === 'PUT') {
      return await handleVehicleLocationPut(db, Number(locMatch[1]), await readBody(req));
    }
    const userVehMatch = api.match(/^\/users\/(\d+)\/vehicles$/);
    if (userVehMatch && req.method === 'GET') {
      return await handleUserVehiclesGet(db, Number(userVehMatch[1]));
    }
    if (api === '/worker/tasks' && req.method === 'GET') {
      return await handleWorkerTasksGet(db, url);
    }
    const taskDetailMatch = api.match(/^\/worker\/tasks\/(\d+)$/);
    if (taskDetailMatch && req.method === 'GET') {
      return await handleWorkerTaskDetailGet(db, Number(taskDetailMatch[1]));
    }
    const taskCompleteMatch = api.match(/^\/worker\/tasks\/(\d+)\/complete$/);
    if (taskCompleteMatch && req.method === 'POST') {
      return await handleWorkerTaskComplete(db, Number(taskCompleteMatch[1]), await readBody(req));
    }
    if (api === '/complaints' && req.method === 'POST') {
      return await handleComplaintsPost(db, await readBody(req));
    }
    if (api === '/admin/complaints' && req.method === 'GET') {
      return await handleAdminComplaintsGet(db);
    }
    if (api === '/admin/tasks' && req.method === 'GET') {
      return await handleAdminTasksGet(db);
    }
    if (api === '/admin/users' && req.method === 'GET') {
      return await handleAdminUsersGet(db);
    }
    if (api === '/admin/run-scheduler' && (req.method === 'POST' || req.method === 'GET')) {
      return await handleRunScheduler(db, req);
    }
    const respondMatch = api.match(/^\/complaints\/(\d+)\/respond$/);
    if (respondMatch && req.method === 'PATCH') {
      return await handleComplaintRespond(db, Number(respondMatch[1]), await readBody(req));
    }

    return err('المسار المطلوب غير موجود.', 404);
  } catch (e) {
    console.error('Unhandled error:', e);
    return err('حدث خطأ غير متوقع.', 500);
  }
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    return handleRequest(req, env);
  },

  // Cron Trigger: wrangler.toml [triggers] crons = ["0 15 * * *"]
  // = 17:00 Africa/Cairo every day (Egypt is UTC+2 in December).
  async scheduled(_event: ScheduledController, env: Env): Promise<void> {
    try {
      await generateDailyTasks(env.DB);
    } catch (e) {
      console.error('[Gold Wash Scheduler] Scheduled run error:', e);
    }
  },
};
