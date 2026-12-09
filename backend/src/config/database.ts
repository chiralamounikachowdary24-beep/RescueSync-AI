import mongoose from 'mongoose';
import dns from 'dns';
import { env } from './env';
import { logger } from '../utils/logger';

let memoryServer: { stop: () => Promise<boolean | void>; getUri: () => string } | null = null;
let supportsTransactions = false;

export function isTransactionSupported(): boolean {
  return supportsTransactions;
}

export async function connectDatabase(): Promise<void> {
  let uri = env.mongodbUri;

  if (env.useInMemoryDb || env.nodeEnv === 'test') {
    const { MongoMemoryReplSet } = await import('mongodb-memory-server');
    try {
      const replSet = await MongoMemoryReplSet.create({
        replSet: { count: 1, storageEngine: 'wiredTiger' },
      });
      memoryServer = replSet;
      uri = replSet.getUri();
      supportsTransactions = true;
      logger.info('Started in-memory MongoDB replica set for local/test persistence');
    } catch {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      const standalone = await MongoMemoryServer.create();
      memoryServer = standalone;
      uri = standalone.getUri();
      supportsTransactions = false;
      logger.info('Started standalone in-memory MongoDB');
    }
  } else {
    if (uri.startsWith('mongodb+srv://')) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }
    supportsTransactions = uri.includes('replicaSet=') || uri.startsWith('mongodb+srv://');
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
      logger.info('Connected to configured MongoDB Atlas / external URI');
      return;
    } catch (err) {
      logger.warn('Configured MONGODB_URI unreachable; falling back to in-memory MongoDB replica set', {
        error: err instanceof Error ? err.message : String(err),
      });
      const { MongoMemoryReplSet } = await import('mongodb-memory-server');
      const replSet = await MongoMemoryReplSet.create({
        replSet: { count: 1, storageEngine: 'wiredTiger' },
      });
      memoryServer = replSet;
      uri = replSet.getUri();
      supportsTransactions = true;
    }
  }

  await mongoose.connect(uri);
  logger.info(`Connected to MongoDB (${memoryServer ? 'in-memory fallback' : 'configured URI'})`);
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
