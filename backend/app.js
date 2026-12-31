import compression from 'compression';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import env, { validateEnv } from './config/env.js';
import { configureCloudinary } from './config/cloudinary.js';
import apiRoutes from './routes/index.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import {
  globalApiLimiter,
  sanitizeMongoInput,
} from './middleware/securityMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

validateEnv();
configureCloudinary();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(compression({ threshold: 1024 }));

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
const isOriginAllowed = (origin) => {
  if (!origin || env.clientOrigins.includes(origin)) {
    return true;
  }

  if (env.nodeEnv !== 'production') {
    const normalized = origin.replace('://127.0.0.1', '://localhost');
    if (env.clientOrigins.includes(normalized)) {
      return true;
    }
  }

  return false;
};

app.use(
  cors({
    origin: (origin, callback) => {
      if (isOriginAllowed(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(
  express.json({
    limit: '2mb',
    verify: (req, _res, buf) => {
      if (
        req.originalUrl &&
        req.originalUrl.includes('/payments/razorpay/webhook')
      ) {
        req.rawBody = Buffer.from(buf);
      }
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(sanitizeMongoInput);
app.use('/uploads', express.static(path.resolve(__dirname, 'uploads')));

app.get('/', (_req, res) => {
  res.json({
    success: true,
    brand: 'LAAVIYA',
    message: 'LAAVIYA API is running',
    healthEndpoint: '/api/v1/health',
  });
});

app.use('/api/v1', globalApiLimiter, apiRoutes);
app.use('/api', globalApiLimiter, apiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
