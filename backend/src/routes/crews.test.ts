import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';

const app = createApp();

describe('GET /api/crews', () => {
  it('returns HTTP 200', async () => {
    const res = await request(app).get('/api/crews');
    expect(res.status).toBe(200);
  });

  it('returns all 4 crews', async () => {
    const res = await request(app).get('/api/crews');
    expect(res.body).toHaveLength(4);
  });

  it('each crew has a UUID id', async () => {
    const res = await request(app).get('/api/crews');
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    for (const crew of res.body) {
      expect(crew.id).toMatch(UUID_RE);
    }
  });

  it('each crew has required fields', async () => {
    const res = await request(app).get('/api/crews');
    for (const crew of res.body) {
      expect(crew).toHaveProperty('id');
      expect(crew).toHaveProperty('slug');
      expect(crew).toHaveProperty('name');
      expect(crew).toHaveProperty('vehicle');
    }
  });

  it('all UUIDs are unique', async () => {
    const res = await request(app).get('/api/crews');
    const ids = res.body.map((c: any) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('vehicle types are Luton van or Cage Van', async () => {
    const res = await request(app).get('/api/crews');
    const validVehicles = new Set(['Luton van', 'Cage Van']);
    for (const crew of res.body) {
      expect(validVehicles.has(crew.vehicle)).toBe(true);
    }
  });

  it('slugs match expected pattern (crew-N)', async () => {
    const res = await request(app).get('/api/crews');
    for (const crew of res.body) {
      expect(crew.slug).toMatch(/^crew-\d+$/);
    }
  });
});
