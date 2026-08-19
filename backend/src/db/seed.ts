import type Database from 'better-sqlite3';
import { randomUUID } from 'node:crypto';
import path from 'path';
import fs from 'fs';

const SEED_DIR = path.join(__dirname, '../../seed');

interface CatalogueItem {
  id: string;
  name: string;
  category: string;
  baseFee: number;
  imageUrl?: string;
}

interface Crew {
  id: string;
  name: string;
  vehicle: string;
}

export function seedDatabase(db: Database.Database): void {
  seedCatalogue(db);
  seedCrews(db);
}

function seedCatalogue(db: Database.Database): void {
  const { count } = db.prepare('SELECT COUNT(*) as count FROM catalogue_items').get() as { count: number };
  if (count > 0) return;

  const items: CatalogueItem[] = JSON.parse(
    fs.readFileSync(path.join(SEED_DIR, 'catalogue.json'), 'utf-8')
  );

  const insert = db.prepare(
    'INSERT INTO catalogue_items (id, slug, name, category, base_fee, image_url) VALUES (?, ?, ?, ?, ?, ?)'
  );

  for (const item of items) {
    insert.run(randomUUID(), item.id, item.name, item.category, item.baseFee, item.imageUrl ?? null);
  }

  console.log(`[seed] Loaded ${items.length} catalogue items`);
}

function seedCrews(db: Database.Database): void {
  const { count } = db.prepare('SELECT COUNT(*) as count FROM crews').get() as { count: number };
  if (count > 0) return;

  const crews: Crew[] = JSON.parse(
    fs.readFileSync(path.join(SEED_DIR, 'crews.json'), 'utf-8')
  );

  const insert = db.prepare('INSERT INTO crews (id, slug, name, vehicle) VALUES (?, ?, ?, ?)');

  for (const crew of crews) {
    insert.run(randomUUID(), crew.id, crew.name, crew.vehicle);
  }

  console.log(`[seed] Loaded ${crews.length} crews`);
}
