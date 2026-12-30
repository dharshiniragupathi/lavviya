const PIXEL_ID = import.meta.env.VITE_META_PIXEL_ID?.trim() || '';
const CONSENT_STORAGE_KEY = 'laaviya_cookie_consent';
const PURCHASE_TRACKED_PREFIX = 'laaviya_pixel_purchased_';

let isInitialized = false;
let lastTrackedPath = null;

/**
 * Checks whether analytics/marketing cookies are permitted.
 * Allows tracking unless the user has explicitly denied consent.
 */
export const hasAnalyticsConsent = () => {
  try {
    const consent = localStorage.getItem(CONSENT_STORAGE_KEY);
    return consent !== 'denied' && consent !== 'rejected';
  } catch {
    return true;
  }
};

export const setCookieConsent = (granted) => {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, granted ? 'granted' : 'denied');
  } catch {
    // Ignore storage errors in restricted environments
  }
};

const canTrack = () => Boolean(PIXEL_ID) && hasAnalyticsConsent();

/**
 * Initializes the official Meta Pixel base script once.
 * PageView is intentionally triggered by the React Router listener to avoid duplicates.
 */
export const initMetaPixel = () => {
  if (typeof window === 'undefined' || isInitialized || !canTrack()) {
    return false;
  }

  if (!window.fbq) {
    /* eslint-disable */
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod
          ? n.callMethod.apply(n, arguments)
          : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = !0;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e);
      t.async = !0;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(
      window,
      document,
      'script',
      'https://connect.facebook.net/en_US/fbevents.js'
    );
    /* eslint-enable */
  }

  window.fbq('init', PIXEL_ID);
  isInitialized = true;
  return true;
};

const trackEvent = (eventName, params = {}, eventId) => {
  if (!canTrack()) return;
  if (!isInitialized) initMetaPixel();
  if (!window.fbq) return;

  if (eventId) {
    window.fbq('track', eventName, params, { eventID: eventId });
  } else {
    window.fbq('track', eventName, params);
  }
};

/**
 * Tracks a PageView once per unique route path (prevents React StrictMode duplicates).
 */
export const trackPageView = (path) => {
  if (!canTrack() || !path || lastTrackedPath === path) return;
  if (!isInitialized) initMetaPixel();
  if (!window.fbq) return;

  lastTrackedPath = path;
  window.fbq('track', 'PageView');
};

export const trackViewContent = (product) => {
  if (!product?._id) return;
  trackEvent('ViewContent', {
    content_ids: [product.sku || product._id],
    content_name: product.name,
    content_type: 'product',
    value: Number(product.sellingPrice || 0),
    currency: 'INR',
  });
};

export const trackAddToCart = (product, variant, quantity = 1) => {
  if (!product?._id) return;
  const unitPrice = Number(variant?.priceOverride ?? product.sellingPrice ?? 0);
  trackEvent('AddToCart', {
    content_ids: [variant?.sku || product.sku || product._id],
    content_name: product.name,
    content_type: 'product',
    value: unitPrice * Number(quantity || 1),
    currency: 'INR',
    num_items: Number(quantity || 1),
  });
};

export const trackInitiateCheckout = (items = [], totalAmount = 0) => {
  if (!Array.isArray(items) || items.length === 0) return;
  const contentIds = items.map((i) => i.variantSku || i.productId).filter(Boolean);
  const numItems = items.reduce((sum, i) => sum + Number(i.quantity || 1), 0);

  trackEvent('InitiateCheckout', {
    content_ids: contentIds,
    content_type: 'product',
    num_items: numItems,
    value: Number(totalAmount || 0),
    currency: 'INR',
  });
};

/**
 * Tracks Purchase only after verified backend payment confirmation.
 * Deduplicates across page refreshes using sessionStorage.
 */
export const trackPurchase = (order) => {
  const orderId = order?._id || order?.orderNumber;
  if (!orderId || !canTrack()) return;

  const storageKey = `${PURCHASE_TRACKED_PREFIX}${orderId}`;
  try {
    if (sessionStorage.getItem(storageKey)) {
      return;
    }
    sessionStorage.setItem(storageKey, '1');
  } catch {
    // Continue if sessionStorage is unavailable
  }

  const items = order.items || [];
  const contentIds = items.map((i) => i.variantSku || i.product).filter(Boolean);
  const numItems = items.reduce((sum, i) => sum + Number(i.quantity || 1), 0);

  trackEvent(
    'Purchase',
    {
      content_ids: contentIds,
      content_type: 'product',
      num_items: numItems,
      value: Number(order.totalAmount || 0),
      currency: 'INR',
      order_id: order.orderNumber || String(orderId),
    },
    `purchase_${orderId}`
  );
};
