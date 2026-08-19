import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { schema } from './schema';
import { seedDatabase } from './seed';

const isTest = process.env.NODE_ENV === 'test';
const DB_PATH = isTest
  ? ':memory:'
  : path.join(__dirname, '../../data/litta.db');

if (!isTest) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
}

export const db = new Database(DB_PATH);

if (!isTest) {
  db.exec(`PRAGMA journal_mode = WAL`);
}

db.exec(schema);
seedDatabase(db);
