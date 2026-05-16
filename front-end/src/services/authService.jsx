import api from './api';

export const authService = {
  getCurrentUser: () => api.get('/auth/me'),
  login:          (email, password) => api.post('/auth/login', { email, password }),
  register:       (name, email, password) => api.post('/auth/register', { name, email, password }),
  guestLogin:     () => api.post('/auth/guest'),
  getGoogleAuthUrl: () =>
    `${import.meta.env.VITE_API_URL || 'http://localhost:8080/api'}/oauth2/authorize/google` +
    `?redirect_uri=${window.location.origin}/oauth2/redirect`,
};
