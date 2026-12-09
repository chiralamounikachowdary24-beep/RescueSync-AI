import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import authRoutes from './routes/authRoutes';
import emergencyRoutes from './routes/emergencyRoutes';
import supplierRoutes from './routes/supplierRoutes';
import fleetRoutes from './routes/fleetRoutes';
import orderRoutes from './routes/orderRoutes';
import operationsRoutes from './routes/operationsRoutes';
import aiRoutes from './routes/aiRoutes';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(morgan('dev'));

  const limiter = rateLimit({
    windowMs: env.rateLimitWindowMs,
    max: env.rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api/', limiter);

  app.get('/health', (_req, res) => {
    res.json({
      status: 'healthy',
      service: 'rescuesync-backend',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/emergencies', emergencyRoutes);
  app.use('/api/v1/suppliers', supplierRoutes);
  app.use('/api/v1/fleet', fleetRoutes);
  app.use('/api/v1/orders', orderRoutes);
  app.use('/api/v1/operations', operationsRoutes);
  app.use('/api/v1/ai', aiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
