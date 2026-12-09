import http from 'http';
import { createApp } from './app';
import { connectDatabase } from './config/database';
import { env } from './config/env';
import { initSocketServer } from './sockets/socketManager';
import { seedDatabaseIfEmpty } from './utils/seed';
import { logger } from './utils/logger';

async function bootstrap() {
  await connectDatabase();

  // Seed default demo data when using in-memory DB or empty DB
  await seedDatabaseIfEmpty();

  const app = createApp();
  const httpServer = http.createServer(app);
  initSocketServer(httpServer);

  httpServer.listen(env.port, () => {
    logger.info(`RescueSync AI Backend running on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  logger.error('Failed to start backend server', { error: err instanceof Error ? err.message : String(err) });
  process.exit(1);
});
