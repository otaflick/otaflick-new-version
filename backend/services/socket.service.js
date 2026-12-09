import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { connectDB } from '../config/db.js';

let io = null;

/**
 * Initialize Socket.IO on the given HTTP server.
 * Authenticates connections via JWT (passed in auth.token or Authorization header).
 */
export function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: [
        process.env.CLIENT_URL,
        process.env.ADMIN_URL,
        'http://localhost:5173',
        'http://localhost:5174',
        'http://localhost:5176',
      ].filter(Boolean),
      credentials: true,
    },
    pingTimeout: 30000,
    pingInterval: 25000,
  });

  // JWT authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace('Bearer ', '');
      if (!token) return next(new Error('Authentication required'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      await connectDB(process.env.MONGO_URI); // no-op once connected (cached)
      const user = await User.findById(decoded.userId).select('_id email name role').lean();
      if (!user) return next(new Error('User not found'));

      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`[socket] connected: ${socket.user.email} (${socket.userId})`);

    // Join user's personal room for direct events
    socket.join(`user:${socket.userId}`);

    socket.on('disconnect', () => {
      console.log(`[socket] disconnected: ${socket.user.email}`);
    });
  });

  return io;
}

/** Get the Socket.IO instance (throws if not initialized) */
export function getIO() {
  if (!io) throw new Error('Socket.IO not initialized');
  return io;
}

/**
 * Emit an event to a specific user (by userId).
 * Events are delivered to all of the user's connected sockets.
 */
export function emitToUser(userId, event, data) {
  if (!io) return;
  io.to(`user:${userId.toString()}`).emit(event, data);
}

/**
 * Emit an event to multiple users.
 */
export function emitToUsers(userIds, event, data) {
  if (!io) return;
  for (const id of userIds) {
    io.to(`user:${id.toString()}`).emit(event, data);
  }
}

/**
 * Emit an event to all admin users.
 */
export function emitToAdmins(event, data) {
  if (!io) return;
  io.to('role:admin').emit(event, data);
}

/**
 * Check if a user is currently online.
 */
export function isUserOnline(userId) {
  if (!io) return false;
  const room = io.sockets.adapter.rooms.get(`user:${userId.toString()}`);
  return room ? room.size > 0 : false;
}

/** Get count of online users */
export function onlineCount() {
  if (!io) return 0;
  return io.sockets.sockets.size;
}
