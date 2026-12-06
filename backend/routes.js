const express = require('express');
const { Pool } = require('pg');

const router = express.Router();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const DEFAULT_DAYS = ['Saturday', 'Monday', 'Wednesday'];
const VALID_COMPLAINT_STATUSES = ['open', 'in_progress', 'resolved'];

function buildGoogleMapsUrl(lat, lng) {
  return `https://www.google.com/maps?q=${Number(lat)},${Number(lng)}`;
}

function sanitizePreferredDays(inputDays) {
  if (!Array.isArray(inputDays)) {
    return DEFAULT_DAYS;
  }
  const filtered = inputDays
    .map((d) => String(d).trim())
    .filter((d) => d.length > 0 && d.toLowerCase() !== 'friday');
  return filtered.length > 0 ? filtered : DEFAULT_DAYS;
}

function getCairoTodayDateString() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

// 1. POST /api/users — create or update by phone (never allow role=admin from client)
router.post('/users', async (req, res) => {
  try {
    const fullName = typeof req.body.full_name === 'string' ? req.body.full_name.trim() : '';
    const phoneNumber = typeof req.body.phone_number === 'string' ? req.body.phone_number.trim() : '';
    const requestedRole = req.body.role;

    if (!fullName || !phoneNumber) {
      return res.status(400).json({ error: 'الاسم الكامل ورقم الهاتف مطلوبان.' });
    }

    const safeRole = requestedRole === 'worker' ? 'worker' : 'customer';

    const result = await pool.query(
      `INSERT INTO users (full_name, phone_number, role)
       VALUES ($1, $2, $3)
       ON CONFLICT (phone_number)
       DO UPDATE SET full_name = EXCLUDED.full_name
       RETURNING id, full_name, phone_number, role, created_at`,
      [fullName, phoneNumber, safeRole]
    );

    return res.status(201).json({
      user: result.rows[0],
    });
  } catch (err) {
    console.error('Error in POST /api/users:', err);
    return res.status(500).json({ error: 'حدث خطأ أثناء حفظ بيانات المستخدم.' });
  }
});

// 2. POST /api/auth/login — return user if exists else 404
router.post('/auth/login', async (req, res) => {
  try {
    const phoneNumber = typeof req.body.phone_number === 'string' ? req.body.phone_number.trim() : '';

    if (!phoneNumber) {
      return res.status(400).json({ error: 'رقم الهاتف مطلوب لتسجيل الدخول.' });
    }

    const result = await pool.query(
      `SELECT id, full_name, phone_number, role, created_at
       FROM users
       WHERE phone_number = $1
       LIMIT 1`,
      [phoneNumber]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'رقم الهاتف غير مسجل في النظام.' });
    }

    return res.json({
      user: result.rows[0],
    });
  } catch (err) {
    console.error('Error in POST /api/auth/login:', err);
    return res.status(500).json({ error: 'حدث خطأ أثناء تسجيل الدخول.' });
  }
});

// 3. POST /api/vehicles — add car, filter 'Friday', store PostGIS point & google_maps_url
router.post('/vehicles', async (req, res) => {
  try {
    const userId = Number(req.body.user_id);
    const makeModel = typeof req.body.make_model === 'string' ? req.body.make_model.trim() : '';
    const licensePlate = typeof req.body.license_plate === 'string' ? req.body.license_plate.trim() : '';
    const color = typeof req.body.color === 'string' && req.body.color.trim() ? req.body.color.trim() : 'أسود';
    const washType = req.body.wash_type === 'water' ? 'water' : 'dry';
    const weeklyFrequency =
      Number.isInteger(Number(req.body.weekly_frequency)) && Number(req.body.weekly_frequency) >= 1
        ? Number(req.body.weekly_frequency)
        : 2;
    const preferredDays = sanitizePreferredDays(req.body.preferred_days);
    const latitude = Number(req.body.latitude);
    const longitude = Number(req.body.longitude);
    const locationNotes =
      typeof req.body.location_notes === 'string' && req.body.location_notes.trim()
        ? req.body.location_notes.trim()
        : null;

    if (!Number.isInteger(userId) || userId <= 0 || !makeModel || !licensePlate) {
      return res.status(400).json({ error: 'بيانات المستخدم ونوع السيارة ورقم اللوحة مطلوبة.' });
    }

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return res.status(400).json({ error: 'إحداثيات الموقع الجغرافي (خط العرض والطول) غير صحيحة.' });
    }

    const userCheck = await pool.query('SELECT id FROM users WHERE id = $1', [userId]);
    if (userCheck.rowCount === 0) {
      return res.status(404).json({ error: 'المستخدم غير موجود.' });
    }

    const googleMapsUrl = buildGoogleMapsUrl(latitude, longitude);

    const insertRes = await pool.query(
      `INSERT INTO vehicles (
          user_id,
          make_model,
          license_plate,
          color,
          wash_type,
          weekly_frequency,
          preferred_days,
          location,
          location_latitude,
          location_longitude,
          google_maps_url,
          location_notes
        )
       VALUES (
          $1,
          $2,
          $3,
          $4,
          $5,
          $6,
          $7,
          ST_SetSRID(ST_MakePoint($8, $9), 4326),
          $9,
          $8,
          $10,
          $11
        )
       RETURNING
          id,
          user_id,
          make_model,
          license_plate,
          color,
          wash_type,
          weekly_frequency,
          preferred_days,
          location_latitude,
          location_longitude,
          google_maps_url,
          location_notes,
          created_at`,
      [
        userId,
        makeModel,
        licensePlate,
        color,
        washType,
        weeklyFrequency,
        preferredDays,
        longitude,
        latitude,
        googleMapsUrl,
        locationNotes,
      ]
    );

    return res.status(201).json({
      vehicle: insertRes.rows[0],
    });
  } catch (err) {
    console.error('Error in POST /api/vehicles:', err);
    return res.status(500).json({ error: 'حدث خطأ أثناء إضافة السيارة.' });
  }
});

// 4. PUT /api/vehicles/:id/location
router.put('/vehicles/:id/location', async (req, res) => {
  try {
    const vehicleId = Number(req.params.id);
    const latitude = Number(req.body.latitude);
    const longitude = Number(req.body.longitude);
    const hasNotes = Object.prototype.hasOwnProperty.call(req.body, 'location_notes');
    const locationNotes =
      hasNotes && typeof req.body.location_notes === 'string'
        ? req.body.location_notes.trim() || null
        : undefined;

    if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
      return res.status(400).json({ error: 'رقم السيارة غير صحيح.' });
    }

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return res.status(400).json({ error: 'إحداثيات الموقع الجغرافي غير صحيحة.' });
    }

    const googleMapsUrl = buildGoogleMapsUrl(latitude, longitude);

    const updateRes = await pool.query(
      `UPDATE vehicles
       SET location = ST_SetSRID(ST_MakePoint($1, $2), 4326),
           location_latitude = $2,
           location_longitude = $1,
           google_maps_url = $3,
           location_notes = CASE WHEN $4::boolean THEN $5 ELSE location_notes END
       WHERE id = $6
       RETURNING
          id,
          user_id,
          make_model,
          license_plate,
          color,
          wash_type,
          weekly_frequency,
          preferred_days,
          location_latitude,
          location_longitude,
          google_maps_url,
          location_notes,
          created_at`,
      [longitude, latitude, googleMapsUrl, hasNotes, locationNotes ?? null, vehicleId]
    );

    if (updateRes.rowCount === 0) {
      return res.status(404).json({ error: 'السيارة غير موجودة.' });
    }

    return res.json({
      vehicle: updateRes.rows[0],
    });
  } catch (err) {
    console.error('Error in PUT /api/vehicles/:id/location:', err);
    return res.status(500).json({ error: 'حدث خطأ أثناء تحديث موقع السيارة.' });
  }
});

// 5. GET /api/users/:id/vehicles — customer's cars + latest wash status + complaints
router.get('/users/:id/vehicles', async (req, res) => {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: 'رقم المستخدم غير صحيح.' });
    }

    const vehiclesRes = await pool.query(
      `SELECT
          v.id,
          v.user_id,
          v.make_model,
          v.license_plate,
          v.color,
          v.wash_type,
          v.weekly_frequency,
          v.preferred_days,
          v.location_latitude,
          v.location_longitude,
          v.google_maps_url,
          v.location_notes,
          v.created_at,
          (
            SELECT json_build_object(
              'id', dt.id,
              'task_date', dt.task_date,
              'status', dt.status,
              'completion_photo_url', dt.completion_photo_url,
              'completed_at', dt.completed_at
            )
            FROM daily_tasks dt
            WHERE dt.vehicle_id = v.id
            ORDER BY dt.task_date DESC, dt.id DESC
            LIMIT 1
          ) AS latest_task,
          COALESCE(
            (
              SELECT json_agg(
                json_build_object(
                  'id', c.id,
                  'complaint_type', c.complaint_type,
                  'comment', c.comment,
                  'status', c.status,
                  'admin_response', c.admin_response,
                  'created_at', c.created_at
                )
                ORDER BY c.created_at DESC
              )
              FROM complaints c
              WHERE c.vehicle_id = v.id
            ),
            '[]'::json
          ) AS complaints
       FROM vehicles v
       WHERE v.user_id = $1
       ORDER BY v.id DESC`,
      [userId]
    );

    return res.json({
      vehicles: vehiclesRes.rows,
    });
  } catch (err) {
    console.error('Error in GET /api/users/:id/vehicles:', err);
    return res.status(500).json({ error: 'حدث خطأ أثناء جلب سيارات العميل.' });
  }
});

// 6. GET /api/worker/tasks?date=YYYY-MM-DD — worker's tasks for the day, ordered by cluster
router.get('/worker/tasks', async (req, res) => {
  try {
    const dateParam = typeof req.query.date === 'string' && req.query.date.trim()
      ? req.query.date.trim()
      : getCairoTodayDateString();

    const workerIdParam = req.query.worker_id ? Number(req.query.worker_id) : null;

    const params = [dateParam];
    let workerFilterSql = '';

    if (workerIdParam && Number.isInteger(workerIdParam) && workerIdParam > 0) {
      params.push(workerIdParam);
      workerFilterSql = ` AND (dt.assigned_worker_id = $2 OR dt.assigned_worker_id IS NULL)`;
    }

    const tasksRes = await pool.query(
      `SELECT
          dt.id AS task_id,
          dt.vehicle_id,
          dt.task_date,
          dt.status,
          dt.cluster_id,
          dt.assigned_worker_id,
          dt.has_complaint,
          dt.complaint_id,
          dt.completion_photo_url,
          dt.completed_at,
          v.make_model,
          v.license_plate,
          v.color,
          v.wash_type,
          v.location_latitude,
          v.location_longitude,
          v.google_maps_url,
          v.location_notes,
          u.full_name AS customer_name,
          u.phone_number AS customer_phone
       FROM daily_tasks dt
       JOIN vehicles v ON v.id = dt.vehicle_id
       JOIN users u ON u.id = v.user_id
       WHERE dt.task_date = $1::date
       ${workerFilterSql}
       ORDER BY dt.cluster_id ASC NULLS LAST, dt.id ASC`,
      params
    );

    return res.json({
      date: dateParam,
      tasks: tasksRes.rows,
    });
  } catch (err) {
    console.error('Error in GET /api/worker/tasks:', err);
    return res.status(500).json({ error: 'حدث خطأ أثناء جلب مهام اليوم.' });
  }
});

// 7. GET /api/worker/tasks/:taskId — full details + location + google_maps_url + complaint alert
router.get('/worker/tasks/:taskId', async (req, res) => {
  try {
    const taskId = Number(req.params.taskId);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({ error: 'رقم المهمة غير صحيح.' });
    }

    const taskRes = await pool.query(
      `SELECT
          dt.id AS task_id,
          dt.vehicle_id,
          dt.task_date,
          dt.status,
          dt.cluster_id,
          dt.assigned_worker_id,
          dt.has_complaint,
          dt.complaint_id,
          dt.completion_photo_url,
          dt.completed_at,
          v.make_model,
          v.license_plate,
          v.color,
          v.wash_type,
          v.weekly_frequency,
          v.preferred_days,
          v.location_latitude,
          v.location_longitude,
          v.google_maps_url,
          v.location_notes,
          u.id AS customer_id,
          u.full_name AS customer_name,
          u.phone_number AS customer_phone,
          c.id AS active_complaint_id,
          c.complaint_type,
          c.comment AS complaint_comment,
          c.status AS complaint_status,
          c.admin_response,
          c.created_at AS complaint_created_at
       FROM daily_tasks dt
       JOIN vehicles v ON v.id = dt.vehicle_id
       JOIN users u ON u.id = v.user_id
       LEFT JOIN complaints c ON c.id = dt.complaint_id
       WHERE dt.id = $1
       LIMIT 1`,
      [taskId]
    );

    if (taskRes.rowCount === 0) {
      return res.status(404).json({ error: 'المهمة غير موجودة.' });
    }

    const row = taskRes.rows[0];
    const lat = Number(row.location_latitude);
    const lng = Number(row.location_longitude);
    const mapsUrl = row.google_maps_url || buildGoogleMapsUrl(lat, lng);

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
        : {
            has_complaint: false,
          };

    return res.json({
      task: {
        id: row.task_id,
        vehicle_id: row.vehicle_id,
        task_date: row.task_date,
        status: row.status,
        cluster_id: row.cluster_id,
        assigned_worker_id: row.assigned_worker_id,
        has_complaint: row.has_complaint,
        complaint_id: row.complaint_id,
        completion_photo_url: row.completion_photo_url,
        completed_at: row.completed_at,
      },
      vehicle: {
        id: row.vehicle_id,
        make_model: row.make_model,
        license_plate: row.license_plate,
        color: row.color,
        wash_type: row.wash_type,
        weekly_frequency: row.weekly_frequency,
        preferred_days: row.preferred_days,
        location_latitude: lat,
        location_longitude: lng,
        google_maps_url: mapsUrl,
        location_notes: row.location_notes,
      },
      customer: {
        id: row.customer_id,
        full_name: row.customer_name,
        phone_number: row.customer_phone,
      },
      google_maps_url: mapsUrl,
      complaint_alert: complaintAlert,
    });
  } catch (err) {
    console.error('Error in GET /api/worker/tasks/:taskId:', err);
    return res.status(500).json({ error: 'حدث خطأ أثناء جلب تفاصيل المهمة.' });
  }
});

// 8. POST /api/worker/tasks/:taskId/complete
router.post('/worker/tasks/:taskId/complete', async (req, res) => {
  try {
    const taskId = Number(req.params.taskId);
    const completionPhotoUrl =
      typeof req.body.completion_photo_url === 'string' ? req.body.completion_photo_url.trim() : '';

    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({ error: 'رقم المهمة غير صحيح.' });
    }

    if (!completionPhotoUrl) {
      return res.status(400).json({ error: 'صورة إتمام الغسيل مطلوبة.' });
    }

    const updateRes = await pool.query(
      `UPDATE daily_tasks
       SET status = 'completed',
           completion_photo_url = $1,
           completed_at = NOW()
       WHERE id = $2
       RETURNING id, vehicle_id, task_date, status, cluster_id, assigned_worker_id, completion_photo_url, completed_at`,
      [completionPhotoUrl, taskId]
    );

    if (updateRes.rowCount === 0) {
      return res.status(404).json({ error: 'المهمة غير موجودة.' });
    }

    return res.json({
      task: updateRes.rows[0],
    });
  } catch (err) {
    console.error('Error in POST /api/worker/tasks/:taskId/complete:', err);
    return res.status(500).json({ error: 'حدث خطأ أثناء إتمام الغسلة.' });
  }
});

// 9. POST /api/complaints — in a transaction: find task, insert complaint status=open, set daily_tasks.has_complaint=true & complaint_id
router.post('/complaints', async (req, res) => {
  const client = await pool.connect();
  try {
    const userId = Number(req.body.user_id);
    const vehicleId = Number(req.body.vehicle_id);
    const providedTaskId = req.body.daily_task_id ? Number(req.body.daily_task_id) : null;
    const complaintType =
      typeof req.body.complaint_type === 'string' && req.body.complaint_type.trim()
        ? req.body.complaint_type.trim()
        : 'bad_wash';
    const comment = typeof req.body.comment === 'string' ? req.body.comment.trim() : '';

    if (!Number.isInteger(userId) || userId <= 0 || !Number.isInteger(vehicleId) || vehicleId <= 0) {
      client.release();
      return res.status(400).json({ error: 'رقم المستخدم ورقم السيارة مطلوبان.' });
    }

    if (!comment) {
      client.release();
      return res.status(400).json({ error: 'تفاصيل الشكوى مطلوبة.' });
    }

    await client.query('BEGIN');

    let taskRow = null;
    if (providedTaskId && Number.isInteger(providedTaskId) && providedTaskId > 0) {
      const byIdRes = await client.query(
        `SELECT id, assigned_worker_id
         FROM daily_tasks
         WHERE id = $1 AND vehicle_id = $2
         LIMIT 1`,
        [providedTaskId, vehicleId]
      );
      taskRow = byIdRes.rows[0] || null;
    }

    if (!taskRow) {
      const latestTaskRes = await client.query(
        `SELECT id, assigned_worker_id
         FROM daily_tasks
         WHERE vehicle_id = $1
         ORDER BY task_date DESC, id DESC
         LIMIT 1`,
        [vehicleId]
      );
      taskRow = latestTaskRes.rows[0] || null;
    }

    const taskId = taskRow ? taskRow.id : null;
    const workerId = taskRow ? taskRow.assigned_worker_id : null;

    const complaintRes = await client.query(
      `INSERT INTO complaints (
          user_id,
          vehicle_id,
          daily_task_id,
          worker_id,
          complaint_type,
          comment,
          status
        )
       VALUES ($1, $2, $3, $4, $5, $6, 'open')
       RETURNING id, user_id, vehicle_id, daily_task_id, worker_id, complaint_type, comment, status, admin_response, created_at`,
      [userId, vehicleId, taskId, workerId, complaintType, comment]
    );

    const createdComplaint = complaintRes.rows[0];

    if (taskId) {
      await client.query(
        `UPDATE daily_tasks
         SET has_complaint = TRUE,
             complaint_id = $1
         WHERE id = $2`,
        [createdComplaint.id, taskId]
      );
    }

    await client.query('COMMIT');

    return res.status(201).json({
      complaint: createdComplaint,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error in POST /api/complaints:', err);
    return res.status(500).json({ error: 'حدث خطأ أثناء تسجيل الشكوى.' });
  } finally {
    client.release();
  }
});

// 10a. GET /api/admin/complaints
router.get('/admin/complaints', async (req, res) => {
  try {
    const complaintsRes = await pool.query(
      `SELECT
          c.id,
          c.user_id,
          c.vehicle_id,
          c.daily_task_id,
          c.worker_id,
          c.complaint_type,
          c.comment,
          c.status,
          c.admin_response,
          c.created_at,
          u.full_name AS customer_name,
          u.phone_number AS customer_phone,
          v.make_model,
          v.license_plate,
          w.full_name AS worker_name
       FROM complaints c
       JOIN users u ON u.id = c.user_id
       JOIN vehicles v ON v.id = c.vehicle_id
       LEFT JOIN users w ON w.id = c.worker_id
       ORDER BY c.created_at DESC, c.id DESC`
    );

    return res.json({
      complaints: complaintsRes.rows,
    });
  } catch (err) {
    console.error('Error in GET /api/admin/complaints:', err);
    return res.status(500).json({ error: 'حدث خطأ أثناء جلب الشكاوى.' });
  }
});

// 10b. GET /api/admin/tasks
router.get('/admin/tasks', async (req, res) => {
  try {
    const tasksRes = await pool.query(
      `SELECT
          dt.id,
          dt.vehicle_id,
          dt.task_date,
          dt.status,
          dt.cluster_id,
          dt.assigned_worker_id,
          dt.has_complaint,
          dt.complaint_id,
          dt.completion_photo_url,
          dt.completed_at,
          v.make_model,
          v.license_plate,
          v.wash_type,
          v.location_latitude,
          v.location_longitude,
          v.google_maps_url,
          u.full_name AS customer_name,
          u.phone_number AS customer_phone,
          w.full_name AS worker_name
       FROM daily_tasks dt
       JOIN vehicles v ON v.id = dt.vehicle_id
       JOIN users u ON u.id = v.user_id
       LEFT JOIN users w ON w.id = dt.assigned_worker_id
       ORDER BY dt.task_date DESC, dt.cluster_id ASC NULLS LAST, dt.id DESC`
    );

    return res.json({
      tasks: tasksRes.rows,
    });
  } catch (err) {
    console.error('Error in GET /api/admin/tasks:', err);
    return res.status(500).json({ error: 'حدث خطأ أثناء جلب المهام.' });
  }
});

// 10c. GET /api/admin/users
router.get('/admin/users', async (req, res) => {
  try {
    const usersRes = await pool.query(
      `SELECT
          u.id,
          u.full_name,
          u.phone_number,
          u.role,
          u.created_at,
          COALESCE(
            (
              SELECT json_agg(
                json_build_object(
                  'id', v.id,
                  'make_model', v.make_model,
                  'license_plate', v.license_plate,
                  'color', v.color,
                  'wash_type', v.wash_type,
                  'weekly_frequency', v.weekly_frequency,
                  'preferred_days', v.preferred_days,
                  'location_latitude', v.location_latitude,
                  'location_longitude', v.location_longitude,
                  'google_maps_url', v.google_maps_url,
                  'location_notes', v.location_notes
                )
                ORDER BY v.id ASC
              )
              FROM vehicles v
              WHERE v.user_id = u.id
            ),
            '[]'::json
          ) AS vehicles
       FROM users u
       ORDER BY u.id ASC`
    );

    return res.json({
      users: usersRes.rows,
    });
  } catch (err) {
    console.error('Error in GET /api/admin/users:', err);
    return res.status(500).json({ error: 'حدث خطأ أثناء جلب المستخدمين والسيارات.' });
  }
});

// 11. PATCH /api/complaints/:id/respond
router.patch('/complaints/:id/respond', async (req, res) => {
  try {
    const complaintId = Number(req.params.id);
    const adminResponse =
      typeof req.body.admin_response === 'string' ? req.body.admin_response.trim() : '';
    const nextStatus =
      typeof req.body.status === 'string' && VALID_COMPLAINT_STATUSES.includes(req.body.status)
        ? req.body.status
        : 'resolved';

    if (!Number.isInteger(complaintId) || complaintId <= 0) {
      return res.status(400).json({ error: 'رقم الشكوى غير صحيح.' });
    }

    if (!adminResponse) {
      return res.status(400).json({ error: 'نص الرد مطلوب.' });
    }

    const updateRes = await pool.query(
      `UPDATE complaints
       SET admin_response = $1,
           status = $2
       WHERE id = $3
       RETURNING id, user_id, vehicle_id, daily_task_id, worker_id, complaint_type, comment, status, admin_response, created_at`,
      [adminResponse, nextStatus, complaintId]
    );

    if (updateRes.rowCount === 0) {
      return res.status(404).json({ error: 'الشكوى غير موجودة.' });
    }

    return res.json({
      complaint: updateRes.rows[0],
    });
  } catch (err) {
    console.error('Error in PATCH /api/complaints/:id/respond:', err);
    return res.status(500).json({ error: 'حدث خطأ أثناء تحديث الشكوى.' });
  }
});

module.exports = router;
