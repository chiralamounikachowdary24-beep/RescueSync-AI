import type { Request, Response } from 'express';
import { createApp } from '../src/app';
import { connectDatabase } from '../src/config/database';
import { seedDatabaseIfEmpty } from '../src/utils/seed';

const app = createApp();
let initialized = false;

export default async function handler(req: Request, res: Response) {
  if (!initialized) {
    await connectDatabase();
    await seedDatabaseIfEmpty();
    initialized = true;
  }
  return app(req, res);
}
