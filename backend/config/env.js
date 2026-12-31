import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const parseOrigins = (value) =>
  (value || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  clientOrigins: parseOrigins(process.env.CLIENT_URL),
  publicSiteUrl: (
    process.env.PUBLIC_SITE_URL ||
    parseOrigins(process.env.CLIENT_URL)[0] ||
    'https://laaviya.com'
  ).replace(/\/+$/, ''),
  mongoUri: process.env.MONGODB_URI || '',
  mongoDbName: process.env.MONGODB_DB_NAME || 'laaviya',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'laaviya',
  },
  adminSeed: {
    name: process.env.ADMIN_NAME || 'LAAVIYA Admin',
    email: process.env.ADMIN_EMAIL || '',
    password: process.env.ADMIN_PASSWORD || '',
    phone: process.env.ADMIN_PHONE || '',
  },
  razorpay: {
    keyId: (process.env.RAZORPAY_KEY_ID || '').trim(),
    keySecret: (process.env.RAZORPAY_KEY_SECRET || '').trim(),
    webhookSecret: (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim(),
  },
};

/**
 * Validates required backend environment variables before server startup.
 */
export const validateEnv = () => {
  const required = [
    ['MONGODB_URI', env.mongoUri],
    ['JWT_SECRET', env.jwtSecret],
    ['CLOUDINARY_CLOUD_NAME', env.cloudinary.cloudName],
    ['CLOUDINARY_API_KEY', env.cloudinary.apiKey],
    ['CLOUDINARY_API_SECRET', env.cloudinary.apiSecret],
  ];

  const missing = required
    .filter(([, value]) => !value)
    .map(([key]) => key);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}`
    );
  }
};

export default env;
