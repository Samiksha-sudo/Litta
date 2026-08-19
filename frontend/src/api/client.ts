import type { CatalogueItem, Crew, QuoteResult, Booking } from '../types';

const BASE = '/api';

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error ?? `HTTP ${res.status}`);
  }
  return res.json();
}

export const getCatalogue = (): Promise<CatalogueItem[]> =>
  fetch(`${BASE}/catalogue`).then(r => handle(r));

export const getCrews = (): Promise<Crew[]> =>
  fetch(`${BASE}/crews`).then(r => handle(r));

export const getQuote = (
  items: Array<{ id: string; qty: number }>,
  postcode: string
): Promise<QuoteResult> =>
  fetch(`${BASE}/quote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items, postcode }),
  }).then(r => handle(r));

export const createBooking = (payload: {
  customerName: string;
  customerEmail: string;
  items: Array<{ id: string; qty: number }>;
  postcode: string;
}): Promise<Booking> =>
  fetch(`${BASE}/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).then(r => handle(r));

export const getBookings = (date?: string): Promise<Booking[]> =>
  fetch(date ? `${BASE}/bookings?date=${date}` : `${BASE}/bookings`).then(r => handle(r));

export const assignCrew = (bookingId: string, crewId: string): Promise<Booking> =>
  fetch(`${BASE}/bookings/${bookingId}/crew`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ crewId }),
  }).then(r => handle(r));

export const updateStatus = (bookingId: string, status: 'COMPLETED'): Promise<Booking> =>
  fetch(`${BASE}/bookings/${bookingId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  }).then(r => handle(r));
