import { rateLimit } from 'express-rate-limit';

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const stripUnsafeKeys = (value) => {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      stripUnsafeKeys(value[i]);
    }
    return value;
  }

  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      if (UNSAFE_KEYS.has(key) || key.startsWith('$') || key.includes('.')) {
        delete value[key];
      } else {
        stripUnsafeKeys(value[key]);
      }
    }
  }

  return value;
};

/**
 * Strips MongoDB operator keys ($ne, $gt, dotted paths, etc.) from request inputs
 * to prevent NoSQL injection attacks.
 */
export const sanitizeMongoInput = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    stripUnsafeKeys(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    stripUnsafeKeys(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    stripUnsafeKeys(req.params);
  }
  next();
};

const rateLimitHandler = (message) => (_req, res) => {
  res.status(429).json({
    success: false,
    message,
  });
};

export const globalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health' || req.path === '/meta/product-feed.csv',
  handler: rateLimitHandler(
    'Too many requests from this IP. Please slow down and try again shortly.'
  ),
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler(
    'Too many authentication attempts. Please wait 15 minutes and try again.'
  ),
});

export const checkoutLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler(
    'Too many checkout or coupon attempts. Please wait a few minutes and try again.'
  ),
});
