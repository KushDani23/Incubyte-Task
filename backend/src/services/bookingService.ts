import { BookingRepository } from '../repositories/bookingRepository';
import { EventRepository } from '../repositories/eventRepository';
import { Booking, BookingWithEvent } from '../types';
import { ForbiddenError, NotFoundError, ValidationError } from '../utils/errors';

export class BookingService {
  constructor(
    private readonly bookingRepo: BookingRepository,
    private readonly eventRepo: EventRepository
  ) {}

  bookTickets(userId: number, eventId: number, tickets: number): Booking {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new ValidationError('Ticket count must be a whole number of at least 1');
    }

    const event = this.eventRepo.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    if (new Date(event.dateTime).getTime() <= Date.now()) {
      throw new ValidationError('Cannot book tickets for a past event');
    }

    if (tickets > event.seatsAvailable) {
      throw new ValidationError(`Only ${event.seatsAvailable} seats available`);
    }

    const totalPrice = Number((event.ticketPrice * tickets).toFixed(2));
    const bookedAt = new Date().toISOString();

    try {
      return this.bookingRepo.createBookingTransaction({
        userId,
        eventId,
        tickets,
        totalPrice,
        bookedAt,
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'INSUFFICIENT_SEATS') {
        throw new ValidationError('Insufficient seats available');
      }
      throw err;
    }
  }

  getUserBookings(userId: number): BookingWithEvent[] {
    return this.bookingRepo.findByUserId(userId);
  }

  cancelBooking(userId: number, bookingId: number): Booking {
    const booking = this.bookingRepo.findById(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings');
    }

    if (booking.status === 'cancelled') {
      throw new ValidationError('Booking is already cancelled');
    }

    const event = this.eventRepo.findById(booking.eventId);
    if (!event) {
      throw new NotFoundError('Associated event not found');
    }

    if (new Date(event.dateTime).getTime() <= Date.now()) {
      throw new ValidationError('Cannot cancel a booking after the event has started');
    }

    try {
      return this.bookingRepo.cancelBookingTransaction(booking.id, booking.eventId, booking.tickets);
    } catch (err) {
      if (err instanceof Error && err.message === 'ALREADY_CANCELLED') {
        throw new ValidationError('Booking is already cancelled');
      }
      throw err;
    }
  }
}
