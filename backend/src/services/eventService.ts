import {
  CreateEventInput,
  EventRepository,
  EventSearchFilters,
  UpdateEventInput,
} from '../repositories/eventRepository';
import { Event } from '../types';
import { ConflictError, NotFoundError, ValidationError } from '../utils/errors';

export class EventService {
  constructor(private readonly eventRepo: EventRepository) {}

  getUpcomingEvents(): Event[] {
    return this.eventRepo.findUpcoming(new Date().toISOString());
  }

  searchEvents(filters: EventSearchFilters): Event[] {
    return this.eventRepo.search(filters);
  }

  createEvent(input: CreateEventInput): Event {
    const eventCode = input.eventCode?.trim();
    const name = input.name?.trim();
    const venue = input.venue?.trim();
    const category = input.category?.trim();

    if (!eventCode || !name || !venue || !category || !input.dateTime) {
      throw new ValidationError('eventCode, name, venue, category, and dateTime are required');
    }

    const parsedDate = new Date(input.dateTime);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new ValidationError('Invalid dateTime format');
    }

    if (typeof input.ticketPrice !== 'number' || Number.isNaN(input.ticketPrice) || input.ticketPrice < 0) {
      throw new ValidationError('ticketPrice must be a non-negative number');
    }

    if (!Number.isInteger(input.seatsAvailable) || input.seatsAvailable < 0) {
      throw new ValidationError('seatsAvailable must be a non-negative integer');
    }

    const existing = this.eventRepo.findByCode(eventCode);
    if (existing) {
      throw new ConflictError(`Event code "${eventCode}" already exists`);
    }

    return this.eventRepo.create({
      eventCode,
      name,
      venue,
      category,
      dateTime: parsedDate.toISOString(),
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
    });
  }

  updateEvent(id: number, input: UpdateEventInput): Event {
    const existing = this.eventRepo.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (input.eventCode !== undefined) {
      const code = input.eventCode.trim();
      if (!code) {
        throw new ValidationError('eventCode cannot be empty');
      }
      const byCode = this.eventRepo.findByCode(code);
      if (byCode && byCode.id !== id) {
        throw new ConflictError(`Event code "${code}" already exists`);
      }
    }

    let normalizedDate: string | undefined;
    if (input.dateTime !== undefined) {
      const parsed = new Date(input.dateTime);
      if (Number.isNaN(parsed.getTime())) {
        throw new ValidationError('Invalid dateTime format');
      }
      normalizedDate = parsed.toISOString();
    }

    if (input.ticketPrice !== undefined && (typeof input.ticketPrice !== 'number' || input.ticketPrice < 0)) {
      throw new ValidationError('ticketPrice must be a non-negative number');
    }

    if (input.seatsAvailable !== undefined && (!Number.isInteger(input.seatsAvailable) || input.seatsAvailable < 0)) {
      throw new ValidationError('seatsAvailable must be a non-negative integer');
    }

    const updated = this.eventRepo.update(id, {
      ...input,
      dateTime: normalizedDate ?? input.dateTime,
    });
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  addSeats(id: number, seats: number): Event {
    const existing = this.eventRepo.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (!Number.isInteger(seats) || seats < 1) {
      throw new ValidationError('seats must be a whole number of at least 1');
    }

    const updated = this.eventRepo.adjustSeats(id, seats);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  deleteEvent(id: number): void {
    const deleted = this.eventRepo.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }
}
