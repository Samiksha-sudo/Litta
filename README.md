# Litta Take-Home

Booking & dispatch web app built with **TypeScript**, **Express**, **React**, **SQLite**, and **Docker**.

---

## How to run

**Requirements:** Docker + Docker Compose

```bash
git clone https://github.com/Samiksha-sudo/Litta.git
cd Litta
docker compose up --build
```

- **Customer booking flow** → http://localhost:3000
- **Dispatch view** → http://localhost:3000/dispatch
- **API** → http://localhost:3001

The first build takes ~2 minutes (the `better-sqlite3` native bindings compile inside the container). Subsequent starts are fast.

### Running locally without Docker

**Requirements:** Node.js 20+, npm

```bash
# Terminal 1 — backend
cd backend
npm install
npm run dev         # starts on http://localhost:3001

# Terminal 2 — frontend
cd frontend
npm install
npm run dev         # starts on http://localhost:3000 (proxies /api to :3001)
```

### Running tests

```bash
cd backend
npm test
```

---

## Stack

| Layer | Choice | Why |
|---|---|---|
| Runtime | Node.js 20 | Comfortable with it; brief allows any JS runtime |
| Backend framework | Express | Minimal, well-understood, no magic |
| Validation | Zod | Typed schemas, great error messages |
| Database | SQLite (better-sqlite3) | No extra Docker service; WAL mode; file-based volume survives restarts |
| Frontend | React + Vite | Fast DX, no config overhead |
| Styling | Tailwind CSS | Brief mentions it; lets me move fast |
| Testing | Vitest + Supertest | Native TS, fast, no Babel config |
| Containerisation | Docker Compose | Required by brief |

---

## What I didn't finish / notes

The required end-to-end booking and dispatch flows are implemented. I intentionally left collection date/time selection, email confirmation, and authentication out of scope; these are the highest-value next steps for a real release.

- **Date timezone edge case**: `datetime('now')` in SQLite stores UTC. A booking made between midnight and 1am UK time (BST = UTC+1) will appear under the previous UTC date in the dispatch view. Fix at production scale: store as `TIMESTAMPTZ` in Postgres (or ISO 8601 with offset) and convert in the query.
- **Accessibility polish**: quantity controls use native buttons and work with Enter and Space. With more time, I would add more descriptive `aria-label`s and focus management for the confirmation modal.
- **Money as REAL**: fees are stored as SQLite `REAL` (IEEE 754 float). For the values in this catalogue (£5–£50) floating-point arithmetic is accurate, but at production scale I'd switch to `INTEGER` pence to guarantee exact sums.
- **N+1 on dispatch items**: booking items are fetched in a separate query per booking row. Fine at this volume; a single `JOIN` with `json_group_array` would be the fix at scale.
- **Confirmation page not bookmarkable**: `/confirmation` reads from React Router `location.state`; a page refresh redirects to `/`. Fix: load booking from the API by ID in the URL.

---

## Product judgement

### What I'd build next (with 2 more days), and why

**1. Collection date/time slot selection with crew availability.** Right now the customer books with no scheduled time — ops has to contact them separately. Adding a date picker showing available slots is the highest-value next step. Availability would factor in:
- **Holidays & sick leave** — crew members marked as unavailable are automatically excluded from the slot picker; sick leave can be flagged by ops and the system removes them from dispatch assignment immediately.
- **Postcode proximity** — crews are matched to jobs in their nearest areas, so the dispatch view only surfaces relevant crews for a given postcode rather than the full list. This reduces mis-assignment and travel time.

**2. Email confirmation on booking.** Customers currently get a booking reference and nothing else. A confirmation email (even plain text via Resend/Postmark) dramatically reduces "did it work?" support volume. Simple to wire once the booking record exists.

**What I'd push back on:** Real-time updates via WebSockets before the basic date/notification flow is sorted. The dispatch view already auto-refreshes every 10 seconds which is fine for a small ops team. WebSockets add infrastructure complexity for minimal gain at this stage.

### One trade-off I made and how I'd revisit it at scale

**SQLite over Postgres.** SQLite requires no additional Docker service, has a zero-config file-based volume, and WAL mode handles light concurrent reads cleanly. At 100 bookings/day it's the right call — simpler is better.

At 10,000/day, concurrent writes during peak hours would start queuing, and you'd want read replicas for the dispatch view. I'd switch to Postgres:

```yaml
services:
  db:
    image: postgres:16-alpine
    volumes:
      - pg-data:/var/lib/postgresql/data
    environment:
      POSTGRES_DB: litta
      POSTGRES_PASSWORD: changeme
```

The schema translates almost directly (TEXT UUIDs, REAL fees both work in Postgres). The main work is replacing `better-sqlite3` with `node-postgres`, adding a connection pool, and updating the date filter query (Postgres has proper timezone support).

---

## Assumptions

- Postcode surcharge zones are hardcoded — no external lookup. Rules: Inner London (EC, WC) = £20, Outer London (E, N, NW, SE, SW, W, BR, CR, DA, EN, HA, IG, KT, RM, SM, TW, UB, WD) = £10, everywhere else = £0.
- `unit_fee` in `booking_items` snapshots the `base_fee` at the time of booking so catalogue price changes don't retroactively affect existing bookings.
- No auth on the dispatch view — the brief explicitly excludes it.
- The `POST /api/quote` endpoint is stateless (no DB write) and is used only for the live preview in the customer flow.
- Crew reassignment is permitted when a booking is already ASSIGNED (in case of a scheduling mistake); only COMPLETED bookings are fully locked.
- The brief says "booking for today" — I interpret this as the ops team running the dispatch view for the current calendar day.

---

## AI assistance

I used Claude Code (claude.ai/code) for speed. I reviewed and understood every line — the architecture decisions, trade-offs, and test coverage are my own.
