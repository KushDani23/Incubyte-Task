import request from 'supertest';
import { createApp } from '../src/app';
import { UserRepository } from '../src/repositories/userRepository';
import { AuthService } from '../src/services/authService';
import { createTestDb, TestDbContext } from './helpers/testDb';

describe('Events API (/api/events)', () => {
  let ctx: TestDbContext;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;

  const futureDate = (daysFromNow: number) =>
    new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();

  const pastDate = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    ctx = createTestDb();
    app = createApp(ctx.db);

    const userRepo = new UserRepository(ctx.db);
    const authService = new AuthService(userRepo);

    const admin = await authService.register({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'password123',
      role: 'admin',
    });
    adminToken = admin.token;

    const regular = await authService.register({
      name: 'Regular User',
      email: 'user@example.com',
      password: 'password123',
      role: 'user',
    });
    userToken = regular.token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/events', () => {
    it('allows admin to create an event and returns 201', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONC-2026',
          name: 'Summer Rock Fest',
          venue: 'Madison Square Garden',
          category: 'concert',
          dateTime: futureDate(10),
          ticketPrice: 99.5,
          seatsAvailable: 200,
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        id: expect.any(Number),
        eventCode: 'CONC-2026',
        name: 'Summer Rock Fest',
        venue: 'Madison Square Garden',
        category: 'concert',
        ticketPrice: 99.5,
        seatsAvailable: 200,
      });
    });

    it('rejects non-admin users with 403', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'CONC-2026',
          name: 'Summer Rock Fest',
          venue: 'MSG',
          category: 'concert',
          dateTime: futureDate(10),
          ticketPrice: 50,
          seatsAvailable: 100,
        });

      expect(res.status).toBe(403);
    });

    it('rejects duplicate eventCode with 409', async () => {
      const payload = {
        eventCode: 'UNIQ-001',
        name: 'Event One',
        venue: 'Hall A',
        category: 'conference',
        dateTime: futureDate(5),
        ticketPrice: 40,
        seatsAvailable: 50,
      };

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      const dupRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, name: 'Event Two' });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toMatch(/event code/i);
    });

    it('rejects invalid fields (negative price or seats) with 400', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-001',
          name: 'Bad Event',
          venue: 'Hall',
          category: 'sports',
          dateTime: futureDate(5),
          ticketPrice: -10,
          seatsAvailable: 50,
        });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events for authenticated users', async () => {
      // Insert one upcoming and one past event directly or via API
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UP-01',
          name: 'Upcoming Concert',
          venue: 'Arena',
          category: 'concert',
          dateTime: futureDate(7),
          ticketPrice: 75,
          seatsAvailable: 100,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-01',
          name: 'Past Concert',
          venue: 'Arena',
          category: 'concert',
          dateTime: pastDate(2),
          ticketPrice: 75,
          seatsAvailable: 100,
        });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('UP-01');
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      const events = [
        {
          eventCode: 'S-1',
          name: 'Jazz Night',
          venue: 'Blue Note',
          category: 'concert',
          dateTime: futureDate(3),
          ticketPrice: 30,
          seatsAvailable: 40,
        },
        {
          eventCode: 'S-2',
          name: 'TypeScript Conf',
          venue: 'Tech Hub',
          category: 'conference',
          dateTime: futureDate(15),
          ticketPrice: 150,
          seatsAvailable: 300,
        },
        {
          eventCode: 'S-3',
          name: 'Championship Finals',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: futureDate(25),
          ticketPrice: 80,
          seatsAvailable: 500,
        },
      ];

      for (const ev of events) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(ev);
      }
    });

    it('filters by name, venue, category, date range, and price range', async () => {
      const byCategory = await request(app)
        .get('/api/events/search?category=conference')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.events).toHaveLength(1);
      expect(byCategory.body.events[0].eventCode).toBe('S-2');

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=50&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.events).toHaveLength(1);
      expect(byPrice.body.events[0].eventCode).toBe('S-3');

      const byName = await request(app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].eventCode).toBe('S-1');

      const byVenue = await request(app)
        .get('/api/events/search?venue=stadium')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.events).toHaveLength(1);
      expect(byVenue.body.events[0].eventCode).toBe('S-3');

      const byDateRange = await request(app)
        .get(`/api/events/search?startDate=${futureDate(10)}&endDate=${futureDate(20)}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body.events).toHaveLength(1);
      expect(byDateRange.body.events[0].eventCode).toBe('S-2');
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id & POST /api/events/:id/add-seats', () => {
    let eventId: number;

    beforeEach(async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-1',
          name: 'Original Show',
          venue: 'Grand Theatre',
          category: 'theatre',
          dateTime: futureDate(12),
          ticketPrice: 60,
          seatsAvailable: 100,
        });
      eventId = created.body.event.id;
    });

    it('updates an event as admin and rejects duplicate eventCode', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'OTHER-1',
          name: 'Other Show',
          venue: 'Small Hall',
          category: 'theatre',
          dateTime: futureDate(14),
          ticketPrice: 40,
          seatsAvailable: 50,
        });

      const dupRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'OTHER-1' });
      expect(dupRes.status).toBe(409);

      const okRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Show', ticketPrice: 75 });
      expect(okRes.status).toBe(200);
      expect(okRes.body.event.name).toBe('Updated Show');
      expect(okRes.body.event.ticketPrice).toBe(75);
    });

    it('adds seats as admin and rejects invalid seat counts or non-admin', async () => {
      const forbidden = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 20 });
      expect(forbidden.status).toBe(403);

      const badSeats = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(badSeats.status).toBe(400);

      const okRes = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(okRes.status).toBe(200);
      expect(okRes.body.event.seatsAvailable).toBe(150);
    });

    it('deletes an event as admin and returns 404 for missing event', async () => {
      const delRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);

      const notFound = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(notFound.status).toBe(404);
    });
  });
});
