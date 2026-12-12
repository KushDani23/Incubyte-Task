import express, { Express } from 'express';
import cors from 'cors';
import Database from 'better-sqlite3';
import { UserRepository } from './repositories/userRepository';
import { EventRepository } from './repositories/eventRepository';
import { BookingRepository } from './repositories/bookingRepository';
import { AuthService } from './services/authService';
import { EventService } from './services/eventService';
import { BookingService } from './services/bookingService';
import { AuthController } from './controllers/authController';
import { EventController } from './controllers/eventController';
import { BookingController } from './controllers/bookingController';
import { createAuthRoutes } from './routes/authRoutes';
import { createEventRoutes } from './routes/eventRoutes';
import { createBookingRoutes } from './routes/bookingRoutes';
import { createAuthMiddleware } from './middleware/authMiddleware';
import { errorHandler } from './middleware/errorHandler';

export function createApp(db: Database.Database): Express {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);
  const bookingRepo = new BookingRepository(db);

  const authService = new AuthService(userRepo);
  const eventService = new EventService(eventRepo);
  const bookingService = new BookingService(bookingRepo, eventRepo);

  const authController = new AuthController(authService);
  const eventController = new EventController(eventService);
  const bookingController = new BookingController(bookingService);

  const authenticate = createAuthMiddleware(authService);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRoutes(authController));
  app.use('/api/events', authenticate, createEventRoutes(eventController, bookingController));
  app.use('/api/bookings', authenticate, createBookingRoutes(bookingController));

  app.use(errorHandler);
  return app;
}
