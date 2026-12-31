import apiClient from './apiClient';

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null)
  );

export const getCategories = (params = {}) =>
  apiClient.get('/categories', { params: cleanParams(params) }).then(r => r.data);

export const getProducts = (params = {}) =>
  apiClient.get('/products', { params: cleanParams(params) }).then(r => r.data);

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

// Customer account APIs
export const updateProfile = (payload) =>
  apiClient.patch('/account/profile', payload).then(r => r.data);

export const addAddress = (payload) =>
  apiClient.post('/account/addresses', payload).then(r => r.data);

export const updateAddress = (addressId, payload) =>
  apiClient.put(`/account/addresses/${addressId}`, payload).then(r => r.data);

export const deleteAddress = (addressId) =>
  apiClient.delete(`/account/addresses/${addressId}`).then(r => r.data);

export const getMyOrders = () =>
  apiClient.get('/account/orders').then(r => r.data);

// Cart & coupon APIs
export const validateCart = (payload) =>
  apiClient.post('/cart/validate', payload).then(r => r.data);

export const getServerCart = () =>
  apiClient.get('/cart').then(r => r.data);

export const addServerCartItem = (payload) =>
  apiClient.post('/cart/items', payload).then(r => r.data);

export const updateServerCartItem = (variantSku, payload) =>
  apiClient.patch(`/cart/items/${encodeURIComponent(variantSku)}`, payload).then(r => r.data);

export const removeServerCartItem = (variantSku) =>
  apiClient.delete(`/cart/items/${encodeURIComponent(variantSku)}`).then(r => r.data);

export const mergeServerCart = (payload) =>
  apiClient.post('/cart/merge', payload).then(r => r.data);

export const applyServerCartCoupon = (code) =>
  apiClient.post('/cart/coupon', { code }).then(r => r.data);

export const removeServerCartCoupon = () =>
  apiClient.delete('/cart/coupon').then(r => r.data);

export const clearServerCart = () =>
  apiClient.delete('/cart').then(r => r.data);

export const validateCoupon = (payload) =>
  apiClient.post('/coupons/validate', payload).then(r => r.data);

// Checkout preparation APIs
export const prepareCheckout = (payload) =>
  apiClient.post('/checkout/prepare', payload).then(r => r.data);

export const getCheckoutSession = (orderId, email = '') =>
  apiClient
    .get(`/checkout/${orderId}`, { params: email ? { email } : {} })
    .then((r) => r.data);

export const abandonCheckout = (orderId, payload = {}) =>
  apiClient.post(`/checkout/${orderId}/abandon`, payload).then(r => r.data);

// Razorpay Payment APIs
export const createRazorpayOrder = (payload) =>
  apiClient.post('/payments/razorpay/order', payload).then(r => r.data);

export const verifyRazorpayPayment = (payload) =>
  apiClient.post('/payments/razorpay/verify', payload).then(r => r.data);

export const reportRazorpayFailure = (payload) =>
  apiClient.post('/payments/razorpay/failure', payload).then(r => r.data);
