import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';

const app = createApp();

describe('GET /api/catalogue', () => {
  it('returns HTTP 200', async () => {
    const res = await request(app).get('/api/catalogue');
    expect(res.status).toBe(200);
  });

  it('returns all 12 catalogue items', async () => {
    const res = await request(app).get('/api/catalogue');
    expect(res.body).toHaveLength(12);
  });

  it('each item has a UUID id', async () => {
    const res = await request(app).get('/api/catalogue');
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    for (const item of res.body) {
      expect(item.id).toMatch(UUID_RE);
    }
  });

  it('each item has required fields', async () => {
    const res = await request(app).get('/api/catalogue');
    for (const item of res.body) {
      expect(item).toHaveProperty('id');
      expect(item).toHaveProperty('slug');
      expect(item).toHaveProperty('name');
      expect(item).toHaveProperty('category');
      expect(item).toHaveProperty('baseFee');
      expect(item).toHaveProperty('imageUrl');
    }
  });

  it('all items have a non-empty imageUrl', async () => {
    const res = await request(app).get('/api/catalogue');
    for (const item of res.body) {
      expect(item.imageUrl).toBeTruthy();
      expect(typeof item.imageUrl).toBe('string');
    }
  });

  it('items are grouped by category then name (ordered)', async () => {
    const res = await request(app).get('/api/catalogue');
    const items = res.body as Array<{ category: string; name: string }>;
    for (let i = 1; i < items.length; i++) {
      const prev = items[i - 1];
      const curr = items[i];
      const catCmp = prev.category.localeCompare(curr.category);
      if (catCmp === 0) {
        expect(prev.name.localeCompare(curr.name)).toBeLessThanOrEqual(0);
      } else {
        expect(catCmp).toBeLessThanOrEqual(0);
      }
    }
  });

  it('contains expected categories', async () => {
    const res = await request(app).get('/api/catalogue');
    const categories = new Set(res.body.map((i: any) => i.category));
    expect(categories).toContain('furniture');
    expect(categories).toContain('appliances');
    expect(categories).toContain('electronics');
    expect(categories).toContain('general');
    expect(categories).toContain('garden');
  });

  it('baseFee is a positive number for all items', async () => {
    const res = await request(app).get('/api/catalogue');
    for (const item of res.body) {
      expect(typeof item.baseFee).toBe('number');
      expect(item.baseFee).toBeGreaterThan(0);
    }
  });
});
