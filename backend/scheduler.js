const cron = require('node-cron');
const { Pool } = require('pg');

const TIMEZONE = 'Africa/Cairo';
const GRID_SIZE_DEGREES = 0.02; // ~2 km grid bucket

let pool = null;

function getPool() {
  if (!process.env.DATABASE_URL) {
    return null;
  }
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });
  }
  return pool;
}

function formatDateInTimeZone(dateObj, timeZone = TIMEZONE) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(dateObj);
}

function getWeekdayNameInTimeZone(dateObj, timeZone = TIMEZONE) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'long',
  }).format(dateObj);
}

function getTomorrowInCairo(referenceDate = new Date()) {
  const cairoTodayStr = formatDateInTimeZone(referenceDate, TIMEZONE);
  const [year, month, day] = cairoTodayStr.split('-').map(Number);
  const tomorrowUtcMidnight = new Date(Date.UTC(year, month - 1, day + 1, 12, 0, 0));
  const dateStr = formatDateInTimeZone(tomorrowUtcMidnight, TIMEZONE);
  const weekday = getWeekdayNameInTimeZone(tomorrowUtcMidnight, TIMEZONE);
  return { dateStr, weekday };
}

function computeClusterId(lat, lng) {
  const safeLat = Number.isFinite(Number(lat)) ? Number(lat) : 0;
  const safeLng = Number.isFinite(Number(lng)) ? Number(lng) : 0;
  const latBucket = Math.floor(safeLat / GRID_SIZE_DEGREES);
  const lngBucket = Math.floor(safeLng / GRID_SIZE_DEGREES);
  const raw = Math.abs(latBucket * 73856093 ^ lngBucket * 19349663);
  return (raw % 1000000) + 1;
}

async function generateDailyTasks(overrideTarget = null) {
  const db = getPool();
  if (!db) {
    console.warn('[Gold Wash Scheduler] Warning: DATABASE_URL is missing. Skipping daily task generation.');
    return { skipped: true, reason: 'DATABASE_URL missing', createdCount: 0 };
  }

  const target = overrideTarget || getTomorrowInCairo(new Date());
  const { dateStr: taskDate, weekday } = target;

  if (weekday === 'Friday') {
    console.log(`[Gold Wash Scheduler] Skipping ${taskDate} (${weekday}) — no washing on Friday.`);
    return { skipped: true, reason: 'Friday', taskDate, createdCount: 0 };
  }

  const client = await db.connect();
  try {
    await client.query('BEGIN');

    const vehiclesRes = await client.query(
      `SELECT
          v.id AS vehicle_id,
          v.location_latitude,
          v.location_longitude,
          COALESCE(v.location_latitude, ST_Y(v.location::geometry)) AS lat,
          COALESCE(v.location_longitude, ST_X(v.location::geometry)) AS lng,
          (
            SELECT c.id
            FROM complaints c
            WHERE c.vehicle_id = v.id
              AND c.status IN ('open', 'in_progress')
            ORDER BY c.created_at DESC, c.id DESC
            LIMIT 1
          ) AS active_complaint_id
       FROM vehicles v
       WHERE $1 = ANY(v.preferred_days)
       ORDER BY v.id ASC`,
      [weekday]
    );

    let createdCount = 0;

    for (const row of vehiclesRes.rows) {
      const clusterId = computeClusterId(row.lat, row.lng);
      const hasComplaint = Boolean(row.active_complaint_id);
      const complaintId = row.active_complaint_id || null;

      const insertRes = await client.query(
        `INSERT INTO daily_tasks (
            vehicle_id,
            task_date,
            status,
            cluster_id,
            assigned_worker_id,
            has_complaint,
            complaint_id
          )
         VALUES ($1, $2, 'pending', $3, NULL, $4, $5)
         ON CONFLICT (vehicle_id, task_date) DO NOTHING
         RETURNING id`,
        [row.vehicle_id, taskDate, clusterId, hasComplaint, complaintId]
      );

      if (insertRes.rowCount > 0) {
        createdCount += 1;
      }
    }

    await client.query('COMMIT');
    console.log(
      `[Gold Wash Scheduler] Date ${taskDate} (${weekday}): ${createdCount} new tasks created out of ${vehiclesRes.rows.length} matching vehicles.`
    );
    return {
      skipped: false,
      taskDate,
      weekday,
      matchedVehicles: vehiclesRes.rows.length,
      createdCount,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Gold Wash Scheduler] Error generating daily tasks:', err);
    throw err;
  } finally {
    client.release();
  }
}

function startScheduler() {
  if (!process.env.DATABASE_URL) {
    console.warn('[Gold Wash Scheduler] Warning: DATABASE_URL is not set. Scheduler cron registered but DB calls will warn until configured.');
  }

  cron.schedule(
    '0 17 * * *',
    () => {
      generateDailyTasks().catch((err) => {
        console.error('[Gold Wash Scheduler] Unhandled scheduled run error:', err);
      });
    },
    { timezone: TIMEZONE }
  );

  console.log('[Gold Wash Scheduler] Ready — daily distribution at 17:00 Africa/Cairo.');
}

// Manual run: `node scheduler.js` generates tomorrow's tasks once and exits.
// (Merged from the hand-built scheduler.mine.js — the bundle had no manual mode:
// running it directly would only register the cron and hang forever.)
if (require.main === module) {
  generateDailyTasks()
    .then((summary) => {
      console.log('Result:', JSON.stringify(summary));
      return pool ? pool.end() : undefined;
    })
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
} else {
  startScheduler();
}

module.exports = {
  generateDailyTasks,
  getTomorrowInCairo,
  startScheduler,
};
