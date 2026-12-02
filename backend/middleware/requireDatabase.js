import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

/**
 * Fails fast with 503 when MongoDB is not connected, preventing Mongoose buffering timeouts.
 */
export const requireDatabase = (_req, _res, next) => {
  if (mongoose.connection.readyState !== 1) {
    next(
      new ApiError(
        503,
        'Database is not connected. Set a valid MONGODB_URI in backend/.env and ensure MongoDB is reachable.'
      )
    );
    return;
  }

  next();
};

