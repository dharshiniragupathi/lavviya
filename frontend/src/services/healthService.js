import apiClient from './apiClient';

/**
 * Fetches backend, MongoDB Atlas, and Cloudinary readiness status.
 * Accepts 503 so degraded service states still surface structured diagnostics.
 */
export const fetchHealthStatus = async () => {
  const { data } = await apiClient.get('/health', {
    validateStatus: (status) => status === 200 || status === 503,
  });
  return data;
};
