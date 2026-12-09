import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { rateLimit } from './middlewares/rateLimiter.js';
import indexRouterV1 from './routes/v1/index.js';
import { errorHandler } from './middlewares/error.js';

const app = express();

const allowedOrigins = [
  process.env.CLIENT_URL,
  process.env.ADMIN_URL,
  'http://localhost:5173',
  'http://localhost:5174',
].filter(Boolean);
app.use(cors({
  origin: (origin, cb) => {
    // No origin = server-to-server / curl — allow.
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(null, false);
  },
}));
app.use(express.json({ limit: '2mb' }));

// Global limiter; sensitive routes have their own stricter limits.
app.use('/api', rateLimit({ windowMs: 60_000, max: 300 }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'otaflick-api' }));

// v1 API routes
app.use('/api', indexRouterV1);

app.use((_req, res) => res.status(404).json({ message: 'Not found' }));
app.use(errorHandler);

export default app;
