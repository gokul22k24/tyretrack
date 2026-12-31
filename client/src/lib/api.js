import axios from 'axios';

const TOKEN_KEY = 'tyretrack_token';

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

// In dev, Vite proxies /api -> http://localhost:4000.
const http = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

http.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Unwrap the { success, data, message, meta } envelope.
http.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isAuthAttempt =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/forgot-password') ||
      url.includes('/auth/reset-password');

    if (status === 401 && !isAuthAttempt) {
      setAuthToken('');
      window.dispatchEvent(new CustomEvent('tyretrack:unauthorized'));
    }

    const message =
      error?.response?.data?.message ||
      (error?.request ? 'Cannot reach the TyreTrack server. Is it running on port 4000?' : error.message) ||
      'Something went wrong';
    return Promise.reject(new Error(message));
  },
);

export const api = {
  health: () => http.get('/health'),

  auth: {
    register: (body) => http.post('/auth/register', body),
    login: (body) => http.post('/auth/login', body),
    logout: () => http.post('/auth/logout'),
    me: () => http.get('/auth/me'),
    updateProfile: (body) => http.put('/auth/profile', body),
    changePassword: (body) => http.put('/auth/password', body),
    forgotPassword: (body) => http.post('/auth/forgot-password', body),
    resetPassword: (body) => http.post('/auth/reset-password', body),
  },

  dashboard: () => http.get('/dashboard/summary'),

  // Vehicles
  vehicles: () => http.get('/vehicles'),
  vehicle: (id) => http.get(`/vehicles/${id}`),
  createVehicle: (body) => http.post('/vehicles', body),
  updateVehicle: (id, body) => http.put(`/vehicles/${id}`, body),
  deleteVehicle: (id) => http.delete(`/vehicles/${id}`),

  // Tyres
  tyres: (params) => http.get('/tyres', { params }),
  tyre: (id) => http.get(`/tyres/${id}`),
  createTyre: (body) => http.post('/tyres', body),
  registerTyreSet: (body) => http.post('/tyres/register-set', body),
  updateTyre: (id, body) => http.put(`/tyres/${id}`, body),
  retireTyre: (id, reason) => http.patch(`/tyres/${id}/retire`, { reason }),
  saveReading: (id, body) => http.patch(`/tyres/${id}/reading`, body),
  pressureHistory: (params) => http.get('/tyres/pressure-history', { params }),
  recordPressure: (body) => http.post('/tyres/pressure-history', body),
  treadHistory: (params) => http.get('/tyres/tread-history', { params }),
  recordTread: (body) => http.post('/tyres/tread-history', body),
  deleteTyre: (id) => http.delete(`/tyres/${id}`),

  // Services
  services: (params) => http.get('/services', { params }),
  createService: (body) => http.post('/services', body),
  updateService: (id, body) => http.put(`/services/${id}`, body),
  deleteService: (id) => http.delete(`/services/${id}`),

  // Alerts
  alerts: () => http.get('/alerts'),
};

export default api;
