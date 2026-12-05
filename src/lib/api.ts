import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to add JWT token if exists
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor to handle expired sessions
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // A 401 from /login is a wrong password, not an expired session.
    if (error.response?.status === 401 && error.config?.url !== '/login') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      alert('Tu sesión ha expirado. Por favor, inicia sesión de nuevo.');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
