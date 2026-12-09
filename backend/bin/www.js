import 'dotenv/config';
import http from 'http';
import debug from 'debug';
import app from '../app.js';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import bcrypt from 'bcryptjs';

const dbg = debug('otaflick-api:server');

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@otaflick.com').toLowerCase();
  const existing = await User.findOne({ email });
  if (!existing) {
    await User.create({
      name: 'Otaflick Admin',
      email,
      passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin123!', 12),
      role: 'admin',
    });
    console.log(`[seed] Admin created: ${email}`);
  }
}

const normalizePort = (val) => {
  const port = parseInt(val, 10);
  if (Number.isNaN(port)) return val;
  if (port >= 0) return port;
  return false;
};

const port = normalizePort(process.env.PORT || '4000');
app.set('port', port);

const server = http.createServer(app);

import('../services/socket.service.js').then(({ initSocket }) => {
  initSocket(server);
  console.log('[socket] WebSocket server initialized');
}).catch(err => console.error('[socket] Failed to initialize:', err.message));

// Daily payout reminder scheduler — logs at 11:00 AM to remind admin to process payouts
function scheduleDailyPayoutReminder() {
  const now = new Date();
  const target = new Date();
  target.setHours(11, 0, 0, 0); // 11:00 AM
  if (now >= target) target.setDate(target.getDate() + 1); // next day if already past 11AM
  const msUntil = target - now;
  setTimeout(() => {
    console.log('[payout] 11:00 AM — Time to process pending payout requests!');
    // Repeat every 24 hours
    setInterval(() => {
      console.log('[payout] 11:00 AM — Time to process pending payout requests!');
    }, 24 * 60 * 60 * 1000);
  }, msUntil);
  const mins = Math.round(msUntil / 60000);
  console.log(`[payout] Next payout reminder in ${mins} minutes (at 11:00 AM)`);
}
scheduleDailyPayoutReminder();

const onError = (error) => {
  const bind = typeof port === 'string' ? `Pipe ${port}` : `Port ${port}`;
  switch (error.code) {
    case 'EACCES':
      console.error(`${bind} requires elevated privileges`);
      process.exit(1);
      break;
    case 'EADDRINUSE':
      console.error(`${bind} is already in use`);
      process.exit(1);
      break;
    default:
      throw error;
  }
};

const onListening = () => {
  const addr = server.address();
  const bind = typeof addr === 'string' ? `pipe ${addr}` : `port ${addr.port}`;
  dbg(`Listening on ${bind}`);
  console.log(`[api] Otaflick API listening on http://localhost:${addr.port}`);
};

const exitHandler = () => {
  if (server) {
    server.close(() => process.exit(1));
  } else {
    process.exit(1);
  }
};

const unexpectedErrorHandler = (error) => {
  console.error('[fatal]', error);
  exitHandler();
};

process.on('uncaughtException', unexpectedErrorHandler);
process.on('unhandledRejection', unexpectedErrorHandler);
process.on('SIGTERM', () => {
  if (server) server.close();
});

server.on('error', onError);
server.on('listening', onListening);

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/otaflick';

connectDB(MONGO_URI)
  .then(seedAdmin)
  .then(() => {
    server.listen(port);
  })
  .catch((err) => {
    console.error('[fatal] Failed to start server:', err.message);
    process.exit(1);
  });

export default server;
