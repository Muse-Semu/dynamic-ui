import axios from 'axios';
import keycloak from '../keycloak';

const api = axios.create({
  baseURL: 'http://localhost:8090/api',
});

// Intercept requests and inject the Keycloak Bearer token seamlessly
api.interceptors.request.use(
  async (config) => {
    try {
      if (keycloak.authenticated) {
        // Automatically update token if it's about to expire in less than 30 seconds
        await keycloak.updateToken(30);
        config.headers.Authorization = `Bearer ${keycloak.token}`;
      }
    } catch (error) {
      console.error('Failed to refresh token', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
