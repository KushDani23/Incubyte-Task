import express, { Express } from 'express';
import cors from 'cors';
import Database from 'better-sqlite3';
import { UserRepository } from './repositories/userRepository';
import { AuthService } from './services/authService';
import { AuthController } from './controllers/authController';
import { createAuthRoutes } from './routes/authRoutes';
import { createAuthMiddleware } from './middleware/authMiddleware';
import { errorHandler } from './middleware/errorHandler';

export function createApp(db: Database.Database): Express {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const userRepo = new UserRepository(db);
  const authService = new AuthService(userRepo);
  const authController = new AuthController(authService);
  const authenticate = createAuthMiddleware(authService);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRoutes(authController));

  // Protected routes placeholder for events until Phase 2
  app.get('/api/events', authenticate, (_req, res) => {
    res.json({ events: [] });
  });

  app.use(errorHandler);
  return app;
}
