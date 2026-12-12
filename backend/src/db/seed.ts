import bcrypt from 'bcryptjs';
import Database from 'better-sqlite3';

/**
 * Seeds default demo accounts and sample events when the database is empty.
 */
export async function seedDatabase(db: Database.Database): Promise<void> {
  const userCount = (db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number }).count;

  if (userCount === 0) {
    const adminHash = await bcrypt.hash('admin123', 10);
    const userHash = await bcrypt.hash('user123', 10);

    db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)').run(
      'EventHub Admin',
      'admin@eventhub.com',
      adminHash,
      'admin'
    );

    db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)').run(
      'Alex Rivera',
      'user@eventhub.com',
      userHash,
      'user'
    );
  }

  const eventCount = (db.prepare('SELECT COUNT(*) AS count FROM events').get() as { count: number }).count;
  if (eventCount === 0) {
    const daysFromNow = (days: number) =>
      new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

    const sampleEvents = [
      {
        eventCode: 'CONC-2026-01',
        name: 'Midnight Symphony & Lights',
        venue: 'Royal Albert Hall, London',
        category: 'concert',
        dateTime: daysFromNow(7),
        ticketPrice: 85,
        seatsAvailable: 120,
      },
      {
        eventCode: 'TECH-2026-02',
        name: 'AI & Distributed Systems Summit',
        venue: 'Moscone Center, San Francisco',
        category: 'conference',
        dateTime: daysFromNow(14),
        ticketPrice: 199,
        seatsAvailable: 250,
      },
      {
        eventCode: 'SPRT-2026-03',
        name: 'Premier Champions Cup Final',
        venue: 'Wembley Stadium, London',
        category: 'sports',
        dateTime: daysFromNow(21),
        ticketPrice: 140,
        seatsAvailable: 45,
      },
      {
        eventCode: 'THTR-2026-04',
        name: 'The Phantom of Starlight',
        venue: 'Broadway Lyric Theatre, NYC',
        category: 'theatre',
        dateTime: daysFromNow(10),
        ticketPrice: 110,
        seatsAvailable: 0,
      },
      {
        eventCode: 'CONC-2026-05',
        name: 'Indie Horizon Acoustic Night',
        venue: 'Red Rocks Amphitheatre, CO',
        category: 'concert',
        dateTime: daysFromNow(30),
        ticketPrice: 65,
        seatsAvailable: 180,
      },
      {
        eventCode: 'CONF-2026-06',
        name: 'Clean Code & TDD Craftsmanship',
        venue: 'Convention Center, Austin',
        category: 'conference',
        dateTime: daysFromNow(18),
        ticketPrice: 125,
        seatsAvailable: 90,
      },
    ];

    const insert = db.prepare(
      `INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );

    for (const ev of sampleEvents) {
      insert.run(
        ev.eventCode,
        ev.name,
        ev.venue,
        ev.category,
        ev.dateTime,
        ev.ticketPrice,
        ev.seatsAvailable
      );
    }
  }
}
