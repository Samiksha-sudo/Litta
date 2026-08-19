const UK_POSTCODE_RE = /^([A-Z]{1,2}[0-9][0-9A-Z]?)\s*[0-9][A-Z]{2}$/i;

const LONDON_INNER = new Set(['EC', 'WC']);
const LONDON_OUTER = new Set(['E', 'N', 'NW', 'SE', 'SW', 'W', 'BR', 'CR', 'DA', 'EN', 'HA', 'IG', 'KT', 'RM', 'SM', 'TW', 'UB', 'WD']);

export function postcodeSurcharge(postcode: string): number {
  const m = postcode.trim().toUpperCase().match(UK_POSTCODE_RE);
  if (!m) throw new Error(`Invalid UK postcode: "${postcode}"`);
  const area = m[1].match(/^[A-Z]+/i)![0].toUpperCase();
  if (LONDON_INNER.has(area)) return 20;
  if (LONDON_OUTER.has(area)) return 10;
  return 0;
}

export interface QuoteItem {
  id: string;
  name: string;
  baseFee: number;
  quantity: number;
  lineTotal: number;
}

export interface QuoteResult {
  items: QuoteItem[];
  itemsTotal: number;
  surcharge: number;
  total: number;
}

export function computeQuote(
  basket: Array<{ id: string; qty: number }>,
  catalogueMap: Map<string, { name: string; baseFee: number }>,
  postcode: string
): QuoteResult {
  if (basket.length === 0) throw new Error('Basket is empty');

  const items: QuoteItem[] = [];
  let itemsTotal = 0;

  for (const { id, qty } of basket) {
    const item = catalogueMap.get(id);
    if (!item) throw new Error(`Unknown item id: ${id}`);
    if (!Number.isInteger(qty) || qty < 1) throw new Error(`Invalid quantity for item ${id}: must be >= 1`);
    const lineTotal = item.baseFee * qty;
    items.push({ id, name: item.name, baseFee: item.baseFee, quantity: qty, lineTotal });
    itemsTotal += lineTotal;
  }

  const surcharge = postcodeSurcharge(postcode);
  return { items, itemsTotal, surcharge, total: itemsTotal + surcharge };
}
