import dns from 'node:dns';
import mongoose from 'mongoose';
import env from './env.js';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let memoryServer = null;
let usingInMemoryDb = false;

const isPlaceholderMongoUri = (uri = '') =>
  !uri || /<username>|<password>|<cluster-host>|your_/i.test(uri);

const ensureSrvDnsFallback = () => {
  const servers = dns.getServers();
  const onlyLoopback =
    servers.length === 0 ||
    servers.every((server) => server === '127.0.0.1' || server === '::1');

  if (onlyLoopback) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }
};

/**
 * Connects Mongoose to MongoDB Atlas, or to an in-memory MongoDB in development
 * when MONGODB_URI is still an unconfigured placeholder.
 */
export const connectDatabase = async () => {
  mongoose.set('strictQuery', true);
  mongoose.set('bufferCommands', false);

  const shouldUseInMemory =
    env.nodeEnv !== 'production' &&
    (process.env.USE_IN_MEMORY_DB === 'true' || isPlaceholderMongoUri(env.mongoUri));

  if (shouldUseInMemory) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    if (!memoryServer) {
      memoryServer = await MongoMemoryServer.create();
    }
    usingInMemoryDb = true;

    return mongoose.connect(memoryServer.getUri(), {
      dbName: env.mongoDbName,
    });
  }

  usingInMemoryDb = false;
  ensureSrvDnsFallback();

  const connection = await mongoose.connect(env.mongoUri, {
    dbName: env.mongoDbName,
    serverSelectionTimeoutMS: 10000,
  });

  return connection;
};

/**
 * Returns true when the active connection is backed by mongodb-memory-server.
 */
export const isUsingInMemoryDatabase = () => usingInMemoryDb;

/**
 * Closes Mongoose and stops the in-memory MongoDB instance if running.
 */
export const disconnectDatabase = async () => {
  await mongoose.connection.close().catch(() => null);
  if (memoryServer) {
    await memoryServer.stop().catch(() => null);
    memoryServer = null;
  }
  usingInMemoryDb = false;
};

/**
 * Returns a sanitized snapshot of the current MongoDB connection status.
 */
export const getDatabaseStatus = () => {
  const readyState = mongoose.connection.readyState;

  return {
    status: READY_STATE_LABELS[readyState] || 'unknown',
    readyState,
    database: mongoose.connection.name || env.mongoDbName,
    host: mongoose.connection.host || null,
    inMemory: usingInMemoryDb,
  };
};
