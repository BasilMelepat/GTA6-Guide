import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import { connectDb } from './db.js';
import { progressRouter } from './routes/progress.js';
import { authRouter } from './routes/auth.js';

const allowedOrigins = (process.env.CLIENT_ORIGIN ?? '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

export const createApp = () => {
  const app = express();
  app.disable('x-powered-by');
  // Behind Vercel's proxy; needed for per-client rate limiting.
  app.set('trust proxy', 1);
  app.use(
    cors({
      origin: (origin, cb) =>
        cb(null, !origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)),
    }),
  );
  app.use(express.json({ limit: '200kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.use('/api', (_req, _res, next) => {
    connectDb().then(() => next(), next);
  });
  app.use('/api/progress', progressRouter);
  app.use('/api/auth', authRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status = (err as { status?: number }).status ?? 500;
    console.error('[server]', err);
    res.status(status).json({ error: status === 500 ? 'Internal server error' : String((err as Error).message) });
  });

  return app;
};
