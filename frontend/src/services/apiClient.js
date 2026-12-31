import axios from 'axios';
import { API_BASE_URL } from '../utils/constants';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT from localStorage automatically and let browser set multipart boundary for FormData
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('laaviya_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData) {
    if (typeof config.headers.delete === 'function') {
      config.headers.delete('Content-Type');
    } else {
      delete config.headers['Content-Type'];
    }
    config.timeout = Math.max(config.timeout || 0, 120000);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthRoute = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthRoute && localStorage.getItem('laaviya_token')) {
      localStorage.removeItem('laaviya_token');
      window.dispatchEvent(new Event('laaviya:auth-expired'));
    }

    const baseMessage =
      error.response?.data?.message ||
      error.message ||
      'Unable to reach the LAAVIYA API';
    const details = error.response?.data?.details;
    const detailText = Array.isArray(details) && details.length > 0
      ? details
          .map((d) => d?.message || (typeof d === 'string' ? d : ''))
          .filter(Boolean)
          .join(' · ')
      : '';
    const message = detailText ? `${baseMessage}: ${detailText}` : baseMessage;
    return Promise.reject(new Error(message));
  }
);

export default apiClient;
