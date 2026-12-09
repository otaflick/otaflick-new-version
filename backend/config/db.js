import mongoose from 'mongoose';

const MAX_RETRIES = 10;
const RETRY_MS = 5000;

export async function connectDB(uri) {
  mongoose.set('strictQuery', true);

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
      });
      console.log('[db] MongoDB connected');
      mongoose.connection.on('error', (err) => console.error('[db] connection error:', err.message));
      mongoose.connection.on('disconnected', () => console.warn('[db] disconnected — mongoose will auto-reconnect'));
      return;
    } catch (err) {
      console.error(`[db] MongoDB connection attempt ${attempt}/${MAX_RETRIES} failed:`, err.message);
      if (attempt === MAX_RETRIES) throw err;
      await new Promise((r) => setTimeout(r, RETRY_MS));
    }
  }
}
