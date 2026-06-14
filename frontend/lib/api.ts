import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token if present
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('ic_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('ic_token');
      localStorage.removeItem('ic_user');
    }
    return Promise.reject(err);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const authApi = {
  login: (email: string, password: string) =>
    api.post('/api/auth/login', { email, password }),
  register: (data: Record<string, unknown>) =>
    api.post('/api/auth/register', data),
  demoLogin: () => api.post('/api/auth/demo-login'),
  me: () => api.get('/api/auth/me'),
};

// ─── Cart / Intent ────────────────────────────────────────────────────────────

export const cartApi = {
  generateCart: (query: string, clarifications: Array<{ question: string; answer: string }> = []) =>
    api.post('/api/generate-cart', { query, clarifications }),
  refineCart: (cartId: string, feedback: string) =>
    api.post('/api/refine-cart', { cartId, feedback }),
  getCart: (cartId: string) => api.get(`/api/cart/${cartId}`),
};

// ─── Replenishment ────────────────────────────────────────────────────────────

export const replenishmentApi = {
  getPredictions: () => api.get('/api/replenishment'),
  refresh: () => api.post('/api/replenishment/refresh'),
  dismiss: (predictionId: string) =>
    api.post(`/api/replenishment/dismiss/${predictionId}`),
};

// ─── Products ─────────────────────────────────────────────────────────────────

export const productsApi = {
  list: (params?: Record<string, unknown>) => api.get('/api/products', { params }),
  categories: () => api.get('/api/products/categories'),
  getById: (id: string) => api.get(`/api/products/${id}`),
};

// ─── Orders ──────────────────────────────────────────────────────────────────

export const ordersApi = {
  checkout: (cartId: string, deliveryAddress?: Record<string, string>, paymentMethod?: string) =>
    api.post('/api/orders/checkout', { cartId, deliveryAddress, paymentMethod }),
  list: () => api.get('/api/orders'),
  getById: (orderId: string) => api.get(`/api/orders/${orderId}`),
};

// ─── History ─────────────────────────────────────────────────────────────────

export const historyApi = {
  list: (page = 1) => api.get('/api/history', { params: { page } }),
};
