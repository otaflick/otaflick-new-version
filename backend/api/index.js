import 'dotenv/config';
import app from '../app.js';
import { connectDB } from '../config/db.js';

// Vercel serverless entry — the Express app itself lives in app.js.
// We ensure MongoDB is connected before handling each request; the
// connection is cached on globalThis so warm invocations reuse it.
let dbReady = null;

async function ensureDb() {
  if (!dbReady) {
    dbReady = connectDB(process.env.MONGO_URI).catch((err) => {
      dbReady = null;
      throw err;
    });
  }
  await dbReady;
}

export default async function handler(req, res) {
  try {
    await ensureDb();
  } catch {
    return res.status(503).json({ message: 'Database unavailable, please retry' });
  }
  return app(req, res);
}
