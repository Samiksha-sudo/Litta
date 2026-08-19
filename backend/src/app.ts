import express from 'express';
import cors from 'cors';
import { catalogueRouter } from './routes/catalogue';
import { crewsRouter }     from './routes/crews';
import { quoteRouter }     from './routes/quote';
import { bookingsRouter }  from './routes/bookings';
import { errorHandler }    from './middleware/errorHandler';

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/catalogue', catalogueRouter);
  app.use('/api/crews',     crewsRouter);
  app.use('/api/quote',     quoteRouter);
  app.use('/api/bookings',  bookingsRouter);
  app.use(errorHandler);
  return app;
}
