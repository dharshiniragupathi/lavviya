import mongoose from 'mongoose';
import app from './app.js';
import env from './config/env.js';
import { connectDatabase } from './config/db.js';

let server;

const startServer = async () => {
  try {
    const dbConnection = await connectDatabase();
    console.log(
      `[LAAVIYA] MongoDB connected: ${dbConnection.connection.host}/${dbConnection.connection.name}`
    );
  } catch (error) {
    console.error('[LAAVIYA] MongoDB initial connection failed:', error.message);
    console.warn(
      '[LAAVIYA] Starting Express server in degraded mode until MongoDB Atlas is reachable.'
    );
  }

  server = app.listen(env.port, () => {
    console.log(
      `[LAAVIYA] Server running in ${env.nodeEnv} mode on http://localhost:${env.port}`
    );
  });
};

const shutdown = async (signal) => {
  console.log(`[LAAVIYA] ${signal} received. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  } else {
    await mongoose.connection.close();
    process.exit(0);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();

export default app;
