import { Router } from 'express';
import { BookingController } from '../controllers/bookingController';

export function createBookingRoutes(bookingController: BookingController): Router {
  const router = Router();

  router.get('/me', bookingController.getMyBookings);
  router.post('/:id/cancel', bookingController.cancel);

  return router;
}
