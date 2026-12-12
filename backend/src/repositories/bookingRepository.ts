import Database from 'better-sqlite3';
import { Booking, BookingStatus, BookingWithEvent } from '../types';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

interface BookingWithEventRow extends BookingRow {
  event_name: string;
  event_code: string;
  venue: string;
  category: string;
  event_date_time: string;
  ticket_price: number;
}

export class BookingRepository {
  constructor(private readonly db: Database.Database) {}

  findById(id: number): Booking | null {
    const row = this.db
      .prepare('SELECT * FROM bookings WHERE id = ?')
      .get(id) as BookingRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  findByUserId(userId: number): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT b.*, e.name AS event_name, e.event_code, e.venue, e.category, e.date_time AS event_date_time, e.ticket_price
         FROM bookings b
         JOIN events e ON b.event_id = e.id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC, b.id DESC`
      )
      .all(userId) as BookingWithEventRow[];

    return rows.map((row) => ({
      ...this.mapRow(row),
      eventName: row.event_name,
      eventCode: row.event_code,
      venue: row.venue,
      category: row.category,
      eventDateTime: row.event_date_time,
      ticketPrice: row.ticket_price,
    }));
  }

  createBookingTransaction(input: {
    userId: number;
    eventId: number;
    tickets: number;
    totalPrice: number;
    bookedAt: string;
  }): Booking {
    const runTx = this.db.transaction(() => {
      const updateResult = this.db
        .prepare(
          'UPDATE events SET seats_available = seats_available - ? WHERE id = ? AND seats_available >= ?'
        )
        .run(input.tickets, input.eventId, input.tickets);

      if (updateResult.changes === 0) {
        throw new Error('INSUFFICIENT_SEATS');
      }

      const insertResult = this.db
        .prepare(
          `INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status)
           VALUES (?, ?, ?, ?, ?, 'confirmed')`
        )
        .run(input.userId, input.eventId, input.tickets, input.totalPrice, input.bookedAt);

      const created = this.findById(Number(insertResult.lastInsertRowid));
      if (!created) {
        throw new Error('Failed to load created booking');
      }
      return created;
    });

    return runTx();
  }

  cancelBookingTransaction(bookingId: number, eventId: number, tickets: number): Booking {
    const runTx = this.db.transaction(() => {
      const updateBooking = this.db
        .prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'confirmed'")
        .run(bookingId);

      if (updateBooking.changes === 0) {
        throw new Error('ALREADY_CANCELLED');
      }

      this.db
        .prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?')
        .run(tickets, eventId);

      const updated = this.findById(bookingId);
      if (!updated) {
        throw new Error('Failed to load cancelled booking');
      }
      return updated;
    });

    return runTx();
  }

  private mapRow(row: BookingRow): Booking {
    return {
      id: row.id,
      userId: row.user_id,
      eventId: row.event_id,
      tickets: row.tickets,
      totalPrice: row.total_price,
      bookedAt: row.booked_at,
      status: row.status,
    };
  }
}
