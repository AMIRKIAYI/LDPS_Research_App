import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 15000,
});

api.interceptors.request.use(cfg => {
  const t = localStorage.getItem('ldps_token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('ldps_token');
      localStorage.removeItem('ldps_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);