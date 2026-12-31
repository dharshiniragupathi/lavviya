import apiClient from './apiClient';

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== '' && value !== undefined && value !== null
    )
  );

export const getAdminDashboard = (params = {}) =>
  apiClient.get('/admin/dashboard', { params: cleanParams(params) }).then((r) => r.data);

export const getAdminProducts = (params = {}) =>
  apiClient
    .get('/products', {
      params: cleanParams({ includeInactive: 'true', limit: 50, ...params }),
    })
    .then((r) => r.data);

export const getAdminProductById = (id) =>
  apiClient.get(`/admin/products/${id}`).then((r) => r.data);

export const createAdminProduct = (payload) =>
  apiClient.post('/admin/products', payload).then((r) => r.data);

export const updateAdminProduct = (id, payload) =>
  apiClient.put(`/admin/products/${id}`, payload).then((r) => r.data);

export const deleteAdminProduct = (id, { permanent = false } = {}) =>
  apiClient
    .delete(`/admin/products/${id}`, {
      params: permanent ? { permanent: 'true' } : undefined,
    })
    .then((r) => r.data);

export const updateAdminProductStock = (id, { updates, reason }) =>
  apiClient
    .patch(`/admin/products/${id}/stock`, { updates, reason })
    .then((r) => r.data);

export const uploadAdminMedia = (files = [], folder = 'products') => {
  const formData = new FormData();
  formData.append('folder', folder);
  files.forEach((file) => formData.append('images', file));
  return apiClient.post('/admin/media/upload', formData).then((r) => r.data);
};

export const replaceAdminMedia = (oldPublicId, file, folder = 'products') => {
  const formData = new FormData();
  formData.append('oldPublicId', oldPublicId);
  formData.append('folder', folder);
  formData.append('image', file);
  return apiClient.put('/admin/media/replace', formData).then((r) => r.data);
};

export const deleteAdminMedia = (publicId) =>
  apiClient
    .delete('/admin/media', { params: { publicId } })
    .then((r) => r.data);

export const uploadAdminProductImages = (id, files = [], alt = '') => {
  const formData = new FormData();
  if (alt) formData.append('alt', alt);
  files.forEach((file) => formData.append('images', file));
  return apiClient.post(`/admin/products/${id}/images`, formData).then((r) => r.data);
};

export const replaceAdminProductImage = (id, oldPublicId, file) => {
  const formData = new FormData();
  formData.append('oldPublicId', oldPublicId);
  formData.append('image', file);
  return apiClient
    .put(`/admin/products/${id}/images/replace`, formData)
    .then((r) => r.data);
};

export const reorderAdminProductImages = (id, orderedPublicIds, primaryPublicId) =>
  apiClient
    .put(`/admin/products/${id}/images/reorder`, {
      orderedPublicIds,
      primaryPublicId,
    })
    .then((r) => r.data);

export const deleteAdminProductImage = (id, publicId) =>
  apiClient
    .delete(`/admin/products/${id}/images`, { params: { publicId } })
    .then((r) => r.data);

export const getAdminCategories = (params = {}) =>
  apiClient
    .get('/categories', {
      params: cleanParams({ includeInactive: 'true', withCounts: 'true', ...params }),
    })
    .then((r) => r.data);

export const createAdminCategory = (payload) =>
  apiClient.post('/admin/categories', payload).then((r) => r.data);

export const updateAdminCategory = (id, payload) =>
  apiClient.put(`/admin/categories/${id}`, payload).then((r) => r.data);

export const deleteAdminCategory = (id, { permanent = false } = {}) =>
  apiClient
    .delete(`/admin/categories/${id}`, {
      params: permanent ? { permanent: 'true' } : undefined,
    })
    .then((r) => r.data);

export const getAdminInventory = (params = {}) =>
  apiClient
    .get('/admin/inventory', { params: cleanParams(params) })
    .then((r) => r.data);

export const getAdminInventoryHistory = (params = {}) =>
  apiClient
    .get('/admin/inventory/history', { params: cleanParams(params) })
    .then((r) => r.data);

export const getAdminOrders = (params = {}) =>
  apiClient
    .get('/admin/orders', { params: cleanParams(params) })
    .then((r) => r.data);

export const getAdminOrderDetails = (id) =>
  apiClient.get(`/admin/orders/${id}`).then((r) => r.data);

export const updateAdminOrderStatus = (id, payload) =>
  apiClient.patch(`/admin/orders/${id}/status`, payload).then((r) => r.data);

export const updateAdminOrderPacking = (id, payload) =>
  apiClient.patch(`/admin/orders/${id}/packing`, payload).then((r) => r.data);

