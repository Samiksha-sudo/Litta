export const schema = `
  CREATE TABLE IF NOT EXISTS catalogue_items (
    id        TEXT PRIMARY KEY,
    slug      TEXT NOT NULL UNIQUE,
    name      TEXT NOT NULL,
    category  TEXT NOT NULL,
    base_fee  REAL NOT NULL,
    image_url TEXT
  );

  CREATE TABLE IF NOT EXISTS crews (
    id      TEXT PRIMARY KEY,
    slug    TEXT NOT NULL UNIQUE,
    name    TEXT NOT NULL,
    vehicle TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id             TEXT PRIMARY KEY,
    customer_name  TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    postcode       TEXT NOT NULL,
    total          REAL NOT NULL,
    status         TEXT NOT NULL DEFAULT 'PENDING',
    crew_id        TEXT REFERENCES crews(id),
    created_at     TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS booking_items (
    id         TEXT PRIMARY KEY,
    booking_id TEXT NOT NULL REFERENCES bookings(id),
    item_id    TEXT NOT NULL REFERENCES catalogue_items(id),
    quantity   INTEGER NOT NULL,
    unit_fee   REAL NOT NULL
  );
`;
