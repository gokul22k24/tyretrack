import axios from 'axios';

// In dev, Vite proxies /api -> http://localhost:4000.
// In production, serve the built client from the same origin or set a proxy.
const http = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Unwrap the { success, data, message, meta } envelope.
http.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error?.response?.data?.message ||
      (error?.request ? 'Cannot reach the TyreTrack server. Is it running on port 4000?' : error.message) ||
      'Something went wrong';
    return Promise.reject(new Error(message));
  },
);

export const api = {
  health: () => http.get('/health'),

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
  updateTyre: (id, body) => http.put(`/tyres/${id}`, body),
  retireTyre: (id, reason) => http.patch(`/tyres/${id}/retire`, { reason }),
  saveReading: (id, body) => http.patch(`/tyres/${id}/reading`, body),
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
