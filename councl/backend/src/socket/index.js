const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let io;

function initSocket(server) {
  io = new Server(server, {
    cors: { origin: process.env.CLIENT_URL, credentials: true },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Missing token'));
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = payload.userId;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', socket => {
    // Join a room keyed to the user's id so we can target them
    socket.join(socket.userId);

    socket.on('join_match', ({ matchId }) => {
      socket.join(`match:${matchId}`);
    });

    socket.on('leave_match', ({ matchId }) => {
      socket.leave(`match:${matchId}`);
    });

    socket.on('typing', ({ matchId }) => {
      socket.to(`match:${matchId}`).emit('typing', { userId: socket.userId });
    });

    socket.on('disconnect', () => {});
  });

  return io;
}

function getIo() {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
}

module.exports = { initSocket, getIo };
