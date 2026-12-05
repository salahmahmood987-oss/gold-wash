/**
 * Gold Wash — Scheduler (التوزيع الأوتوماتيكي)
 * ------------------------------------------------
 * يعمل كل يوم الساعة 5:00 مساءً بتوقيت القاهرة (Africa/Cairo)،
 * ويجهّز مهام الغسيل بتاعة *بكرة* في جدول daily_tasks.
 *
 * القواعد (مطابقة لـ routes.js):
 *  - العربية تتجدول لو يوم بكرة موجود في preferred_days بتاعتها.
 *  - الجمعة مستثناة أصلاً (routes.js بيفلتر Friday)، ولو بكرة جمعة
 *    الـ scheduler بيقف من غير ما يعمل حاجة.
 *  - التشغيل Idempotent: لو المهمة موجودة أصلاً لنفس العربية ونفس
 *    التاريخ مش بتتكرر — تقدر تشغّله يدوياً بأمان.
 *  - التجميع (cluster_id): العربيات القريبة من بعض (شبكة ~2 كم)
 *    بتاخد نفس رقم المجموعة، عشان الغسّال يلف على منطقة واحدة.
 *    cluster_id رقم صحيح — لو العمود عندك text هيتقبل برضه.
 *  - assigned_worker_id بيتساب NULL: مفيش جدول عمّال في الـ routes
 *    الحالية، فالتوزيع على غسّال معيّن شغل الأدمن بعد كده.
 *  - preferred_days هي مصدر الجدول؛ weekly_frequency معلومة
 *    إدارية ومش بتقلّل الأيام (الافتراضي في routes.js 3 أيام
 *    مع weekly_frequency = 2).
 *
 * متطلبات الـ schema (لازم تكون موجودة):
 *  - vehicles(preferred_days text[], location_latitude, location_longitude)
 *  - daily_tasks(vehicle_id, task_date date, status, cluster_id,
 *      assigned_worker_id, has_complaint, complaint_id,
 *      completion_photo_url, completed_at)
 *  - يفضّل unique index: (vehicle_id, task_date) على daily_tasks
 *    عشان يمنع التكرار حتى لو اتشغّل مرتين في نفس اللحظة.
 *
 * التشغيل اليدوي: node scheduler.js  (يعمل مهام بكرة مرة واحدة)
 */

const cron = require('node-cron');
const { Pool } = require('pg');

const TIMEZONE = 'Africa/Cairo';
const CRON_EXPR = '0 17 * * *'; // كل يوم 5:00 مساءً
const GRID_DEGREES = 0.02; // ~2.2 كم — حجم خلية التجميع

const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

let pool = null;
if (process.env.DATABASE_URL) {
  pool = new Pool({ connectionString: process.env.DATABASE_URL });
} else {
  console.warn(
    '[Gold Wash Scheduler] DATABASE_URL مش مضبوط — التوزيع الأوتوماتيكي متوقف لحد ما يتضبط.'
  );
}

/** تاريخ بكرة (YYYY-MM-DD) + اسم اليوم بالإنجليزي، حسب توقيت القاهرة. */
function getTomorrowInCairo(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const get = (type) => Number(parts.find((p) => p.type === type).value);
  // نبني التاريخ بـ UTC عشان إضافة اليوم متتأثرش بتوقيت السيرفر المحلي
  const tomorrow = new Date(Date.UTC(get('year'), get('month') - 1, get('day') + 1));

  const date = tomorrow.toISOString().slice(0, 10);
  const dayName = DAY_NAMES[tomorrow.getUTCDay()];
  return { date, dayName };
}

/**
 * يولّد مهام يوم معيّن. من غير بارامترات: مهام بكرة.
 * @param {string} [targetDate] - YYYY-MM-DD
 * @param {string} [targetDayName] - e.g. 'Saturday'
 */
async function generateDailyTasks(targetDate, targetDayName) {
  const target = targetDate
    ? { date: targetDate, dayName: targetDayName || DAY_NAMES[new Date(`${targetDate}T00:00:00Z`).getUTCDay()] }
    : getTomorrowInCairo();

  if (target.dayName === 'Friday') {
    console.log(`[Gold Wash Scheduler] ${target.date} جمعة — مفيش توزيع.`);
    return { date: target.date, dayName: target.dayName, skipped: true, reason: 'Friday' };
  }

  if (!pool) {
    console.error('[Gold Wash Scheduler] مفيش اتصال بقاعدة البيانات (DATABASE_URL ناقص).');
    return { date: target.date, dayName: target.dayName, error: 'NO_DATABASE_URL' };
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // العربيات اللي يومها بكرة، وعندها موقع (من غير موقع مينفعش تتجمّع)
    const vehiclesRes = await client.query(
      `SELECT id, location_latitude, location_longitude
       FROM vehicles
       WHERE $1 = ANY(preferred_days)
         AND location_latitude IS NOT NULL
         AND location_longitude IS NOT NULL
       ORDER BY location_latitude, location_longitude`,
      [target.dayName]
    );

    // المهام اللي اتعملت أصلاً لليوم ده — عشان مفيش تكرار
    const existingRes = await client.query(
      `SELECT vehicle_id FROM daily_tasks WHERE task_date = $1`,
      [target.date]
    );
    const existing = new Set(existingRes.rows.map((r) => r.vehicle_id));

    // تجميع العربيات القريبة في نفس المجموعة (ترقيم حسب أول ظهور)
    const clusterByCell = new Map();
    let nextCluster = 1;
    const clusterOf = (lat, lng) => {
      const cell = `${Math.floor(lat / GRID_DEGREES)}:${Math.floor(lng / GRID_DEGREES)}`;
      if (!clusterByCell.has(cell)) clusterByCell.set(cell, nextCluster++);
      return clusterByCell.get(cell);
    };

    let created = 0;
    let skippedExisting = 0;
    for (const v of vehiclesRes.rows) {
      if (existing.has(v.id)) {
        skippedExisting++;
        continue;
      }
      await client.query(
        `INSERT INTO daily_tasks (vehicle_id, task_date, status, cluster_id, assigned_worker_id)
         VALUES ($1, $2, 'pending', $3, NULL)`,
        [v.id, target.date, clusterOf(v.location_latitude, v.location_longitude)]
      );
      created++;
    }

    await client.query('COMMIT');

    const summary = {
      date: target.date,
      dayName: target.dayName,
      eligible: vehiclesRes.rows.length,
      created,
      skippedExisting,
      clusters: clusterByCell.size,
    };
    console.log(
      `[Gold Wash Scheduler] ${target.date} (${target.dayName}): ${created} مهمة جديدة، ` +
        `${skippedExisting} موجودة أصلاً، ${clusterByCell.size} مجموعة، من ${vehiclesRes.rows.length} عربية مستحقة.`
    );
    return summary;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('[Gold Wash Scheduler] خطأ في التوزيع:', err.message);
    throw err;
  } finally {
    client.release();
  }
}

// التوزيع الأوتوماتيكي كل يوم 5 مساءً بتوقيت القاهرة
cron.schedule(
  CRON_EXPR,
  () => {
    generateDailyTasks().catch((err) =>
      console.error('[Gold Wash Scheduler] فشل تشغيل 5 مساءً:', err.message)
    );
  },
  { timezone: TIMEZONE }
);

console.log(`[Gold Wash Scheduler] جاهز — التوزيع كل يوم ${CRON_EXPR} بتوقيت القاهرة.`);

// تشغيل يدوي: node scheduler.js
if (require.main === module) {
  generateDailyTasks()
    .then((s) => {
      console.log('النتيجة:', JSON.stringify(s));
      return pool ? pool.end() : undefined;
    })
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { generateDailyTasks, getTomorrowInCairo };
