import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('marketplace_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isRestricted =
      error.response?.status === 403 &&
      ['ACCOUNT_BLOCKED', 'ACCOUNT_SUSPENDED'].includes(error.response?.data?.code);
    if (error.response?.status === 401 || isRestricted) {
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/register') {
        localStorage.removeItem('marketplace_token');
        localStorage.removeItem('marketplace_user');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
