import Database from 'better-sqlite3';
import { Event } from '../types';

interface EventRow {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
}

export class EventRepository {
  constructor(private readonly db: Database.Database) {}

  findById(id: number): Event | null {
    const row = this.db
      .prepare('SELECT * FROM events WHERE id = ?')
      .get(id) as EventRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  findByCode(eventCode: string): Event | null {
    const row = this.db
      .prepare('SELECT * FROM events WHERE event_code = ?')
      .get(eventCode.trim()) as EventRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  findUpcoming(nowIso: string): Event[] {
    const rows = this.db
      .prepare('SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC')
      .all(nowIso) as EventRow[];
    return rows.map((r) => this.mapRow(r));
  }

  search(filters: EventSearchFilters): Event[] {
    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (filters.name) {
      conditions.push('LOWER(name) LIKE ?');
      params.push(`%${filters.name.toLowerCase()}%`);
    }
    if (filters.venue) {
      conditions.push('LOWER(venue) LIKE ?');
      params.push(`%${filters.venue.toLowerCase()}%`);
    }
    if (filters.category) {
      conditions.push('LOWER(category) = ?');
      params.push(filters.category.toLowerCase());
    }
    if (filters.startDate) {
      conditions.push('date_time >= ?');
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      conditions.push('date_time <= ?');
      params.push(filters.endDate);
    }
    if (filters.minPrice !== undefined) {
      conditions.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      conditions.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM events ${whereClause} ORDER BY date_time ASC`)
      .all(...params) as EventRow[];

    return rows.map((r) => this.mapRow(r));
  }

  create(input: CreateEventInput): Event {
    const result = this.db
      .prepare(
        `INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.eventCode.trim(),
        input.name.trim(),
        input.venue.trim(),
        input.category.trim().toLowerCase(),
        input.dateTime,
        input.ticketPrice,
        input.seatsAvailable
      );

    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to load created event');
    }
    return created;
  }

  update(id: number, input: UpdateEventInput): Event | null {
    const existing = this.findById(id);
    if (!existing) {
      return null;
    }

    const updated = {
      eventCode: input.eventCode?.trim() ?? existing.eventCode,
      name: input.name?.trim() ?? existing.name,
      venue: input.venue?.trim() ?? existing.venue,
      category: input.category?.trim().toLowerCase() ?? existing.category,
      dateTime: input.dateTime ?? existing.dateTime,
      ticketPrice: input.ticketPrice ?? existing.ticketPrice,
      seatsAvailable: input.seatsAvailable ?? existing.seatsAvailable,
    };

    this.db
      .prepare(
        `UPDATE events
         SET event_code = ?, name = ?, venue = ?, category = ?, date_time = ?, ticket_price = ?, seats_available = ?
         WHERE id = ?`
      )
      .run(
        updated.eventCode,
        updated.name,
        updated.venue,
        updated.category,
        updated.dateTime,
        updated.ticketPrice,
        updated.seatsAvailable,
        id
      );

    return this.findById(id);
  }

  adjustSeats(id: number, delta: number): Event | null {
    this.db
      .prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?')
      .run(delta, id);
    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return result.changes > 0;
  }

  private mapRow(row: EventRow): Event {
    return {
      id: row.id,
      eventCode: row.event_code,
      name: row.name,
      venue: row.venue,
      category: row.category,
      dateTime: row.date_time,
      ticketPrice: row.ticket_price,
      seatsAvailable: row.seats_available,
      createdAt: row.created_at,
    };
  }
}
