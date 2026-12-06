const envApiBase =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL
    ? String(import.meta.env.VITE_API_BASE_URL).trim()
    : '';

export const API_BASE_URL = envApiBase
  ? envApiBase.replace(/\/+$/, '')
  : 'https://gold-wash-api.salahmahmood987.workers.dev/api';
