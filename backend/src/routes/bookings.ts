import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { db } from '../db';
import { computeQuote } from '../pricing';
import { HttpError } from '../middleware/errorHandler';

export const bookingsRouter = Router();

const CreateBookingSchema = z.object({
  customerName:  z.string().min(1, 'Name is required'),
  customerEmail: z.string().email('Valid email required'),
  items: z.array(z.object({
    id:  z.string().uuid(),
    qty: z.number().int().min(1),
  })).min(1, 'At least one item required'),
  postcode: z.string().min(1, 'Postcode is required'),
});

const AssignCrewSchema = z.object({
  crewId: z.string().uuid(),
});

const UpdateStatusSchema = z.object({
  status: z.literal('COMPLETED'),
});

const BookingDateQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format')
    .refine((value) => {
      const parsed = new Date(`${value}T00:00:00.000Z`)

      return (
        !Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === value
      )
    }, 'Date must be a real calendar date')
    .optional(),
})

const VALID_TRANSITIONS: Record<string, string[]> = {
  ASSIGNED: ['COMPLETED'],
};

function getBookingMutationResponse(bookingId: string) {
  return db.prepare(`
    SELECT
      id,
      customer_name AS customerName,
      customer_email AS customerEmail,
      postcode,
      total,
      status,
      crew_id AS crewId,
      created_at AS createdAt
    FROM bookings
    WHERE id = ?
  `).get(bookingId);
}

// POST /api/bookings
bookingsRouter.post('/', (req, res, next) => {
  try {
    const { customerName, customerEmail, items, postcode } = CreateBookingSchema.parse(req.body);

    const rows = db
      .prepare('SELECT id, name, base_fee as baseFee FROM catalogue_items')
      .all() as Array<{ id: string; name: string; baseFee: number }>;
    const catalogueMap = new Map(rows.map(r => [r.id, { name: r.name, baseFee: r.baseFee }]));

    let quote;

      try {
        quote = computeQuote(items, catalogueMap, postcode);
      } catch (err) {
        throw new HttpError(
          400,
          err instanceof Error ? err.message : 'Unable to calculate booking quote'
        );
      }

    const bookingId = randomUUID();

    db.exec('BEGIN');
    try {
      db.prepare(
        'INSERT INTO bookings (id, customer_name, customer_email, postcode, total) VALUES (?, ?, ?, ?, ?)'
      ).run(bookingId, customerName, customerEmail, postcode.trim().toUpperCase(), quote.total);

      const insertItem = db.prepare(
        'INSERT INTO booking_items (id, booking_id, item_id, quantity, unit_fee) VALUES (?, ?, ?, ?, ?)'
      );
      for (const item of quote.items) {
        insertItem.run(randomUUID(), bookingId, item.id, item.quantity, item.baseFee);
      }
      db.exec('COMMIT');

      const booking = getBookingMutationResponse(bookingId);
      res.status(201).json(booking);
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  } catch (err) {
    next(err);
  }
});

// GET /api/bookings?date=YYYY-MM-DD
bookingsRouter.get('/', (req, res, next) => {
  try {
    const { date = new Date().toISOString().slice(0, 10) } =
  BookingDateQuerySchema.parse(req.query)

    const bookings = db.prepare(`
      SELECT
        b.id, b.customer_name as customerName, b.customer_email as customerEmail,
        b.postcode, b.total, b.status, b.created_at as createdAt,
        b.crew_id as crewId,
        c.name as crewName, c.vehicle as crewVehicle
      FROM bookings b
      LEFT JOIN crews c ON b.crew_id = c.id
      WHERE date(b.created_at) = ?
      ORDER BY b.created_at DESC
    `).all(date) as Array<Record<string, unknown>>;

    const getItems = db.prepare(`
      SELECT bi.item_id as id, ci.name, bi.quantity, bi.unit_fee as unitFee
      FROM booking_items bi
      JOIN catalogue_items ci ON bi.item_id = ci.id
      WHERE bi.booking_id = ?
    `);

    res.json(bookings.map(b => ({ ...b, items: getItems.all(b.id) })));
  } catch (err) {
    next(err);
  }
});

// PATCH /api/bookings/:id/crew
bookingsRouter.patch('/:id/crew', (req, res, next) => {
  try {
    const bookingId = req.params.id;

    const { crewId } = AssignCrewSchema.parse(req.body);

    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as any;
    if (!booking) { res.status(404).json({ error: 'Booking not found' }); return; }
    if (booking.status === 'COMPLETED') {
      res.status(400).json({ error: 'Cannot assign crew to a completed booking' }); return;
    }

    const crew = db.prepare('SELECT id FROM crews WHERE id = ?').get(crewId);
    if (!crew) { res.status(404).json({ error: 'Crew not found' }); return; }

    db.prepare('UPDATE bookings SET crew_id = ?, status = ? WHERE id = ?')
      .run(crewId, 'ASSIGNED', bookingId);

    res.json(getBookingMutationResponse(bookingId));
  } catch (err) {
    next(err);
  }
});

// PATCH /api/bookings/:id/status
bookingsRouter.patch('/:id/status', (req, res, next) => {
  try {
    const bookingId = req.params.id;
    const { status } = UpdateStatusSchema.parse(req.body);
    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as any;

    if (!booking) { res.status(404).json({ error: 'Booking not found' }); return; }

    const allowed = VALID_TRANSITIONS[booking.status as string] ?? [];
    if (!allowed.includes(status)) {
      res.status(400).json({ error: `Invalid transition: ${booking.status} → ${status}` }); return;
    }

    db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(status, bookingId);
    res.json(getBookingMutationResponse(bookingId));
  } catch (err) {
    next(err);
  }
});
