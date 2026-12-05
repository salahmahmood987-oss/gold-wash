const express = require('express');
const { Pool } = require('pg');

const router = express.Router();
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

function buildGoogleMapsUrl(lat, lng) {
  return `https://www.google.com/maps?q=${Number(lat)},${Number(lng)}`;
}

// 1. إنشاء حساب مستخدم جديد (عميل فقط — مفيش إنشاء أدمن من الـ API؛
// الأدمن بيتزرع من قاعدة البيانات بس، شوف schema.sql)
router.post('/users', async (req, res) => {
  const { full_name, phone_number } = req.body;

  if (!full_name || !phone_number) {
    return res.status(400).json({ error: 'الاسم ورقم الهاتف مطلوبان.' });
  }

  // أي role جاي من الطلب بيتجاهل تماماً — المستخدم الجديد 'customer' دايماً
  const userRole = 'customer';

  try {
    const result = await pool.query(
      `INSERT INTO users (full_name, phone_number, role)
       VALUES ($1, $2, $3)
       ON CONFLICT (phone_number) DO UPDATE SET full_name = EXCLUDED.full_name
       RETURNING id, full_name, phone_number, role`,
      [full_name, phone_number, userRole]
    );

    return res.status(201).json({
      message: 'تم تسجيل المستخدم بنجاح.',
      user: result.rows[0],
    });
  } catch (err) {
    console.error('خطأ في إنتاج المستخدم:', err);
    return res.status(500).json({ error: 'حدث خطأ في قاعدة البيانات.' });
  }
});

// 2. إضافة سيارة جديدة للعميل (دعم تعدد السيارات)
router.post('/vehicles', async (req, res) => {
  const {
    user_id,
    make_model,
    license_plate,
    color,
    wash_type,
    weekly_frequency,
    preferred_days,
    latitude,
    longitude,
    location_notes,
  } = req.body;

  if (!user_id || !make_model || !license_plate || !latitude || !longitude) {
    return res.status(400).json({
      error: 'بيانات السيارة الأساسية مطلوبة (user_id, make_model, license_plate, latitude, longitude).',
    });
  }

  // فلترة الجمعة وحماية الأيام المفضلة
  const validDays = Array.isArray(preferred_days)
    ? preferred_days.filter((d) => d !== 'Friday')
    : ['Saturday', 'Monday', 'Wednesday'];

  const googleMapsUrl = buildGoogleMapsUrl(latitude, longitude);

  try {
    const result = await pool.query(
      `INSERT INTO vehicles 
        (user_id, make_model, license_plate, color, wash_type, weekly_frequency, preferred_days, location, location_latitude, location_longitude, google_maps_url, location_notes)
       VALUES 
        ($1, $2, $3, $4, $5, $6, $7, ST_SetSRID(ST_MakePoint($9, $8), 4326), $8, $9, $10, $11)
       RETURNING *`,
      [
        user_id,
        make_model,
        license_plate,
        color || 'أسود',
        wash_type || 'dry',
        weekly_frequency || 2,
        validDays,
        latitude,
        longitude,
        googleMapsUrl,
        location_notes || null,
      ]
    );

    return res.status(201).json({
      message: 'تمت إضافة السيارة بنجاح.',
      vehicle: result.rows[0],
    });
  } catch (err) {
    console.error('خطأ في إضافة السيارة:', err);
    return res.status(500).json({ error: 'تعذر إضافة السيارة.' });
  }
});

// 3. تحديث موقع ركنة السيارة (GPS)
router.put('/vehicles/:id/location', async (req, res) => {
  const vehicleId = Number(req.params.id);
  const { latitude, longitude, location_notes } = req.body;

  if (isNaN(vehicleId) || latitude === undefined || longitude === undefined) {
    return res.status(400).json({ error: 'معطيات الموقع غير صحيحة.' });
  }

  const googleMapsUrl = buildGoogleMapsUrl(latitude, longitude);

  try {
    const result = await pool.query(
      `UPDATE vehicles
       SET location_latitude = $1,
           location_longitude = $2,
           location = ST_SetSRID(ST_MakePoint($2, $1), 4326),
           google_maps_url = $3,
           location_notes = COALESCE($4, location_notes)
       WHERE id = $5
       RETURNING *`,
      [latitude, longitude, googleMapsUrl, location_notes || null, vehicleId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'السيارة غير موجودة.' });
    }

    return res.json({
      message: 'تم حفظ موقع السيارة بنجاح.',
      vehicle: result.rows[0],
    });
  } catch (err) {
    console.error('خطأ في تحديث موقع السيارة:', err);
    return res.status(500).json({ error: 'حدث خطأ في السيرفر.' });
  }
});

// 4. تقديم شكوى من العميل
router.post('/complaints', async (req, res) => {
  const { user_id, vehicle_id, daily_task_id, complaint_type, comment } = req.body;

  if (!user_id || !vehicle_id || !comment) {
    return res.status(400).json({ error: 'بيانات الشكوى غير مكتملة.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const taskRes = await client.query(
      `SELECT id, assigned_worker_id
       FROM daily_tasks
       WHERE ($1::int IS NOT NULL AND id = $1) OR vehicle_id = $2
       ORDER BY task_date DESC, id DESC
       LIMIT 1`,
      [daily_task_id || null, vehicle_id]
    );

    const task = taskRes.rows[0] || null;

    const complaintRes = await client.query(
      `INSERT INTO complaints
        (user_id, vehicle_id, daily_task_id, worker_id, complaint_type, comment, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'open')
       RETURNING *`,
      [
        user_id,
        vehicle_id,
        task ? task.id : null,
        task ? task.assigned_worker_id : null,
        complaint_type || 'bad_wash',
        comment,
      ]
    );

    const complaint = complaintRes.rows[0];

    if (task) {
      await client.query(
        `UPDATE daily_tasks
         SET has_complaint = TRUE,
             complaint_id = $1
         WHERE id = $2`,
        [complaint.id, task.id]
      );
    }

    await client.query('COMMIT');
    return res.status(201).json({
      message: 'تم تسجيل الشكوى وتنبيه العامل بها.',
      complaint,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('خطأ في تسجيل الشكوى:', err);
    return res.status(500).json({ error: 'فشل حفظ الشكوى.' });
  } finally {
    client.release();
  }
});

// 5. رد الإدارة وتحديث الشكوى
router.patch('/complaints/:id/respond', async (req, res) => {
  const complaintId = Number(req.params.id);
  const { admin_response, status } = req.body;

  if (isNaN(complaintId) || !admin_response) {
    return res.status(400).json({ error: 'معرف الشكوى والرد مطلوبة.' });
  }

  const nextStatus = ['open', 'in_progress', 'resolved'].includes(status) ? status : 'resolved';

  try {
    const result = await pool.query(
      `UPDATE complaints
       SET admin_response = $1,
           status = $2
       WHERE id = $3
       RETURNING *`,
      [admin_response, nextStatus, complaintId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'الشكوى غير موجودة.' });
    }

    return res.json({
      message: 'تم إرسال الرد للعميل بنجاح.',
      complaint: result.rows[0],
    });
  } catch (err) {
    console.error('خطأ في الرد على الشكوى:', err);
    return res.status(500).json({ error: 'حدث خطأ في قاعدة البيانات.' });
  }
});

// 6. تفاصيل الغسلة للعامل + تنبيه الشكوى واللوكيشن
router.get('/worker/tasks/:taskId', async (req, res) => {
  const taskId = Number(req.params.taskId);
  if (isNaN(taskId)) return res.status(400).json({ error: 'رقم المهمة غير صحيح.' });

  try {
    const result = await pool.query(
      `SELECT
          dt.id AS task_id, dt.task_date, dt.status, dt.cluster_id, dt.has_complaint, dt.completion_photo_url,
          v.id AS vehicle_id, v.make_model, v.license_plate, v.color, v.wash_type, v.location_notes,
          COALESCE(v.location_latitude, ST_Y(v.location::geometry)) AS latitude,
          COALESCE(v.location_longitude, ST_X(v.location::geometry)) AS longitude,
          v.google_maps_url,
          u.full_name AS customer_name, u.phone_number AS customer_phone,
          c.id AS complaint_id, c.complaint_type, c.comment AS complaint_comment, c.status AS complaint_status, c.admin_response
       FROM daily_tasks dt
       JOIN vehicles v ON v.id = dt.vehicle_id
       JOIN users u ON u.id = v.user_id
       LEFT JOIN complaints c ON c.id = dt.complaint_id
       WHERE dt.id = $1`,
      [taskId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'المهمة غير موجودة.' });
    }

    const row = result.rows[0];
    return res.json({
      task: {
        id: row.task_id,
        date: row.task_date,
        status: row.status,
        cluster_id: row.cluster_id,
        completion_photo_url: row.completion_photo_url,
      },
      vehicle: {
        id: row.vehicle_id,
        make_model: row.make_model,
        license_plate: row.license_plate,
        color: row.color,
        wash_type: row.wash_type,
        location: {
          latitude: Number(row.latitude),
          longitude: Number(row.longitude),
          google_maps_url: row.google_maps_url || buildGoogleMapsUrl(row.latitude, row.longitude),
          notes: row.location_notes,
        },
      },
      customer: {
        name: row.customer_name,
        phone: row.customer_phone,
      },
      complaint_alert: row.has_complaint || row.complaint_id
        ? {
            has_complaint: true,
            complaint_id: row.complaint_id,
            type: row.complaint_type,
            comment: row.complaint_comment,
            status: row.complaint_status,
            admin_response: row.admin_response,
          }
        : { has_complaint: false },
    });
  } catch (err) {
    console.error('خطأ في جلب بيانات المهمة:', err);
    return res.status(500).json({ error: 'خطأ في السيرفر.' });
  }
});

// 7. إتمام المهمة ورفع الصورة (إشعار مصوّر للعميل)
router.post('/worker/tasks/:taskId/complete', async (req, res) => {
  const taskId = Number(req.params.taskId);
  const { completion_photo_url } = req.body;

  if (isNaN(taskId) || !completion_photo_url) {
    return res.status(400).json({ error: 'رقم المهمة وصورة إتمام الغسيل مطلوبان.' });
  }

  try {
    const result = await pool.query(
      `UPDATE daily_tasks
       SET status = 'completed',
           completion_photo_url = $1,
           completed_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING *`,
      [completion_photo_url, taskId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'المهمة غير موجودة.' });
    }

    return res.json({
      message: 'تم تسجيل إتمام الغسلة وإرسال الصورة للعميل بنجاح.',
      customer_notification: {
        type: 'WASH_COMPLETED',
        vehicle_id: result.rows[0].vehicle_id,
        photo_url: result.rows[0].completion_photo_url,
      },
    });
  } catch (err) {
    console.error('خطأ في إتمام المهمة:', err);
    return res.status(500).json({ error: 'حدث خطأ في السيرفر.' });
  }
});

// --- أدوات مساعدة للـ endpoints الجديدة ---

// تحقق من صيغة التاريخ YYYY-MM-DD وأنه تاريخ حقيقي
function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

// توحيد شكل المهمة في قوائم المهام (عامل / أدمن) زي تفاصيل المهمة في (6)
function mapTaskRow(row) {
  const task = {
    id: row.task_id,
    date: row.task_date,
    status: row.status,
    cluster_id: row.cluster_id,
    assigned_worker_id: row.assigned_worker_id,
    has_complaint: row.has_complaint,
    completion_photo_url: row.completion_photo_url,
    completed_at: row.completed_at,
    vehicle: {
      id: row.vehicle_id,
      make_model: row.make_model,
      license_plate: row.license_plate,
      color: row.color,
      wash_type: row.wash_type,
      location: {
        latitude: row.latitude === null || row.latitude === undefined ? null : Number(row.latitude),
        longitude: row.longitude === null || row.longitude === undefined ? null : Number(row.longitude),
        google_maps_url: row.google_maps_url,
        notes: row.location_notes,
      },
    },
    customer: {
      id: row.customer_id,
      name: row.customer_name,
      phone: row.customer_phone,
    },
  };
  // اسم العامل المكلّف — موجود في قايمة الأدمن بس
  if (row.worker_name !== undefined) {
    task.worker = row.assigned_worker_id
      ? { id: row.assigned_worker_id, name: row.worker_name }
      : null;
  }
  return task;
}

const TASK_LIST_SELECT = `
  SELECT
    dt.id AS task_id, dt.task_date, dt.status, dt.cluster_id,
    dt.assigned_worker_id, dt.has_complaint, dt.completion_photo_url, dt.completed_at,
    v.id AS vehicle_id, v.make_model, v.license_plate, v.color, v.wash_type, v.location_notes,
    COALESCE(v.location_latitude, ST_Y(v.location::geometry)) AS latitude,
    COALESCE(v.location_longitude, ST_X(v.location::geometry)) AS longitude,
    v.google_maps_url,
    u.id AS customer_id, u.full_name AS customer_name, u.phone_number AS customer_phone
  FROM daily_tasks dt
  JOIN vehicles v ON v.id = dt.vehicle_id
  JOIN users u ON u.id = v.user_id
  WHERE dt.task_date = COALESCE($1::date, CURRENT_DATE)
  ORDER BY dt.cluster_id ASC NULLS LAST, dt.id ASC
`;

// 8. تسجيل الدخول برقم الهاتف (من غير كلمة سر / توكن — شوف الملاحظة في التقرير)
router.post('/auth/login', async (req, res) => {
  const { phone_number } = req.body;

  if (!phone_number) {
    return res.status(400).json({ error: 'رقم الهاتف مطلوب.' });
  }

  try {
    const result = await pool.query(
      `SELECT id, full_name, phone_number, role, created_at
       FROM users
       WHERE phone_number = $1`,
      [phone_number]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'لا يوجد حساب مرتبط برقم الهاتف هذا.' });
    }

    return res.json({
      message: 'تم تسجيل الدخول بنجاح.',
      user: result.rows[0],
    });
  } catch (err) {
    console.error('خطأ في تسجيل الدخول:', err);
    return res.status(500).json({ error: 'حدث خطأ في قاعدة البيانات.' });
  }
});

// 9. قايمة مهام يوم للعامل (?date=YYYY-MM-DD — الافتراضي تاريخ النهاردة)
router.get('/worker/tasks', async (req, res) => {
  const { date } = req.query;

  if (date && !isValidDateString(date)) {
    return res.status(400).json({ error: 'صيغة التاريخ غير صحيحة، استخدم YYYY-MM-DD.' });
  }

  try {
    const result = await pool.query(TASK_LIST_SELECT, [date || null]);
    return res.json({
      date: date || (result.rows[0] ? result.rows[0].task_date : null),
      tasks: result.rows.map(mapTaskRow),
    });
  } catch (err) {
    console.error('خطأ في جلب مهام العامل:', err);
    return res.status(500).json({ error: 'خطأ في السيرفر.' });
  }
});

// 10. كل الشكاوى للأدمن — من الأحدث للأقدم، مع اسم العميل وبيانات العربية
router.get('/admin/complaints', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
          c.id, c.user_id, c.vehicle_id, c.daily_task_id, c.worker_id,
          c.complaint_type, c.comment, c.status, c.admin_response, c.created_at,
          u.full_name AS customer_name, u.phone_number AS customer_phone,
          v.make_model, v.license_plate, v.color, v.wash_type
       FROM complaints c
       JOIN users u ON u.id = c.user_id
       JOIN vehicles v ON v.id = c.vehicle_id
       ORDER BY c.created_at DESC, c.id DESC`
    );

    const complaints = result.rows.map((row) => ({
      id: row.id,
      user_id: row.user_id,
      vehicle_id: row.vehicle_id,
      daily_task_id: row.daily_task_id,
      worker_id: row.worker_id,
      complaint_type: row.complaint_type,
      comment: row.comment,
      status: row.status,
      admin_response: row.admin_response,
      created_at: row.created_at,
      customer: {
        name: row.customer_name,
        phone: row.customer_phone,
      },
      vehicle: {
        make_model: row.make_model,
        license_plate: row.license_plate,
        color: row.color,
        wash_type: row.wash_type,
      },
    }));

    return res.json({ complaints });
  } catch (err) {
    console.error('خطأ في جلب الشكاوى:', err);
    return res.status(500).json({ error: 'خطأ في السيرفر.' });
  }
});

// 11. قايمة مهام يوم للأدمن (?date=YYYY-MM-DD — الافتراضي تاريخ النهاردة)
router.get('/admin/tasks', async (req, res) => {
  const { date } = req.query;

  if (date && !isValidDateString(date)) {
    return res.status(400).json({ error: 'صيغة التاريخ غير صحيحة، استخدم YYYY-MM-DD.' });
  }

  try {
    const result = await pool.query(
      `SELECT
          dt.id AS task_id, dt.task_date, dt.status, dt.cluster_id,
          dt.assigned_worker_id, dt.has_complaint, dt.completion_photo_url, dt.completed_at,
          v.id AS vehicle_id, v.make_model, v.license_plate, v.color, v.wash_type, v.location_notes,
          COALESCE(v.location_latitude, ST_Y(v.location::geometry)) AS latitude,
          COALESCE(v.location_longitude, ST_X(v.location::geometry)) AS longitude,
          v.google_maps_url,
          u.id AS customer_id, u.full_name AS customer_name, u.phone_number AS customer_phone,
          w.full_name AS worker_name
       FROM daily_tasks dt
       JOIN vehicles v ON v.id = dt.vehicle_id
       JOIN users u ON u.id = v.user_id
       LEFT JOIN users w ON w.id = dt.assigned_worker_id
       WHERE dt.task_date = COALESCE($1::date, CURRENT_DATE)
       ORDER BY dt.cluster_id ASC NULLS LAST, dt.id ASC`,
      [date || null]
    );

    return res.json({
      date: date || (result.rows[0] ? result.rows[0].task_date : null),
      tasks: result.rows.map(mapTaskRow),
    });
  } catch (err) {
    console.error('خطأ في جلب مهام الأدمن:', err);
    return res.status(500).json({ error: 'خطأ في السيرفر.' });
  }
});

// 12. عربيات عميل معيّن
router.get('/users/:id/vehicles', async (req, res) => {
  const userId = Number(req.params.id);

  if (isNaN(userId)) {
    return res.status(400).json({ error: 'رقم المستخدم غير صحيح.' });
  }

  try {
    const userRes = await pool.query('SELECT id FROM users WHERE id = $1', [userId]);

    if (userRes.rowCount === 0) {
      return res.status(404).json({ error: 'المستخدم غير موجود.' });
    }

    const result = await pool.query(
      `SELECT * FROM vehicles WHERE user_id = $1 ORDER BY id ASC`,
      [userId]
    );

    return res.json({ vehicles: result.rows });
  } catch (err) {
    console.error('خطأ في جلب عربيات المستخدم:', err);
    return res.status(500).json({ error: 'خطأ في السيرفر.' });
  }
});

module.exports = router;
