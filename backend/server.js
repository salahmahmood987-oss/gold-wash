require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const routes = require('./routes');
require('./scheduler'); // تفعيل التوزيع الأوتوماتيكي الساعة 5:00 مساءً

const app = express();

// إعدادات الأمان والحماية وتفادي الحظر بين النطاقات
app.use(helmet());
app.use(cors({ origin: '*' }));
app.use(express.json());

// ربط المسارات العامة للنظام
app.use('/api', routes);

// التعامل مع المسارات غير المعرفة
app.use((req, res) => {
  res.status(404).json({ error: 'المسار المطلوب غير موجود.' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`[Gold Wash System] Server is live and secure on port ${PORT}`);
});
