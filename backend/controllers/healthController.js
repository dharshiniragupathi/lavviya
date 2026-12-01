import env from '../config/env.js';
import { getDatabaseStatus } from '../config/db.js';
import { getCloudinaryStatus } from '../config/cloudinary.js';

/**
 * Returns API, MongoDB Atlas, and Cloudinary readiness without exposing secrets.
 */
export const getHealthStatus = (_req, res) => {
  const database = getDatabaseStatus();
  const cloudinary = getCloudinaryStatus();
  const isHealthy = database.readyState === 1 && cloudinary.configured;

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    brand: 'LAAVIYA',
    status: isHealthy ? 'ok' : 'degraded',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    services: {
      database,
      cloudinary,
    },
  });
};
