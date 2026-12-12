import { Router } from 'express';
import { BookingController } from '../controllers/bookingController';
import { EventController } from '../controllers/eventController';
import { requireAdmin } from '../middleware/authMiddleware';

export function createEventRoutes(
  eventController: EventController,
  bookingController: BookingController
): Router {
  const router = Router();

  router.get('/', eventController.getUpcoming);
  router.get('/search', eventController.search);
  router.post('/', requireAdmin, eventController.create);
  router.put('/:id', requireAdmin, eventController.update);
  router.delete('/:id', requireAdmin, eventController.delete);
  router.post('/:id/add-seats', requireAdmin, eventController.addSeats);
  router.post('/:id/book', bookingController.book);

  return router;
}
