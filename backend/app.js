import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import env, { validateEnv } from './config/env.js';
import { configureCloudinary } from './config/cloudinary.js';
import apiRoutes from './routes/index.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

validateEnv();
configureCloudinary();

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.clientOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/', (_req, res) => {
  res.json({
    success: true,
    brand: 'LAAVIYA',
    message: 'LAAVIYA API is running',
    healthEndpoint: '/api/v1/health',
  });
});

app.use('/api/v1', apiRoutes);
app.use('/api', apiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
