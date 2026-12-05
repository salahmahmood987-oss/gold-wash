# Gold Wash — تطبيق غسيل العربيات (Android)

تطبيق موبايل (Vite + React + TypeScript + Capacitor 8) لخدمة غسيل العربيات، بثلاثة أدوار:
**عميل** (عربياتي + إضافة عربية + شكاوى)، **غسّال** (مهام اليوم + إتمام بصورة)،
**أدمن** (الشكاوى + مهام اليوم + المستخدمون والعربيات).

الواجهة عربي RTL بالكامل، بألوان ذهبي (`#C9A227` / `#D4AF37`) على أسود.
**مفيش Firebase هنا خالص** — التطبيق بيكلم باك إند Express على `/api`
(موجود في `~/workspace/gold-wash-backend/routes.js`).

## التشغيل محلياً (ويب)

```bash
npm install
npm run dev
```

## تغيير رابط الباك إند (خطوة إجبارية قبل أي اختبار حقيقي)

افتح `src/config.ts` وغيّر `API_BASE_URL` من:

```ts
export const API_BASE_URL = 'https://YOUR-GOLD-WASH-BACKEND/api'
```

لرابط الباك إند الحقيقي بعد نشره، مثال:

```ts
export const API_BASE_URL = 'https://gold-wash-api.example.com/api'
```

لحد ما يتغيّر، كل الشاشات هتعرض رسالة خطأ واضحة بدل أي بيانات وهمية —
**التطبيق مفيهوش بيانات وهمية (fake data) خالص.**

## البناء

```bash
npm run build        # tsc -b && vite build
npx cap sync android # مزامنة الويب مع مشروع الأندرويد
```

## الـ APK عبر GitHub Actions

كل push على `main`/`master` (أو تشغيل يدوي من تبويب Actions) بيبني APK ديبج
ويرفعه كـ artifact باسم **gold-wash-apk** (`.github/workflows/build-apk.yml`).
البناء المحلي بـ Gradle بيفشل في بيئة التطوير دي — استخدم الـ Actions.

تفاصيل التطبيق: `appId = com.goldwash.app`، الاسم `Gold Wash`.

## الـ endpoints المستخدمة

| الواجهة | الـ endpoint |
|---|---|
| دخول برقم التليفون | `POST /api/auth/login` |
| إنشاء حساب عميل | `POST /api/users` |
| عربيات مستخدم | `GET /api/users/:id/vehicles` |
| إضافة عربية / تحديث موقع الركنة | `POST /api/vehicles` ، `PUT /api/vehicles/:id/location` |
| مهام الغسّال / تفاصيل مهمة / إتمام | `GET /api/worker/tasks?date=` ، `GET /api/worker/tasks/:taskId` ، `POST /api/worker/tasks/:taskId/complete` |
| شكوى / رد الإدارة | `POST /api/complaints` ، `PATCH /api/complaints/:id/respond` |
| شكاوى ومهام الأدمن | `GET /api/admin/complaints` ، `GET /api/admin/tasks?date=` |

## الحدود المعروفة

- **مفيش باك إند حي لسه** — `API_BASE_URL` لسه placeholder، وكل الشاشات هتطلع
  رسالة خطأ واضحة لحد ما يتنشر الباك إند وتتغيّر القيمة في `src/config.ts`.
- **مفيش OTP** — الدخول برقم التليفون فقط (حسب عقد الباك إند). حسابات الغسّالين
  والأدمن بيعملها الأدمن مباشرة (مفيش endpoint تسجيل ليهم).
- **صورة إتمام الغسيل بتتبعت base64** — مفيش endpoint رفع صور ولا Storage في
  الباك إند، فالغسّال بيصوّر بالكاميرا (`@capacitor/camera`) والصورة بتتبعت كـ
  `data URL` في حقل `completion_photo_url` زي ما الـ route متوقع. الصور الكبيرة
  ممكن تتقل حجم قاعدة البيانات — لو الباك إند أضاف رفع صور لاحقاً، غيّر
  `completeTask` في `src/api.ts` بس.
- **حالة الغسيل لحظة بلحظة للعميل** لسه مش معروضة — مفيش endpoint في الباك إند
  بيرجّع مهام عميل معيّن (`GET /api/users/:id/tasks` مثلاً). الشاشة بتعرض مواعيد
  الغسيل من الأيام المفضلة وملاحظة واضحة بده.
- **قايمة كل المستخدمين للأدمن** مش موجودة — مفيش `GET /api/admin/users` في
  الباك إند، فالأدمن بيبحث برقم المستخدم (ID) ويشوف عربياته. القايمة الكاملة
  محتاجة الـ endpoint ده.
- **الأيقونة مؤقتة** — حرف `G` ذهبي على خلفية سوداء (`public/favicon.png` +
  أيقونات `mipmap-*` وشاشات الـ splash). تتغيّر باللوجو الحقيقي لما يجهز.
- بعض الـ endpoints المتفق عليها **مش موجودة لسه في `routes.js`** وقت بناء
  الواجهات (`POST /api/auth/login`، `GET /api/worker/tasks?date=`،
  `GET /api/users/:id/vehicles`، `GET /api/admin/complaints`،
  `GET /api/admin/tasks?date=`) — الواجهات مبنية على العقد المتفق عليه كما هو
  موصوف في مهمة البناء، وبتتعامل مع الرد سواء كان مصفوفة مباشرة أو
  `{tasks: [...]}` / `{vehicles: [...]}` / `{complaints: [...]}`.

## بنية الملفات

```
src/
  config.ts        رابط الباك إند (API_BASE_URL)
  api.ts           عميل fetch لكل الـ endpoints + رسائل خطأ عربية
  types.ts         الأنواع + ثوابت (أيام الأسبوع، أنواع الشكاوى…)
  version.ts       VERSION = '1.0.0' (بيظهر في فوتر التطبيق)
  App.tsx          الجلسة (localStorage) + التوجيه بين الأدوار
  screens/
    AuthScreen.tsx     دخول (عميل/غسّال/أدمن) + إنشاء حساب جديد
    CustomerScreen.tsx عربياتي + إضافة عربية (GPS) + شكوى
    WorkerScreen.tsx   مهام اليوم مجمّعة حسب cluster + إتمام بصورة
    AdminScreen.tsx    الشكاوى والرد + مهام اليوم + بحث عن مستخدم
  ui.tsx           مكوّنات مشتركة (Spinner / ErrorBox / EmptyState…)
android/           مشروع Capacitor (appId: com.goldwash.app)
.github/workflows/build-apk.yml  بناء APK على GitHub Actions
```
