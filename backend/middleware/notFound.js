import { ApiError } from '../utils/ApiError.js';

/**
 * Handles requests to undefined API routes.
 */
export const notFound = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};
