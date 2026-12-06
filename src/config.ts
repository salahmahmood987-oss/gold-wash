const envApiBase =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL
    ? String(import.meta.env.VITE_API_BASE_URL).trim()
    : '';

export const API_BASE_URL = envApiBase
  ? envApiBase.replace(/\/+$/, '')
  : 'http://10.0.2.2:3000/api';
