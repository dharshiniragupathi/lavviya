import app from './app.js';
import env from './config/env.js';
import {
  connectDatabase,
  disconnectDatabase,
  getLocalDatabasePath,
  isUsingInMemoryDatabase,
} from './config/db.js';
import {
  seedDemoDataIfEmpty,
  seedDevAdminAndOrdersIfEmpty,
} from './services/demoSeedService.js';

let server;

const startServer = async () => {
  try {
    const dbConnection = await connectDatabase();
    if (isUsingInMemoryDatabase()) {
      const localPath = getLocalDatabasePath();
      if (localPath) {
        console.log(
          `[LAAVIYA] MONGODB_URI is not configured; using persistent local MongoDB at ${localPath}`
        );
      } else {
        console.warn(
          '[LAAVIYA] MONGODB_URI is not configured; using in-memory MongoDB for development.'
        );
      }
      const seeded = await seedDemoDataIfEmpty();
      if (seeded) {
        console.log(
          '[LAAVIYA] [DEMO DATA] Seeded initial categories, products, and coupon.'
        );
      }
      const devAdmin = await seedDevAdminAndOrdersIfEmpty();
      if (devAdmin) {
        console.log(
          `[LAAVIYA] [DEV ADMIN] Login ready at /admin/login (${devAdmin.adminEmail})`
        );
      }
    } else {
      console.log(
        `[LAAVIYA] MongoDB connected: ${dbConnection.connection.host}/${dbConnection.connection.name}`
      );
    }
  } catch (error) {
    console.error('[LAAVIYA] MongoDB initial connection failed:', error.message);
    console.warn(
      '[LAAVIYA] Starting Express server in degraded mode until MongoDB is reachable.'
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
      await disconnectDatabase();
      process.exit(0);
    });
  } else {
    await disconnectDatabase();
    process.exit(0);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  console.error('[LAAVIYA] Unhandled promise rejection:', reason);
});
process.on('uncaughtException', (error) => {
  console.error('[LAAVIYA] Uncaught exception:', error);
  shutdown('uncaughtException');
});

startServer();

export default app;
