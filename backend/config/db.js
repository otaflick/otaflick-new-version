import mongoose from 'mongoose';

// Cache the connection on globalThis so it survives across warm
// serverless invocations (Vercel) as well as long-running processes.
const cache = (globalThis.__otaflickMongoose ||= { conn: null, promise: null });

export async function connectDB(uri, { maxRetries = 10, retryMs = 5000 } = {}) {
  mongoose.set('strictQuery', true);

  if (cache.conn && mongoose.connection.readyState === 1) return cache.conn;
  if (cache.promise) return cache.promise;

  cache.promise = (async () => {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const conn = await mongoose.connect(uri, {
          serverSelectionTimeoutMS: 10000,
          socketTimeoutMS: 45000,
        });
        cache.conn = conn;
        console.log('[db] MongoDB connected');
        mongoose.connection.on('error', (err) => console.error('[db] connection error:', err.message));
        mongoose.connection.on('disconnected', () => console.warn('[db] disconnected — mongoose will auto-reconnect'));
        return conn;
      } catch (err) {
        console.error(`[db] MongoDB connection attempt ${attempt}/${maxRetries} failed:`, err.message);
        if (attempt === maxRetries) {
          cache.promise = null;
          throw err;
        }
        await new Promise((r) => setTimeout(r, retryMs));
      }
    }
  })();

  return cache.promise;
}
