export interface ConfirmedBooking {
  id: string
  customerName: string
  postcode: string
  quote: QuoteResult
}

export interface CatalogueItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  baseFee: number;
  imageUrl?: string;
}

export interface Crew {
  id: string;
  slug: string;
  name: string;
  vehicle: string;
}

export interface QuoteResult {
  items: Array<{
    id: string;
    name: string;
    baseFee: number;
    quantity: number;
    lineTotal: number;
  }>;
  itemsTotal: number;
  surcharge: number;
  total: number;
}

export interface Booking {
  id: string;
  customerName: string;
  customerEmail: string;
  postcode: string;
  total: number;
  status: 'PENDING' | 'ASSIGNED' | 'COMPLETED';
  crewId: string | null;
  crewName: string | null;
  crewVehicle: string | null;
  createdAt: string;
  items: Array<{ id: string; name: string; quantity: number; unitFee: number }>;
}
