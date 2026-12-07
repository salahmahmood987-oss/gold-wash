# Gold Wash API — Cloudflare Worker + D1

باك إند حي لتطبيق Gold Wash (غسيل عربيات متنقلة: عميل / عامل / أدمن).
نقل حرفي لعقد الـ REST بتاع `~/workspace/gold-wash-backend/` (Express +
Postgres + PostGIS) على Cloudflare Worker + D1.

**الرابط الحي:** `https://gold-wash-api.salahmahmood987.workers.dev`

## النشر

`wrangler` مش مسجّل دخول في الـ VM دي (`wrangler login` محتاج متصفح)،
فالنشر بيتم مباشرة عبر Cloudflare API بنفس نمط الـ OTP Workers
(Global API Key عبر الـ connection المسجلة `custom.cloudflare-global`):

```bash
python3 ~/workspace/scripts/cf_goldwash_deploy.py full
```

أو خطوة خطوة: `create-db` ثم `migrate --db-id <id>` ثم `seed --db-id <id>`
ثم `deploy --db-id <id>` ثم `schedules` ثم `attach-domain`.

## قاعدة البيانات

- D1 database: `gold-wash-db` — id `3348c153-9a1c-4240-8c59-62338379adb0`
- `schema.sql`: الجداول الأربعة (users / vehicles / daily_tasks / complaints).
  مفيش PostGIS: الإحداثيات `REAL` و `preferred_days` نص JSON.
- `seed.sql`: الأدمن (رقمَي صلاح) + عامل اختبار.

## الـ API (نفس العقد الأصلي، تحت `/api`)

- `GET /health` — صحة السيرفر
- `POST /users` — إنشاء/تحديث عميل **(role=customer دايماً، ممنوع أدمن/عامل)**
- `POST /auth/login {phone_number}` — لو الرقم موجود يرجّعه بدوره، لو مش موجود ينشئ عميل جديد ويرجّعه
- `POST /admin/workers {full_name, phone_number}` — الأدمن يسجّل عامل (upsert بدور worker)
- `POST /vehicles` — إضافة عربية (الجمعة بتتفلتر من preferred_days)
- `PUT /vehicles/:id/location` — تحديث موقع عربية
- `GET /users/:id/vehicles` — عربيات العميل + آخر مهمة + الشكاوى
- `GET /worker/tasks?date=YYYY-MM-DD` — مهام اليوم مرتبة بالـ cluster
- `GET /worker/tasks/:taskId` — تفاصيل مهمة + تنبيه شكوى
- `POST /worker/tasks/:taskId/complete {completion_photo_url}` — إتمام مهمة
- `POST /complaints` — شكوى جديدة (وتربطها بآخر مهمة للعربية)
- `GET /admin/complaints` / `GET /admin/tasks` / `GET /admin/users`
- `PATCH /complaints/:id/respond {admin_response, status}` — رد الأدمن
- `POST /api/admin/run-scheduler` (أو GET) — تشغيل الـ scheduler يدوياً،
  جسم اختياري `{"date": "YYYY-MM-DD"}` — الافتراضي: مهام بكرة بتوقيت القاهرة

## الـ Scheduler

- Cron Trigger كل يوم `"0 15 * * *"` = 17:00 بتوقيت القاهرة (مصر UTC+2 في ديسمبر).
- المنطق زي `scheduler.js`: مهام بكرة لكل عربية يومها في preferred_days،
  تخطّي الجمعة، تجميع العربيات القريبة grid 0.02 درجة في نفس cluster_id،
  ممنوع التكرار (`UNIQUE(vehicle_id, task_date)` + `INSERT OR IGNORE`).

## أرقام الاختبار المزروعة

- أدمن: `+201550364683` و `+201515149075` (الاسم "صلاح")
- عامل اختبار: `+201001234567` (الاسم "عامل اختبار")

## ملاحظات

- مفيش auth tokens في v1 — نفس الأصل (دخول برقم التليفون بس).
  الـ admin endpoints مفتوحة زي الأصل بالظبط.
- التطبيق لسه بيكلّم `http://10.0.2.2:3000/api` — تغيير `API_BASE_URL`
  في `~/workspace/gold-wash-app/src/config.ts` للرابط الحي شغلة وكيل الـ APK،
  مش هنا.
