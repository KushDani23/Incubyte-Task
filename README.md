# EventHub — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (TDD)** following **SOLID** principles and clean architecture.

## Overview

EventHub enables users to discover upcoming events, search and filter by multiple criteria, book tickets (1–20 per booking via a `−`/`+` stepper) with real-time seat availability, and manage or cancel their bookings. Administrators can create, update, and delete events as well as add additional seats. The UI supports both **Light** and **Dark** themes via a header toggle.

### Tech Stack
- **Backend:** Node.js, TypeScript, Express, SQLite (`better-sqlite3` file-backed database), JWT (`jsonwebtoken`), `bcryptjs`
- **Testing:** Jest, Supertest, ts-jest (isolated file-backed SQLite database per test suite)
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons

---

## Architecture & Business Rules

- **Layered Backend (SOLID):**
  - `src/repositories/` — Data access & atomic SQLite transactions (`UserRepository`, `EventRepository`, `BookingRepository`)
  - `src/services/` — Business rule enforcement (`AuthService`, `EventService`, `BookingService`)
  - `src/controllers/` & `src/routes/` — HTTP request/response handling and JWT/Admin middleware
- **Key Business Rules Enforced:**
  - **Unique Event Code:** Duplicate `eventCode` on create or update is rejected (`409 Conflict`).
  - **Ticket Count Validation:** Must be a whole number `>= 1` and `<= seatsAvailable`; invalid requests do not mutate seat counts.
  - **No Past Events:** Events whose `dateTime` has already passed cannot be booked.
  - **Transactional Booking & Cancellation:** Booking decrements `seatsAvailable` and records `totalPrice = ticketPrice * tickets` atomically; cancellation marks the booking `cancelled` and restores seats atomically.
  - **Cancellation Guards:** Only the booking owner can cancel, only before the event starts, and a booking cannot be cancelled twice.

---

## Local Setup & Running

### Prerequisites
- Node.js v18+ (tested with v24.16.0)
- npm

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env   # optional; defaults to PORT=5000 and ./data/events.db
npm run dev            # starts API on http://localhost:5000 with auto-seeding
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev            # starts Vite SPA on http://localhost:5173 (proxies /api -> localhost:5000)
```

### Demo Credentials (Seeded on First Boot)
| Role  | Email                | Password   |
|-------|----------------------|------------|
| User  | `user@eventhub.com`  | `user123`  |
| Admin | `admin@eventhub.com` | `admin123` |

---

## Screenshots

### 1. Authentication (Sign In / Register & Quick Demo)
![Sign In](docs/screenshots/01-login.png)

### 2. Upcoming Events Dashboard & Ticket Booking
![Upcoming Events Dashboard](docs/screenshots/02-events-dashboard.png)

### 3. My Bookings & Cancellation
![My Bookings](docs/screenshots/03-my-bookings.png)

### 4. Admin Dashboard (Create, Edit, Add Seats, Delete)
![Admin Dashboard](docs/screenshots/04-admin-dashboard.png)

---

## Test Report

Run the backend test suite and coverage report:
```bash
cd backend
npm run test:coverage
```

Latest observed results (`jest --coverage`):
- **Test Suites:** 3 passed, 3 total (`tests/auth.test.ts`, `tests/events.test.ts`, `tests/bookings.test.ts`)
- **Tests:** 24 passed, 24 total
- **Coverage:**
  - Statements: **90.02%**
  - Branches: **75.00%**
  - Functions: **98.64%**
  - Lines: **89.95%**

Frontend production build (`cd frontend && npm run build`):
- TypeScript (`tsc -b`) and Vite bundle succeeded with 0 errors.

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini):** Used throughout all four phases of development—project scaffolding, TDD test authoring, backend repository/service/controller implementation, React + Tailwind UI components, E2E verification, and documentation.

### How I Used AI
- **Planning & Architecture:** Structured the kata into 4 incremental phases and designed a SOLID layered backend (Repositories, Services, Controllers, Routes) with atomic SQLite transactions.
- **Test-Driven Development:** Drafted failing integration tests first (`tests/auth.test.ts`, `tests/events.test.ts`, `tests/bookings.test.ts`) for each Red-Green-Refactor cycle before implementing the corresponding backend modules.
- **Frontend Implementation:** Built the responsive React + Tailwind CSS SPA (`AuthView`, `SearchFilterBar`, `EventCard` with `−`/`+` ticket stepper, `MyBookingsView` with high-contrast ticket/total badges, `AdminEventModal`, and Light/Dark theme support) and API client.
- **Verification:** Diagnosed a `typescript@7` / `ts-jest` compatibility issue (pinned `typescript@^5.8.3` in backend) and a missing `vite-env.d.ts` type reference in the frontend, then verified live E2E flows with headless browser screenshots.

### Reflection on Workflow Impact
Using an AI coding assistant in a disciplined TDD loop accelerated boilerplate and test-case generation while keeping business rules strictly verified by automated tests at every commit. Reviewing generated code against each requirement and running real integration tests against a file-backed SQLite database ensured correctness and maintainability.
