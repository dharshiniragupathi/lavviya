import apiClient from './apiClient';

export const getCategories = (params = {}) =>
  apiClient.get('/categories', { params }).then(r => r.data);

export const getProducts = (params = {}) =>
  apiClient.get('/products', { params }).then(r => r.data);

export const getProductBySlug = (slug) =>
  apiClient.get(`/products/${slug}`).then(r => r.data);

export const registerUser = (payload) =>
  apiClient.post('/auth/register', payload).then(r => r.data);

export const loginUser = (payload) =>
  apiClient.post('/auth/login', payload).then(r => r.data);

export const logoutUser = () =>
  apiClient.post('/auth/logout').then(r => r.data);

export const getMe = () =>
  apiClient.get('/auth/me').then(r => r.data);
