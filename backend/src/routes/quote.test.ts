import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { db } from '../db';

const app = createApp();

let sofaId: string;
let fridgeId: string;
let binBagId: string;

beforeAll(() => {
  sofaId   = (db.prepare("SELECT id FROM catalogue_items WHERE slug = 'sofa-2-seater'").get() as any).id;
  fridgeId = (db.prepare("SELECT id FROM catalogue_items WHERE slug = 'fridge'").get() as any).id;
  binBagId = (db.prepare("SELECT id FROM catalogue_items WHERE slug = 'bin-bag'").get() as any).id;
});

describe('POST /api/quote', () => {
  // ── Happy path ────────────────────────────────────────────────────
  it('returns 200 with a valid basket and non-London postcode', async () => {
    const res = await request(app)
      .post('/api/quote')
      .send({ items: [{ id: sofaId, qty: 1 }], postcode: 'M1 1AE' });
    expect(res.status).toBe(200);
  });

  it('returns correct itemsTotal, surcharge=0, total for non-London postcode', async () => {
    const res = await request(app)
      .post('/api/quote')
      .send({ items: [{ id: sofaId, qty: 2 }, { id: binBagId, qty: 3 }], postcode: 'M1 1AE' });
    expect(res.body.itemsTotal).toBe(85);   // 35*2 + 5*3
    expect(res.body.surcharge).toBe(0);
    expect(res.body.total).toBe(85);
  });

  it('applies London Inner surcharge of £20 (EC postcode)', async () => {
    const res = await request(app)
      .post('/api/quote')
      .send({ items: [{ id: fridgeId, qty: 1 }], postcode: 'EC1A 1BB' });
    expect(res.body.surcharge).toBe(20);
    expect(res.body.total).toBe(60);   // 40 + 20
  });

  it('applies London Inner surcharge of £20 (WC postcode)', async () => {
    const res = await request(app)
      .post('/api/quote')
      .send({ items: [{ id: fridgeId, qty: 1 }], postcode: 'WC2N 5DU' });
    expect(res.body.surcharge).toBe(20);
  });

  it('applies London Outer surcharge of £10 (SW postcode)', async () => {
    const res = await request(app)
      .post('/api/quote')
      .send({ items: [{ id: fridgeId, qty: 1 }], postcode: 'SW1A 2AA' });
    expect(res.body.surcharge).toBe(10);
    expect(res.body.total).toBe(50);   // 40 + 10
  });

  it('applies London Outer surcharge of £10 (E postcode)', async () => {
    const res = await request(app)
      .post('/api/quote')
      .send({ items: [{ id: fridgeId, qty: 1 }], postcode: 'E1 6RF' });
    expect(res.body.surcharge).toBe(10);
  });

  it('EH (Edinburgh) postcode gets no surcharge despite starting with E', async () => {
    const res = await request(app)
      .post('/api/quote')
      .send({ items: [{ id: fridgeId, qty: 1 }], postcode: 'EH1 1YZ' });
    expect(res.body.surcharge).toBe(0);
    expect(res.body.total).toBe(40);
  });

  it('returns correct per-item line totals', async () => {
    const res = await request(app)
      .post('/api/quote')
      .send({ items: [{ id: sofaId, qty: 3 }], postcode: 'M1 1AE' });
    const item = res.body.items[0];
    expect(item.quantity).toBe(3);
    expect(item.lineTotal).toBe(105);   // 35 * 3
  });

  it('response includes item name in the items array', async () => {
    const res = await request(app)
      .post('/api/quote')
      .send({ items: [{ id: sofaId, qty: 1 }], postcode: 'M1 1AE' });
    expect(res.body.items[0].name).toBe('Sofa (2-seater)');
  });

  it('handles multiple items correctly', async () => {
    const res = await request(app)
      .post('/api/quote')
      .send({
        items: [{ id: sofaId, qty: 1 }, { id: fridgeId, qty: 2 }, { id: binBagId, qty: 5 }],
        postcode: 'M1 1AE',
      });
    expect(res.body.items).toHaveLength(3);
    expect(res.body.itemsTotal).toBe(35 + 80 + 25);   // 140
    expect(res.body.total).toBe(140);
  });

  // ── Validation errors ─────────────────────────────────────────────
  it('returns 400 for empty items array', async () => {
    const res = await request(app)
      .post('/api/quote')
      .send({ items: [], postcode: 'M1 1AE' });
    expect(res.status).toBe(400);
  });

  it('returns 400 when items field is missing', async () => {
    const res = await request(app)
      .post('/api/quote')
      .send({ postcode: 'M1 1AE' });
    expect(res.status).toBe(400);
  });

  it('returns 400 when postcode is missing', async () => {
    const res = await request(app)
      .post('/api/quote')
      .send({ items: [{ id: sofaId, qty: 1 }] });
    expect(res.status).toBe(400);
  });

  it('returns 400 for invalid postcode format', async () => {
    const res = await request(app)
      .post('/api/quote')
      .send({ items: [{ id: sofaId, qty: 1 }], postcode: 'NOT_VALID' });
    expect(res.status).toBe(400);
  });

  it('returns 400 for qty = 0', async () => {
    const res = await request(app)
      .post('/api/quote')
      .send({ items: [{ id: sofaId, qty: 0 }], postcode: 'M1 1AE' });
    expect(res.status).toBe(400);
  });

  it('returns 400 for qty < 0', async () => {
    const res = await request(app)
      .post('/api/quote')
      .send({ items: [{ id: sofaId, qty: -1 }], postcode: 'M1 1AE' });
    expect(res.status).toBe(400);
  });

  it('returns 400 for non-UUID item id', async () => {
    const res = await request(app)
      .post('/api/quote')
      .send({ items: [{ id: 'not-a-uuid', qty: 1 }], postcode: 'M1 1AE' });
    expect(res.status).toBe(400);
  });

  it('returns 400 for unknown item UUID', async () => {
    const res = await request(app)
      .post('/api/quote')
      .send({ items: [{ id: 'ffffffff-ffff-4fff-bfff-ffffffffffff', qty: 1 }], postcode: 'M1 1AE' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/unknown item/i);
  });
});
