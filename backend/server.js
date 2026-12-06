require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const routes = require('./routes');
require('./scheduler');

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*',
  })
);
app.use(express.json({ limit: '15mb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'Gold Wash API' });
});

app.use('/api', routes);

app.use((_req, res) => {
  res.status(404).json({ error: 'المسار المطلوب غير موجود.' });
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`[Gold Wash Backend] Listening on port ${port}`);
});
