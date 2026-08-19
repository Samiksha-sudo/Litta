import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../app';
import { db } from '../db';

const app = createApp();

let sofaId: string;
let fridgeId: string;
let crewId: string;
let crewId2: string;

beforeAll(() => {
  sofaId   = (db.prepare("SELECT id FROM catalogue_items WHERE slug = 'sofa-2-seater'").get() as any).id;
  fridgeId = (db.prepare("SELECT id FROM catalogue_items WHERE slug = 'fridge'").get() as any).id;
  const crews = db.prepare('SELECT id FROM crews ORDER BY slug').all() as Array<{ id: string }>;
  crewId  = crews[0].id;
  crewId2 = crews[1].id;
});

beforeEach(() => {
  db.exec('DELETE FROM booking_items');
  db.exec('DELETE FROM bookings');
});

// ── Helpers ──────────────────────────────────────────────────────────
async function createTestBooking(overrides: Record<string, unknown> = {}) {
  return request(app)
    .post('/api/bookings')
    .send({
      customerName: 'Jane Smith',
      customerEmail: 'jane@example.com',
      items: [{ id: sofaId, qty: 1 }],
      postcode: 'M1 1AE',
      ...overrides,
    });
}

// ── POST /api/bookings ────────────────────────────────────────────────
describe('POST /api/bookings', () => {
  it('returns 201 on success', async () => {
    const res = await createTestBooking();
    expect(res.status).toBe(201);
  });

  it('assigns a UUID id to the new booking', async () => {
    const res = await createTestBooking();
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    expect(res.body.id).toMatch(UUID_RE);
  });

  it('new booking has status PENDING', async () => {
    const res = await createTestBooking();
    expect(res.body.status).toBe('PENDING');
  });

  it('new booking has null crew_id', async () => {
    const res = await createTestBooking();
    expect(res.body.crewId).toBeNull();
  });

  it('stores the correct total (no surcharge for M1)', async () => {
    const res = await createTestBooking({ items: [{ id: sofaId, qty: 2 }] });
    expect(res.body.total).toBe(70);   // 35 * 2
  });

  it('adds London Inner surcharge of £20 to the total', async () => {
    const res = await createTestBooking({ postcode: 'EC1A 1BB', items: [{ id: fridgeId, qty: 1 }] });
    expect(res.body.total).toBe(60);   // 40 + 20
  });

  it('adds London Outer surcharge of £10 to the total', async () => {
    const res = await createTestBooking({ postcode: 'SW1A 2AA', items: [{ id: fridgeId, qty: 1 }] });
    expect(res.body.total).toBe(50);   // 40 + 10
  });

  it('upcases the postcode before storing', async () => {
    const res = await createTestBooking({ postcode: 'm1 1ae' });
    expect(res.body.postcode).toBe('M1 1AE');
  });

  it('persists booking to the database', async () => {
    const res = await createTestBooking();
    const row = db.prepare('SELECT id FROM bookings WHERE id = ?').get(res.body.id);
    expect(row).not.toBeNull();
  });

  it('persists booking_items rows', async () => {
    const res = await createTestBooking({ items: [{ id: sofaId, qty: 2 }, { id: fridgeId, qty: 1 }] });
    const items = db.prepare('SELECT * FROM booking_items WHERE booking_id = ?').all(res.body.id);
    expect(items).toHaveLength(2);
  });

  it('each booking_item row has a UUID id', async () => {
    const res = await createTestBooking();
    const items = db.prepare('SELECT id FROM booking_items WHERE booking_id = ?').all(res.body.id) as any[];
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;
    expect(items[0].id).toMatch(UUID_RE);
  });

  // ── Validation errors ──────────────────────────────────────────────
  it('returns 400 when customerName is missing', async () => {
    const res = await createTestBooking({ customerName: '' });
    expect(res.status).toBe(400);
  });

  it('returns 400 when customerEmail is invalid', async () => {
    const res = await createTestBooking({ customerEmail: 'not-an-email' });
    expect(res.status).toBe(400);
  });

  it('returns 400 when items array is empty', async () => {
    const res = await createTestBooking({ items: [] });
    expect(res.status).toBe(400);
  });

  it('returns 400 when postcode is missing', async () => {
    const res = await createTestBooking({ postcode: '' });
    expect(res.status).toBe(400);
  });

  it('returns 400 for invalid postcode format', async () => {
    const res = await createTestBooking({ postcode: 'INVALID' });
    expect(res.status).toBe(400);
  });

  it('returns 400 for unknown item UUID', async () => {
    const res = await createTestBooking({ items: [{ id: 'ffffffff-ffff-4fff-bfff-ffffffffffff', qty: 1 }] });
    expect(res.status).toBe(400);
  });

  it('returns 400 for non-UUID item id', async () => {
    const res = await createTestBooking({ items: [{ id: 'not-a-uuid', qty: 1 }] });
    expect(res.status).toBe(400);
  });

  it('returns 400 for qty = 0', async () => {
    const res = await createTestBooking({ items: [{ id: sofaId, qty: 0 }] });
    expect(res.status).toBe(400);
  });
});

// ── GET /api/bookings ─────────────────────────────────────────────────
describe('GET /api/bookings', () => {
  it('returns 200', async () => {
    const res = await request(app).get('/api/bookings');
    expect(res.status).toBe(200);
  });

  it('returns 400 for an invalid date query', async () => {
  const res = await request(app).get('/api/bookings?date=not-a-date')

  expect(res.status).toBe(400)
  expect(res.body.error).toBe('Validation error')
})

  it('returns empty array when no bookings exist', async () => {
    const res = await request(app).get('/api/bookings');
    expect(res.body).toEqual([]);
  });

  it('returns created bookings for today', async () => {
    await createTestBooking();
    await createTestBooking({ customerName: 'Bob Jones', customerEmail: 'bob@example.com' });
    const res = await request(app).get('/api/bookings');
    expect(res.body).toHaveLength(2);
  });

  it('each booking includes an items array', async () => {
    await createTestBooking({ items: [{ id: sofaId, qty: 1 }, { id: fridgeId, qty: 2 }] });
    const res = await request(app).get('/api/bookings');
    expect(res.body[0].items).toHaveLength(2);
  });

  it('includes customer name and email in each booking', async () => {
    await createTestBooking();
    const res = await request(app).get('/api/bookings');
    expect(res.body[0].customerName).toBe('Jane Smith');
    expect(res.body[0].customerEmail).toBe('jane@example.com');
  });

  it('returns bookings ordered newest first', async () => {
    // Insert 'First' with an explicit timestamp 1 minute in the past to guarantee ordering
    db.prepare(
      `INSERT INTO bookings (id, customer_name, customer_email, postcode, total, created_at)
       VALUES (?, 'First', 'first@test.com', 'M1 1AE', 35, datetime('now', '-1 minute'))`
    ).run(randomUUID());
    await createTestBooking({ customerName: 'Second' });
    const res = await request(app).get('/api/bookings');
    expect(res.body[0].customerName).toBe('Second');
  });

  it('filters to a specific date and returns empty for a past date', async () => {
    await createTestBooking();
    const res = await request(app).get('/api/bookings?date=2000-01-01');
    expect(res.body).toEqual([]);
  });

  it('filters to today when date param matches today', async () => {
    await createTestBooking();
    const today = new Date().toISOString().slice(0, 10);
    const res = await request(app).get(`/api/bookings?date=${today}`);
    expect(res.body).toHaveLength(1);
  });

  it('crewName and crewVehicle are null for PENDING bookings', async () => {
    await createTestBooking();
    const res = await request(app).get('/api/bookings');
    expect(res.body[0].crewName).toBeNull();
    expect(res.body[0].crewVehicle).toBeNull();
  });
});

// ── PATCH /api/bookings/:id/crew ──────────────────────────────────────
describe('PATCH /api/bookings/:id/crew', () => {
  it('assigns a crew and changes status to ASSIGNED', async () => {
    const booking = await createTestBooking();
    const res = await request(app)
      .patch(`/api/bookings/${booking.body.id}/crew`)
      .send({ crewId });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ASSIGNED');
    expect(res.body.crewId).toBe(crewId);
  });

  it('can reassign to a different crew when ASSIGNED', async () => {
    const booking = await createTestBooking();
    await request(app).patch(`/api/bookings/${booking.body.id}/crew`).send({ crewId });
    const res = await request(app)
      .patch(`/api/bookings/${booking.body.id}/crew`)
      .send({ crewId: crewId2 });
    expect(res.status).toBe(200);
    expect(res.body.crewId).toBe(crewId2);
  });

  it('returns 404 for unknown booking id', async () => {
    const res = await request(app)
      .patch('/api/bookings/ffffffff-ffff-4fff-bfff-ffffffffffff/crew')
      .send({ crewId });
    expect(res.status).toBe(404);
  });

  it('returns 404 for unknown crew id', async () => {
    const booking = await createTestBooking();
    const res = await request(app)
      .patch(`/api/bookings/${booking.body.id}/crew`)
      .send({ crewId: 'ffffffff-ffff-4fff-bfff-ffffffffffff' });
    expect(res.status).toBe(404);
  });

  it('returns 400 when crewId is not a UUID', async () => {
    const booking = await createTestBooking();
    const res = await request(app)
      .patch(`/api/bookings/${booking.body.id}/crew`)
      .send({ crewId: 'not-a-uuid' });
    expect(res.status).toBe(400);
  });

  it('returns 400 when assigning crew to a COMPLETED booking', async () => {
    const booking = await createTestBooking();
    const id = booking.body.id;
    await request(app).patch(`/api/bookings/${id}/crew`).send({ crewId });
    await request(app).patch(`/api/bookings/${id}/status`).send({ status: 'COMPLETED' });
    const res = await request(app).patch(`/api/bookings/${id}/crew`).send({ crewId });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/completed/i);
  });

  it('returns 400 when crewId is missing from body', async () => {
    const booking = await createTestBooking();
    const res = await request(app)
      .patch(`/api/bookings/${booking.body.id}/crew`)
      .send({});
    expect(res.status).toBe(400);
  });
});

// ── PATCH /api/bookings/:id/status ────────────────────────────────────
describe('PATCH /api/bookings/:id/status', () => {
  it('transitions ASSIGNED → COMPLETED', async () => {
    const booking = await createTestBooking();
    const id = booking.body.id;
    await request(app).patch(`/api/bookings/${id}/crew`).send({ crewId });
    const res = await request(app)
      .patch(`/api/bookings/${id}/status`)
      .send({ status: 'COMPLETED' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('COMPLETED');
  });

  it('returns 400 for invalid transition PENDING → COMPLETED', async () => {
    const booking = await createTestBooking();
    const res = await request(app)
      .patch(`/api/bookings/${booking.body.id}/status`)
      .send({ status: 'COMPLETED' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/invalid transition/i);
  });

  it('returns 400 for invalid transition ASSIGNED → PENDING', async () => {
    const booking = await createTestBooking();
    const id = booking.body.id;
    await request(app).patch(`/api/bookings/${id}/crew`).send({ crewId });
    const res = await request(app)
      .patch(`/api/bookings/${id}/status`)
      .send({ status: 'PENDING' });
    expect(res.status).toBe(400);
  });

  it('returns 400 for invalid transition COMPLETED → ASSIGNED', async () => {
    const booking = await createTestBooking();
    const id = booking.body.id;
    await request(app).patch(`/api/bookings/${id}/crew`).send({ crewId });
    await request(app).patch(`/api/bookings/${id}/status`).send({ status: 'COMPLETED' });
    const res = await request(app)
      .patch(`/api/bookings/${id}/status`)
      .send({ status: 'ASSIGNED' });
    expect(res.status).toBe(400);
  });

  it('returns 404 for unknown booking id', async () => {
    const res = await request(app)
      .patch('/api/bookings/ffffffff-ffff-4fff-bfff-ffffffffffff/status')
      .send({ status: 'COMPLETED' });
    expect(res.status).toBe(404);
  });

  it('returns 400 for invalid status value', async () => {
    const booking = await createTestBooking();
    const res = await request(app)
      .patch(`/api/bookings/${booking.body.id}/status`)
      .send({ status: 'CANCELLED' });
    expect(res.status).toBe(400);
  });

  it('returns 400 when status field is missing', async () => {
    const booking = await createTestBooking();
    const res = await request(app)
      .patch(`/api/bookings/${booking.body.id}/status`)
      .send({});
    expect(res.status).toBe(400);
  });

  it('transitions PENDING → ASSIGNED via crew assignment endpoint', async () => {
    const booking = await createTestBooking();
    const id = booking.body.id;
    const res = await request(app).patch(`/api/bookings/${id}/crew`).send({ crewId });
    expect(res.body.status).toBe('ASSIGNED');
  });
});

// ── Health check ──────────────────────────────────────────────────────
describe('GET /api/health', () => {
  it('returns { status: ok }', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
