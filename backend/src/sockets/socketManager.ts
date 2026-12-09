import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AuthPayload } from '../middleware/auth';
import { logger } from '../utils/logger';

let io: Server | null = null;

export function initSocketServer(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: {
      origin: env.corsOrigin,
      credentials: true,
    },
  });

  io.use((socket: Socket, next) => {
    try {
      const token =
        (socket.handshake.auth?.token as string) ||
        (socket.handshake.headers?.authorization?.replace('Bearer ', '') as string);
      if (!token) {
        return next(new Error('Authentication token required for socket connection'));
      }
      const decoded = jwt.verify(token, env.jwtSecret) as AuthPayload;
      socket.data.user = decoded;
      next();
    } catch {
      next(new Error('Invalid socket authentication token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = socket.data.user as AuthPayload;
    socket.join(`role:${user.role}`);
    socket.join(`user:${user.userId}`);
    logger.info('Socket client connected', { userId: user.userId, role: user.role });

    socket.on('join:emergency', (emergencyId: string) => {
      if (typeof emergencyId === 'string' && emergencyId.length < 64) {
        socket.join(`emergency:${emergencyId}`);
      }
    });

    socket.on('disconnect', () => {
      logger.debug('Socket client disconnected', { userId: user.userId });
    });
  });

  return io;
}

export function emitRealtimeEvent(event: string, payload: unknown, room?: string): void {
  if (!io) return;
  if (room) {
    io.to(room).emit(event, payload);
  } else {
    io.emit(event, payload);
  }
}
