import mongoose from 'mongoose';
import { ensureDatabaseConnected } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Ensures MongoDB is connected (attempting one quick reconnect on transient drops)
 * and fails fast with 503 when unreachable, preventing Mongoose buffering timeouts.
 */
export const requireDatabase = async (_req, _res, next) => {
  if (mongoose.connection.readyState === 1) {
    next();
    return;
  }

  const reconnected = await ensureDatabaseConnected();
  if (reconnected) {
    next();
    return;
  }

  next(
    new ApiError(
      503,
      'Database is not connected. Set a valid MONGODB_URI in backend/.env and ensure MongoDB is reachable.'
    )
  );
};
