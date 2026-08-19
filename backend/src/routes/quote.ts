import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db';
import { computeQuote } from '../pricing';
import { HttpError } from '../middleware/errorHandler';

export const quoteRouter = Router();

const QuoteSchema = z.object({
  items: z.array(z.object({
    id:  z.string().uuid(),
    qty: z.number().int().min(1),
  })).min(1, 'At least one item required'),
  postcode: z.string().min(1, 'Postcode is required'),
});

quoteRouter.post('/', (req, res, next) => {
  try {
    const { items, postcode } = QuoteSchema.parse(req.body);

    const rows = db
      .prepare('SELECT id, name, base_fee as baseFee FROM catalogue_items')
      .all() as Array<{ id: string; name: string; baseFee: number }>;
    const catalogueMap = new Map(rows.map(r => [r.id, { name: r.name, baseFee: r.baseFee }]));

    let result;

    try {
      result = computeQuote(items, catalogueMap, postcode);
    } catch (err) {
        throw new HttpError(
        400,
        err instanceof Error ? err.message : 'Unable to calculate quote'
      );
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
});
