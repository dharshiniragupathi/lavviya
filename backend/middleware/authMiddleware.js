import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const extractBearerToken = (req) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  return header.slice(7).trim() || null;
};

const verifyTokenAndLoadUser = async (token) => {
  const decoded = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  const user = await User.findById(decoded.sub);

  if (!user) {
    throw new ApiError(401, 'Authenticated user account no longer exists');
  }
  if (user.accountStatus !== 'active') {
    throw new ApiError(403, 'User account is not active');
  }
  if (user.tokenVersion !== decoded.tokenVersion) {
    throw new ApiError(401, 'Session has been logged out or invalidated');
  }

  return user;
};

/**
 * Requires a valid JWT bearer token and attaches the active User to req.user.
 */
export const protect = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw new ApiError(401, 'Authentication token is required');
  }

  req.user = await verifyTokenAndLoadUser(token);
  next();
});

/**
 * Attaches req.user when a valid bearer token is provided; ignores missing tokens.
 */
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    next();
    return;
  }

  try {
    req.user = await verifyTokenAndLoadUser(token);
  } catch {
    req.user = null;
  }
  next();
});

/**
 * Restricts route access to users holding one of the specified roles.
 */
export const authorizeRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication is required'));
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new ApiError(403, 'You do not have permission to perform this action')
    );
  }
  return next();
};

export const requireAdmin = authorizeRoles('admin');
