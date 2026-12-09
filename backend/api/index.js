import 'dotenv/config';
import http from 'http';
import app from '../app.js';
import { initSocket } from '../services/socket.service.js';
import { connectDB } from '../config/db.js';

// Vercel serverless entry — full HTTP server with socket.io attached.
// REST requests ensure MongoDB is connected first; the connection is
// cached on globalThis so warm invocations reuse it.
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

const server = http.createServer(async (req, res) => {
  try {
    await ensureDb();
  } catch {
    res.writeHead(503, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: 'Database unavailable, please retry' }));
    return;
  }
  app(req, res);
});

initSocket(server);

export default server;
