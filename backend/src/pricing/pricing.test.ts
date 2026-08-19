import { describe, it, expect } from 'vitest';
import { postcodeSurcharge, computeQuote } from './index';

const ID_SOFA  = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
const ID_FRIDGE = 'b2c3d4e5-f6a7-8901-bcde-f12345678901';
const ID_BAG   = 'c3d4e5f6-a7b8-9012-cdef-123456789012';

const mockCatalogue = new Map([
  [ID_SOFA,   { name: 'Sofa (2-seater)', baseFee: 35 }],
  [ID_FRIDGE, { name: 'Fridge',          baseFee: 40 }],
  [ID_BAG,    { name: 'Bin bag',         baseFee: 5  }],
]);

describe('postcodeSurcharge', () => {
  it('returns 20 for London Inner EC postcode', () => {
    expect(postcodeSurcharge('EC1A 1BB')).toBe(20);
  });
  it('returns 20 for London Inner WC postcode', () => {
    expect(postcodeSurcharge('WC2N 5DU')).toBe(20);
  });
  it('returns 10 for London Outer SW postcode', () => {
    expect(postcodeSurcharge('SW1A 2AA')).toBe(10);
  });
  it('returns 10 for London Outer E postcode', () => {
    expect(postcodeSurcharge('E1 6RF')).toBe(10);
  });
  it('returns 0 for Manchester postcode', () => {
    expect(postcodeSurcharge('M1 1AE')).toBe(0);
  });
  it('returns 0 for Edinburgh postcode (EH ≠ E)', () => {
    expect(postcodeSurcharge('EH1 1YZ')).toBe(0);
  });
  it('throws for invalid postcode format', () => {
    expect(() => postcodeSurcharge('NOT_VALID')).toThrow('Invalid UK postcode');
  });
});

describe('computeQuote', () => {
  it('computes items total with zero surcharge', () => {
    const result = computeQuote(
      [{ id: ID_SOFA, qty: 2 }, { id: ID_BAG, qty: 3 }],
      mockCatalogue,
      'M1 1AE'
    );
    expect(result.itemsTotal).toBe(85);  // 35*2 + 5*3
    expect(result.surcharge).toBe(0);
    expect(result.total).toBe(85);
  });

  it('adds London Inner surcharge', () => {
    const result = computeQuote([{ id: ID_FRIDGE, qty: 1 }], mockCatalogue, 'EC1A 1BB');
    expect(result.total).toBe(60);  // 40 + 20
  });

  it('adds London Outer surcharge', () => {
    const result = computeQuote([{ id: ID_FRIDGE, qty: 1 }], mockCatalogue, 'SW1A 2AA');
    expect(result.total).toBe(50);  // 40 + 10
  });

  it('throws for unknown item id', () => {
    expect(() => computeQuote([{ id: 'ffffffff-ffff-ffff-ffff-ffffffffffff', qty: 1 }], mockCatalogue, 'M1 1AE')).toThrow('Unknown item');
  });

  it('throws for qty less than 1', () => {
    expect(() => computeQuote([{ id: ID_SOFA, qty: 0 }], mockCatalogue, 'M1 1AE')).toThrow('Invalid quantity');
  });

  it('throws for empty basket', () => {
    expect(() => computeQuote([], mockCatalogue, 'M1 1AE')).toThrow('empty');
  });

  it('returns correct line total per item', () => {
    const result = computeQuote([{ id: ID_SOFA, qty: 3 }], mockCatalogue, 'M1 1AE');
    expect(result.items[0].lineTotal).toBe(105);  // 35 * 3
  });
});
