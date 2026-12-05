/**
 * رابط الباك إند (Express) — لازم يتغيّر لرابط الباك إند الحقيقي بعد نشره.
 * مثال: 'https://gold-wash-api.example.com/api'
 * لحد ما يتغيّر، كل الشاشات هتعرض رسالة خطأ واضحة بدل بيانات وهمية.
 */
export const API_BASE_URL = 'https://YOUR-GOLD-WASH-BACKEND/api'

/** هل رابط الباك إند لسه placeholder؟ (عشان رسالة الخطأ تبقى أوضح) */
export const API_URL_IS_PLACEHOLDER = API_BASE_URL.includes('YOUR-GOLD-WASH-BACKEND')
