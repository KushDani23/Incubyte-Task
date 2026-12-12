import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { BookingService } from '../services/bookingService';
import { UnauthorizedError } from '../utils/errors';
import { parsePositiveInt } from '../utils/parseId';

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const eventId = parsePositiveInt(req.params.id, 'event ID');
      const { tickets } = req.body ?? {};
      const booking = this.bookingService.bookTickets(req.user.userId, eventId, tickets);
      res.status(201).json({ booking });
    } catch (err) {
      next(err);
    }
  };

  getMyBookings = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const bookings = this.bookingService.getUserBookings(req.user.userId);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  };

  cancel = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const bookingId = parsePositiveInt(req.params.id, 'booking ID');
      const booking = this.bookingService.cancelBooking(req.user.userId, bookingId);
      res.status(200).json({ booking });
    } catch (err) {
      next(err);
    }
  };
}
