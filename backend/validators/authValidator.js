import { ApiError } from '../utils/ApiError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[0-9\s-]{8,16}$/;

/**
 * Validates customer registration payloads and prevents admin self-registration.
 */
export const validateRegisterInput = (req, _res, next) => {
  const { name, email, password, phone, role } = req.body || {};
  const errors = [];

  if (role && String(role).toLowerCase() !== 'customer') {
    throw new ApiError(
      403,
      'Customers cannot register as administrators'
    );
  }

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    errors.push({ field: 'name', message: 'Name must be at least 2 characters' });
  }

  if (!email || !EMAIL_REGEX.test(String(email).trim())) {
    errors.push({ field: 'email', message: 'Please provide a valid email' });
  }

  if (!password || typeof password !== 'string' || password.length < 8) {
    errors.push({
      field: 'password',
      message: 'Password must be at least 8 characters long',
    });
  }

  if (phone && !PHONE_REGEX.test(String(phone).trim())) {
    errors.push({
      field: 'phone',
      message: 'Please provide a valid phone number',
    });
  }

  if (errors.length > 0) {
    throw new ApiError(400, 'Invalid registration payload', errors);
  }

  req.validatedBody = {
    name: name.trim(),
    email: String(email).trim().toLowerCase(),
    password,
    phone: phone ? String(phone).trim() : undefined,
  };

  next();
};

/**
 * Validates login credentials.
 */
export const validateLoginInput = (req, _res, next) => {
  const { email, password } = req.body || {};
  const errors = [];

  if (!email || !EMAIL_REGEX.test(String(email).trim())) {
    errors.push({ field: 'email', message: 'Please provide a valid email' });
  }

  if (!password || typeof password !== 'string') {
    errors.push({ field: 'password', message: 'Password is required' });
  }

  if (errors.length > 0) {
    throw new ApiError(400, 'Invalid login payload', errors);
  }

  req.validatedBody = {
    email: String(email).trim().toLowerCase(),
    password,
  };

  next();
};
