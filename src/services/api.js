import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8090/api',
});

// Intercept requests and inject the JWT Bearer token seamlessly
api.interceptors.request.use(
  async (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
