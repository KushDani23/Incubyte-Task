import path from 'path';
import dotenv from 'dotenv';
import { initDatabase } from './db/database';
import { seedDatabase } from './db/seed';
import { createApp } from './app';

dotenv.config();

const PORT = Number(process.env.PORT) || 5000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'events.db');

async function start(): Promise<void> {
  const db = initDatabase(DB_PATH);
  await seedDatabase(db);

  const app = createApp(db);
  app.listen(PORT, () => {
    console.log(`Event Ticket Booking API running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
