import { NextFunction, Request, Response } from 'express';
import { EventService } from '../services/eventService';
import { parsePositiveInt } from '../utils/parseId';

export class EventController {
  constructor(private readonly eventService: EventService) {}

  getUpcoming = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      const events = this.eventService.getUpcomingEvents();
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  search = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const { name, venue, category, startDate, endDate, minPrice, maxPrice } = req.query;
      const events = this.eventService.searchEvents({
        name: typeof name === 'string' ? name : undefined,
        venue: typeof venue === 'string' ? venue : undefined,
        category: typeof category === 'string' ? category : undefined,
        startDate: typeof startDate === 'string' ? startDate : undefined,
        endDate: typeof endDate === 'string' ? endDate : undefined,
        minPrice: minPrice !== undefined && minPrice !== '' ? Number(minPrice) : undefined,
        maxPrice: maxPrice !== undefined && maxPrice !== '' ? Number(maxPrice) : undefined,
      });
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  create = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const event = this.eventService.createEvent(req.body ?? {});
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  };

  update = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const id = parsePositiveInt(req.params.id, 'event ID');
      const event = this.eventService.updateEvent(id, req.body ?? {});
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  addSeats = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const id = parsePositiveInt(req.params.id, 'event ID');
      const { seats } = req.body ?? {};
      const event = this.eventService.addSeats(id, seats);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  delete = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const id = parsePositiveInt(req.params.id, 'event ID');
      this.eventService.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (err) {
      next(err);
    }
  };
}
