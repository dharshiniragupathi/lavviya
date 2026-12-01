import dns from 'node:dns';
import mongoose from 'mongoose';
import env from './env.js';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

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
 * Connects Mongoose to MongoDB Atlas using configured environment variables.
 */
export const connectDatabase = async () => {
  ensureSrvDnsFallback();
  mongoose.set('strictQuery', true);

  const connection = await mongoose.connect(env.mongoUri, {
    dbName: env.mongoDbName,
    serverSelectionTimeoutMS: 10000,
  });

  return connection;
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
  };
};
