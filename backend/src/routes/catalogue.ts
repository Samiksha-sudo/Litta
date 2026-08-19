import { Router } from 'express';
import { db } from '../db';

export const catalogueRouter = Router();

catalogueRouter.get('/', (_req, res) => {
  const items = db
    .prepare('SELECT id, slug, name, category, base_fee as baseFee, image_url as imageUrl FROM catalogue_items ORDER BY category, name')
    .all();
  res.json(items);
});
