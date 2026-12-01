/**
 * Wraps async Express route handlers to forward rejected promises to errorHandler.
 */
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
