import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';


export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message)
    this.name = 'HttpError'
  }
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation error',
      details: err.errors.map(e => ({ path: e.path.join('.'), message: e.message })),
    });
    return;
  }
    if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message })
    return
  }

    if (err instanceof Error) {
      console.error(err)
      res.status(500).json({ error: 'Internal server error' })
      return
    }
  res.status(500).json({ error: 'Internal server error' });
}
