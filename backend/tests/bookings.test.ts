import request from 'supertest';
import { createApp } from '../src/app';
import { UserRepository } from '../src/repositories/userRepository';
import { AuthService } from '../src/services/authService';
import { createTestDb, TestDbContext } from './helpers/testDb';

describe('Bookings API (/api/events/:id/book & /api/bookings)', () => {
  let ctx: TestDbContext;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;
  let otherUserToken: string;
  let upcomingEventId: number;
  let pastEventId: number;

  const futureDate = (daysFromNow: number) =>
    new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();

  const pastDate = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    ctx = createTestDb();
    app = createApp(ctx.db);

    const userRepo = new UserRepository(ctx.db);
    const authService = new AuthService(userRepo);

    adminToken = (
      await authService.register({
        name: 'Admin',
        email: 'admin@example.com',
        password: 'password123',
        role: 'admin',
      })
    ).token;

    userToken = (
      await authService.register({
        name: 'User One',
        email: 'user1@example.com',
        password: 'password123',
      })
    ).token;

    otherUserToken = (
      await authService.register({
        name: 'User Two',
        email: 'user2@example.com',
        password: 'password123',
      })
    ).token;

    const upcomingRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'BOOK-UP',
        name: 'Future Gala',
        venue: 'Grand Hall',
        category: 'concert',
        dateTime: futureDate(5),
        ticketPrice: 50,
        seatsAvailable: 10,
      });
    upcomingEventId = upcomingRes.body.event.id;

    const pastRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'BOOK-PAST',
        name: 'Past Gala',
        venue: 'Old Hall',
        category: 'concert',
        dateTime: pastDate(1),
        ticketPrice: 50,
        seatsAvailable: 10,
      });
    pastEventId = pastRes.body.event.id;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates totalPrice, stores record, and decrements seatsAvailable', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        id: expect.any(Number),
        eventId: upcomingEventId,
        tickets: 3,
        totalPrice: 150,
        status: 'confirmed',
      });
      expect(res.body.booking.bookedAt).toEqual(expect.any(String));

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventsRes.body.events[0].seatsAvailable).toBe(7);
    });

    it('rejects non-whole, zero, or negative ticket counts without changing seats', async () => {
      for (const badTickets of [0, -2, 1.5, 'two']) {
        const res = await request(app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: badTickets });
        expect(res.status).toBe(400);
      }

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventsRes.body.events[0].seatsAvailable).toBe(10);
    });

    it('rejects booking more tickets than seats available without changing seats', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 11 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/seats/i);

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventsRes.body.events[0].seatsAvailable).toBe(10);
    });

    it('rejects booking a past event with 400', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|started/i);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('returns only the logged-in user bookings', async () => {
      await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ tickets: 1 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(1);
      expect(res.body.bookings[0]).toMatchObject({
        tickets: 2,
        totalPrice: 100,
        status: 'confirmed',
        eventName: 'Future Gala',
      });
    });

    it('cancels a booking, returns seats, prevents double-cancel, and blocks other users', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id;

      // Another user cannot cancel
      const otherCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);
      expect(otherCancel.status).toBe(403);

      // Owner cancels
      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');

      // Seats restored to 10
      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(eventsRes.body.events[0].seatsAvailable).toBe(10);

      // Cannot cancel twice
      const doubleCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(doubleCancel.status).toBe(400);
    });

    it('rejects cancelling a booking for an event that has already started', async () => {
      // Book an event, then update its dateTime to the past
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id;

      await request(app)
        .put(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ dateTime: pastDate(1) });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toMatch(/started|past/i);
    });
  });
});
