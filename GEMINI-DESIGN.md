# Gold Wash — تصميم Gemini (2026-12-06 ~15:51)

المحادثة: https://gemini.google.com/app/a804ec2afec3b2c1
الحساب: salahmahmood987@gmail.com
الملف المرفق لجيميناي: GOLD-WASH-DESIGN-FOR-GEMINI.md (التصميم والكود الحالي كامل)

## ملخص التصميم
- الهوية: ذهبي #D4AF37 وأسود عميق #0B0B0D — جيميناي أكّد أنهما مثاليان ولم يقترح بديلاً.
- الخطوط: Cairo أو Tajawal مع fallback لخطوط النظام.
- الأزرار: min-height 44px، زر ذهبي متدرج أساسي وزر إطار ذهبي ثانوي.
- الكروت: زوايا 16px رئيسية / 14px فرعية، حدود ذهبية شفافة، ظلال ناعمة.
- وصف بصري مفصّل لكل شاشة: الدخول (رقم + كود 6 أرقام)، العميل (عربياتي + إضافة عربية + شكوى)، العامل (مهام اليوم حسب النطاق + تفاصيل + إتمام بصورة)، الأدمن (تسجيل عامل + مهام + شكاوى + مستخدمين).

## فجوات في رد جيميناي (لازم تتقفل)
1. الشعار: وصف نصي فقط («درع/خط انسيابي للسيارة مع شعاع/نجمة ذهبية») — لا يوجد كود SVG فعلي.
2. تعارض داخلي: جدول الألوان يقول --gw-gold-deep = #B88E1C بينما كود CSS يقول #c9a227.
3. سؤال جيميناي في النهاية: هل نضيف تحسينات تفاعلية في AuthScreen (إدخال الكود أوضح) أو شارة دور بجانب اسم المستخدم في الهيدر؟

## ملاحظة سقف الاستخدام
ظهر تنبيه «بلغت سقف الاستخدام. سيتجدّد سقف الاستخدام في 6:17 م» قبل الإرسال — ومع ذلك ردّ جيميناي كاملاً.

## كود styles.css الكامل من جيميناي

```css
:root {
  --gw-bg: #0b0b0d;
  --gw-surface: #141418;
  --gw-surface-2: #1c1c22;
  --gw-border: rgba(212, 175, 55, 0.28);
  --gw-gold: #d4af37;
  --gw-gold-deep: #c9a227;
  --gw-text: #f7f4eb;
  --gw-muted: #b5ae9a;
  --gw-danger: #ef4444;
  --gw-success: #22c55e;
}

* {
  box-sizing: border-box;
  -webkit-tap-highlight-color: transparent;
}

html,
body,
#root {
  margin: 0;
  padding: 0;
  min-height: 100vh;
  background-color: var(--gw-bg);
  color: var(--gw-text);
  font-family: 'Cairo', 'Tajawal', -apple-system, BlinkMacSystemFont, 'Segoe UI', Tahoma, Arial, sans-serif;
  line-height: 1.5;
  overflow-x: hidden;
}

[dir='ltr'] {
  font-variant-numeric: tabular-nums;
}

.gw-app {
  max-width: 780px;
  margin: 0 auto;
  padding: 16px 14px 56px;
}

/* الهيدر العلوي والهوية */
.gw-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 16px 18px;
  background:
    radial-gradient(circle at top left, rgba(212, 175, 55, 0.14), transparent 55%),
    linear-gradient(135deg, #17171d 0%, #0f0f13 100%);
  border: 1px solid var(--gw-border);
  border-radius: 16px;
  margin-bottom: 16px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
}

.gw-brand {
  margin: 0;
  font-size: 1.55rem;
  font-weight: 800;
  color: var(--gw-gold);
  letter-spacing: 0.4px;
  line-height: 1.2;
}

.gw-subtitle {
  margin: 4px 0 0;
  font-size: 0.86rem;
  color: var(--gw-muted);
}

.gw-user-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  background-color: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(212, 175, 55, 0.16);
  padding: 8px 12px;
  border-radius: 12px;
}

/* الكروت والبطاقات */
.gw-card {
  background-color: var(--gw-surface);
  border: 1px solid var(--gw-border);
  border-radius: 16px;
  padding: 18px 16px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
}

.gw-subcard {
  background-color: var(--gw-surface-2);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  padding: 15px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: border-color 0.2s ease, transform 0.15s ease;
}

.gw-subcard:hover {
  border-color: rgba(212, 175, 55, 0.28);
}

.gw-section-title {
  margin: 0 0 12px;
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--gw-gold);
  display: flex;
  align-items: center;
  gap: 8px;
}

.gw-gold-text {
  color: var(--gw-gold);
}

.gw-muted {
  color: var(--gw-muted);
  font-size: 0.9rem;
}

.gw-stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* النماذج والحقول */
.gw-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.gw-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--gw-text);
}

.gw-field input,
.gw-field select,
.gw-field textarea,
.gw-date-input {
  width: 100%;
  min-height: 44px;
  padding: 10px 13px;
  border-radius: 12px;
  border: 1px solid rgba(212, 175, 55, 0.32);
  background-color: #0e0e12;
  color: var(--gw-text);
  font-family: inherit;
  font-size: 0.96rem;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.gw-field textarea {
  min-height: 84px;
  resize: vertical;
}

.gw-date-input {
  width: auto;
  min-width: 165px;
}

.gw-field input:focus,
.gw-field select:focus,
.gw-field textarea:focus,
.gw-date-input:focus {
  outline: none;
  border-color: var(--gw-gold);
  box-shadow: 0 0 0 3px rgba(212, 175, 55, 0.16);
}

.gw-field input::placeholder,
.gw-field textarea::placeholder {
  color: rgba(181, 174, 154, 0.58);
}

/* الشبكات المتجاوبة */
.gw-grid-2 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
}

.gw-grid-3 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}

/* الأزرار */
.gw-btn {
  min-height: 44px;
  padding: 10px 16px;
  border-radius: 12px;
  border: none;
  font-family: inherit;
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: transform 0.14s ease, filter 0.2s ease, background-color 0.2s ease, border-color 0.2s ease;
}

.gw-btn:active:not(:disabled) {
  transform: scale(0.985);
}

.gw-btn:disabled {
  opacity: 0.52;
  cursor: not-allowed;
}

.gw-btn-gold {
  background: linear-gradient(135deg, #e2be45 0%, var(--gw-gold) 52%, var(--gw-gold-deep) 100%);
  color: #0b0b0d;
  box-shadow: 0 4px 14px rgba(212, 175, 55, 0.24);
}

.gw-btn-gold:hover:not(:disabled) {
  filter: brightness(1.06);
}

.gw-btn-outline {
  background-color: rgba(212, 175, 55, 0.05);
  color: var(--gw-gold);
  border: 1px solid rgba(212, 175, 55, 0.65);
}

.gw-btn-outline:hover:not(:disabled) {
  background-color: rgba(212, 175, 55, 0.14);
  border-color: var(--gw-gold);
}

.gw-btn-small {
  min-height: 36px;
  padding: 6px 12px;
  font-size: 0.85rem;
  border-radius: 10px;
}

/* التبويبات */
.gw-auth-tabs {
  display: flex;
  gap: 8px;
  margin: 12px 0 16px;
  flex-wrap: wrap;
}

.gw-tab {
  flex: 1;
  min-width: 105px;
  min-height: 42px;
  padding: 9px 12px;
  border-radius: 11px;
  border: 1px solid var(--gw-border);
  background: #0e0e12;
  color: var(--gw-muted);
  font-family: inherit;
  font-size: 0.9rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
}

.gw-tab:hover {
  color: var(--gw-text);
  border-color: rgba(212, 175, 55, 0.55);
}

.gw-tab.active {
  background: linear-gradient(135deg, #e2be45 0%, var(--gw-gold) 100%);
  color: #0b0b0d;
  border-color: var(--gw-gold);
  box-shadow: 0 3px 10px rgba(212, 175, 55, 0.22);
}

/* التنبيهات والحالات */
.gw-alert {
  padding: 12px 14px;
  border-radius: 12px;
  font-size: 0.92rem;
  font-weight: 600;
  margin-bottom: 12px;
}

.gw-alert-success {
  background-color: rgba(34, 197, 94, 0.14);
  border: 1px solid rgba(34, 197, 94, 0.65);
  color: #bbf7d0;
}

.gw-alert-error {
  background-color: rgba(239, 68, 68, 0.15);
  border: 1px solid rgba(239, 68, 68, 0.7);
  color: #fecaca;
}

.gw-alert-danger {
  background-color: rgba(239, 68, 68, 0.18);
  border: 1px solid var(--gw-danger);
  border-right: 4px solid var(--gw-danger);
  color: #fee2e2;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.gw-row-between {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.gw-badge {
  background-color: rgba(212, 175, 55, 0.15);
  color: var(--gw-gold);
  border: 1px solid rgba(212, 175, 55, 0.45);
  padding: 4px 11px;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 700;
  white-space: nowrap;
}

/* قوائم السيارات والمهام */
.gw-car-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.gw-meta-line {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  font-size: 0.88rem;
  color: var(--gw-muted);
}

.gw-notes-box {
  background-color: #0e0e12;
  border-right: 3px solid var(--gw-gold);
  padding: 9px 12px;
  border-radius: 8px;
  font-size: 0.9rem;
  color: var(--gw-text);
}

.gw-actions-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.gw-link-gold {
  color: var(--gw-gold);
  font-size: 0.9rem;
  font-weight: 700;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.gw-link-gold:hover {
  text-decoration: underline;
}

/* شرائح أيام الأسبوع */
.gw-days-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.gw-day-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 38px;
  padding: 7px 13px;
  border-radius: 999px;
  border: 1px solid var(--gw-border);
  background-color: #0e0e12;
  color: var(--gw-text);
  font-size: 0.86rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.18s ease;
}

.gw-day-chip input[type='checkbox'] {
  accent-color: var(--gw-gold);
  cursor: pointer;
}

.gw-day-chip.selected {
  background-color: rgba(212, 175, 55, 0.2);
  border-color: var(--gw-gold);
  color: var(--gw-gold);
}

.gw-day-chip.disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

/* الخريطة والصور */
.gw-map-box {
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--gw-border);
  background-color: #0e0e12;
}

.gw-map-iframe {
  width: 100%;
  height: 195px;
  border: 0;
  display: block;
}

.gw-photo-preview {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.gw-wash-img {
  max-width: 100%;
  max-height: 250px;
  object-fit: cover;
  border-radius: 12px;
  border: 1px solid var(--gw-border);
  margin-top: 4px;
}

/* سجل الشكاوى ورد الإدارة */
.gw-complaints-history {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.gw-complaint-item {
  font-size: 0.86rem;
  background-color: #0e0e12;
  border: 1px solid rgba(255, 255, 255, 0.06);
  padding: 9px 11px;
  border-radius: 10px;
}

.gw-admin-reply {
  color: var(--gw-gold);
  margin-top: 5px;
  padding-top: 5px;
  border-top: 1px dashed rgba(212, 175, 55, 0.25);
}

/* شاشة العامل والنطاقات الجغرافية */
.gw-cluster-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.gw-cluster-header {
  font-size: 0.94rem;
  font-weight: 800;
  color: var(--gw-gold);
  padding: 6px 2px;
  border-bottom: 1px dashed var(--gw-border);
}

.gw-task-tile {
  width: 100%;
  text-align: right;
  background-color: var(--gw-surface-2);
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 14px;
  padding: 13px 14px;
  color: var(--gw-text);
  font-family: inherit;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: border-color 0.2s ease, background-color 0.2s ease, transform 0.15s ease;
}

.gw-task-tile:hover {
  border-color: rgba(212, 175, 55, 0.45);
  background-color: #212129;
}

.gw-task-tile.selected {
  border-color: var(--gw-gold);
  background-color: rgba(212, 175, 55, 0.08);
  box-shadow: 0 0 0 1px rgba(212, 175, 55, 0.35);
}

.gw-complaint-tag {
  color: #fca5a5;
  background-color: rgba(239, 68, 68, 0.14);
  border: 1px solid rgba(239, 68, 68, 0.4);
  border-radius: 8px;
  padding: 4px 8px;
  width: fit-content;
  font-size: 0.83rem;
  font-weight: 700;
}

.gw-detail-rows {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-bottom: 14px;
  padding: 12px;
  border-radius: 12px;
  background-color: var(--gw-surface-2);
  border: 1px solid rgba(255, 255, 255, 0.07);
  font-size: 0.94rem;
}

.gw-mini-car {
  font-size: 0.88rem;
  color: var(--gw-muted);
  padding-right: 6px;
}

/* مودال التحديث */
.gw-update-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(0, 0, 0, 0.76);
  backdrop-filter: blur(4px);
}

.gw-update-modal {
  width: 100%;
  max-width: 420px;
  padding: 24px 20px;
  text-align: center;
  background: var(--gw-surface);
  border: 1px solid var(--gw-gold);
  border-radius: 18px;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.65);
}

.gw-update-icon {
  font-size: 2rem;
}

.gw-update-modal h2 {
  margin: 8px 0;
  color: var(--gw-gold);
  font-size: 1.2rem;
}

.gw-update-error {
  color: var(--gw-danger);
  font-weight: 600;
}

.gw-update-actions {
  display: flex;
  gap: 10px;
  justify-content: center;
  flex-wrap: wrap;
  margin-top: 16px;
}

@media (max-width: 480px) {
  .gw-app {
    padding: 12px 10px 48px;
  }

  .gw-card {
    padding: 15px 13px;
    border-radius: 14px;
  }

  .gw-header {
    padding: 14px;
  }

  .gw-brand {
    font-size: 1.38rem;
  }
}
```
