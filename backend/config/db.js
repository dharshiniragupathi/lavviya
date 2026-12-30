import dns from 'node:dns';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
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
let localDbPath = null;
let reconnectPromise = null;

const isSrvDnsError = (error) => {
  const msg = String(error?.message || '');
  return (
    /querySrv|ENOTFOUND|EREFUSED|ESERVFAIL|ETIMEOUT/i.test(msg) ||
    ['ENOTFOUND', 'EREFUSED', 'ESERVFAIL', 'ETIMEOUT'].includes(error?.code)
  );
};

const getLocalDevDbPath = () => {
  if (process.env.LOCAL_MONGODB_PATH) {
    return path.resolve(process.env.LOCAL_MONGODB_PATH);
  }
  const baseDir = process.env.LOCALAPPDATA || path.join(os.homedir(), '.laaviya');
  return path.join(baseDir, 'laaviya', 'mongodb');
};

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

  const forceEphemeral = process.env.USE_IN_MEMORY_DB === 'true';
  const shouldUseLocalDevDb =
    env.nodeEnv !== 'production' &&
    (forceEphemeral || isPlaceholderMongoUri(env.mongoUri));

  if (shouldUseLocalDevDb) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    if (!memoryServer) {
      if (forceEphemeral) {
        localDbPath = null;
        memoryServer = await MongoMemoryServer.create();
      } else {
        localDbPath = getLocalDevDbPath();
        fs.mkdirSync(localDbPath, { recursive: true });
        memoryServer = await MongoMemoryServer.create({
          instance: {
            dbPath: localDbPath,
            storageEngine: 'wiredTiger',
          },
        });
      }
    }
    usingInMemoryDb = true;

    return mongoose.connect(memoryServer.getUri(), {
      dbName: env.mongoDbName,
    });
  }

  usingInMemoryDb = false;
  localDbPath = null;
  ensureSrvDnsFallback();

  try {
    const connection = await mongoose.connect(env.mongoUri, {
      dbName: env.mongoDbName,
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 20,
      minPoolSize: 2,
      socketTimeoutMS: 45000,
    });
    return connection;
  } catch (error) {
    if (!isSrvDnsError(error)) {
      throw error;
    }

    // Retry once with public DNS resolvers when an ISP/router blocks SRV lookups
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    const connection = await mongoose.connect(env.mongoUri, {
      dbName: env.mongoDbName,
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 20,
      minPoolSize: 2,
      socketTimeoutMS: 45000,
    });
    return connection;
  }
};

/**
 * Ensures an active MongoDB connection, attempting a single-flight reconnect if needed.
 */
export const ensureDatabaseConnected = async () => {
  if (mongoose.connection.readyState === 1) {
    return true;
  }

  if (!reconnectPromise) {
    reconnectPromise = connectDatabase()
      .then(() => mongoose.connection.readyState === 1)
      .catch(() => false)
      .finally(() => {
        reconnectPromise = null;
      });
  }

  return reconnectPromise;
};

/**
 * Returns true when the active connection is backed by mongodb-memory-server.
 */
export const isUsingInMemoryDatabase = () => usingInMemoryDb;

/**
 * Returns the persistent local dev MongoDB path, or null when ephemeral/remote.
 */
export const getLocalDatabasePath = () => localDbPath;

/**
 * Closes Mongoose and stops the local MongoDB instance if running (preserving disk data).
 */
export const disconnectDatabase = async () => {
  await mongoose.connection.close().catch(() => null);
  if (memoryServer) {
    await memoryServer.stop({ doCleanup: false }).catch(() => null);
    memoryServer = null;
  }
  usingInMemoryDb = false;
  localDbPath = null;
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
    inMemory: usingInMemoryDb && !localDbPath,
    persistentLocal: Boolean(localDbPath),
  };
};
