import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cineverse_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected network error occurred';
    return Promise.reject(new Error(message));
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data).then((r) => r.data),
  login: (data) => api.post('/auth/login', data).then((r) => r.data),
  googleLogin: (idToken) => api.post('/auth/google', { idToken }).then((r) => r.data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  updateProfile: (data) => api.put('/auth/profile', data).then((r) => r.data),
  toggleFavorite: (movieId) => api.post(`/auth/favorites/${movieId}`).then((r) => r.data),
};

export const moviesAPI = {
  list: (params) => api.get('/movies', { params }).then((r) => r.data),
  get: (id) => api.get(`/movies/${id}`).then((r) => r.data),
  addReview: (id, data) => api.post(`/movies/${id}/reviews`, data).then((r) => r.data),
};

export const cinemasAPI = {
  list: (params) => api.get('/cinemas', { params }).then((r) => r.data),
  get: (id) => api.get(`/cinemas/${id}`).then((r) => r.data),
};

export const showsAPI = {
  list: (params) => api.get('/shows', { params }).then((r) => r.data),
  get: (id) => api.get(`/shows/${id}`).then((r) => r.data),
  getSeats: (id, sessionId) =>
    api.get(`/shows/${id}/seats`, { params: sessionId ? { sessionId } : {} }).then((r) => r.data),
};

export const seatsAPI = {
  hold: (data) => api.post('/seats/hold', data).then((r) => r.data),
  release: (sessionId) => api.post('/seats/release', { sessionId }).then((r) => r.data),
  recommendations: (showId, params = 4) => {
    const query =
      typeof params === 'object'
        ? params
        : { groupSize: params };
    return api.get(`/seats/recommendations/${showId}`, { params: query }).then((r) => r.data);
  },
};

export const syncAPI = {
  status: () => api.get('/sync/status').then((r) => r.data),
  trigger: (mode = 'live_sync') =>
    api.post('/sync/trigger', { mode }, { timeout: 45000 }).then((r) => r.data),
  importCSV: (csv) => api.post('/sync/import-csv', { csv }, { timeout: 30000 }).then((r) => r.data),
  importJSON: (movies) =>
    api.post('/sync/import-json', { movies }, { timeout: 30000 }).then((r) => r.data),
};

export const foodAPI = {
  list: (params) => api.get('/food', { params }).then((r) => r.data),
  categories: () => api.get('/food/categories').then((r) => r.data),
};

export const sessionsAPI = {
  get: (sessionId) => api.get(`/sessions/${sessionId}`).then((r) => r.data),
  updateFood: (sessionId, items) => api.put(`/sessions/${sessionId}/food`, { items }).then((r) => r.data),
  applyCoupon: (sessionId, code) => api.post(`/sessions/${sessionId}/coupon`, { code }).then((r) => r.data),
};

export const paymentsAPI = {
  createOrder: (bookingSessionId) =>
    api.post('/payments/create-order', { bookingSessionId }).then((r) => r.data),
  verify: (payload) => api.post('/payments/verify', payload).then((r) => r.data),
  fail: (payload) => api.post('/payments/fail', payload).then((r) => r.data),
};

export const bookingsAPI = {
  my: () => api.get('/bookings/my').then((r) => r.data),
  get: (id) => api.get(`/bookings/${id}`).then((r) => r.data),
  cancel: (id) => api.post(`/bookings/${id}/cancel`).then((r) => r.data),
};

export const couponsAPI = {
  list: () => api.get('/coupons').then((r) => r.data),
};

export const adminAPI = {
  analytics: () => api.get('/admin/analytics').then((r) => r.data),
  createMovie: (data) => api.post('/movies', data).then((r) => r.data),
  updateMovie: (id, data) => api.put(`/movies/${id}`, data).then((r) => r.data),
  deleteMovie: (id) => api.delete(`/movies/${id}`).then((r) => r.data),
  createCinema: (data) => api.post('/cinemas', data).then((r) => r.data),
  updateCinema: (id, data) => api.put(`/cinemas/${id}`, data).then((r) => r.data),
  deleteCinema: (id) => api.delete(`/cinemas/${id}`).then((r) => r.data),
  listScreens: () => api.get('/admin/screens').then((r) => r.data),
  createScreen: (data) => api.post('/admin/screens', data).then((r) => r.data),
  deleteScreen: (id) => api.delete(`/admin/screens/${id}`).then((r) => r.data),
  createShow: (data) => api.post('/admin/shows', data).then((r) => r.data),
  updateShow: (id, data) => api.put(`/admin/shows/${id}`, data).then((r) => r.data),
  deleteShow: (id) => api.delete(`/admin/shows/${id}`).then((r) => r.data),
  createFood: (data) => api.post('/admin/food', data).then((r) => r.data),
  updateFood: (id, data) => api.put(`/admin/food/${id}`, data).then((r) => r.data),
  deleteFood: (id) => api.delete(`/admin/food/${id}`).then((r) => r.data),
  foodOrders: () => api.get('/admin/food-orders').then((r) => r.data),
  bookings: (search) => api.get('/admin/bookings', { params: { search } }).then((r) => r.data),
  users: () => api.get('/admin/users').then((r) => r.data),
  updateUserRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }).then((r) => r.data),
  verifyMovie: (id, data) => api.put(`/admin/movies/${id}/verify`, data).then((r) => r.data),
  updateScreenConfig: (id, data) => api.put(`/admin/screens/${id}/config`, data).then((r) => r.data),
  audioProfiles: () => api.get('/admin/audio-profiles').then((r) => r.data),
  upsertAudioProfile: (screenId, data) =>
    api.put(`/admin/audio-profiles/${screenId}`, data).then((r) => r.data),
};

export const systemAPI = {
  health: () => api.get('/health').then((r) => r.data),
};

export default api;
