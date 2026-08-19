import { Router } from 'express';
import { db } from '../db';

export const crewsRouter = Router();

crewsRouter.get('/', (_req, res) => {
  const crews = db.prepare('SELECT id, slug, name, vehicle FROM crews').all();
  res.json(crews);
});
