import { Server as SocketServer } from 'socket.io';
import { Server as HttpServer } from 'http';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../middleware/auth';

export function initSocket(httpServer: HttpServer): SocketServer {
  const io = new SocketServer(httpServer, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) { next(new Error('Authentication required')); return; }
    try {
      const payload = jwt.verify(token, JWT_SECRET) as any;
      socket.data.user = payload;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user;
    console.log(`Socket connected: ${user.email} (${user.role})`);

    // Auto-join role-based rooms
    if (user.role === 'dispatcher' || user.role === 'admin') {
      socket.join('dispatch');
    }
    if (user.role === 'provider') {
      socket.join('providers');
    }

    // Telemedicine: join a specific room
    socket.on('join:room', (roomId: string) => {
      socket.join(`room:${roomId}`);
      socket.to(`room:${roomId}`).emit('peer:joined', { userId: user.userId, role: user.role });
    });

    socket.on('leave:room', (roomId: string) => {
      socket.leave(`room:${roomId}`);
      socket.to(`room:${roomId}`).emit('peer:left', { userId: user.userId });
    });

    // WebRTC signaling for telemedicine
    socket.on('webrtc:offer', ({ roomId, offer }) => {
      socket.to(`room:${roomId}`).emit('webrtc:offer', { offer, from: user.userId });
    });

    socket.on('webrtc:answer', ({ roomId, answer }) => {
      socket.to(`room:${roomId}`).emit('webrtc:answer', { answer, from: user.userId });
    });

    socket.on('webrtc:ice', ({ roomId, candidate }) => {
      socket.to(`room:${roomId}`).emit('webrtc:ice', { candidate, from: user.userId });
    });

    // Dispatcher joining dispatch room manually
    socket.on('join:dispatch', () => {
      socket.join('dispatch');
    });

    // EMS team joining alert channel
    socket.on('join:alert', (alertId: string) => {
      socket.join(`alert:${alertId}`);
      socket.to(`alert:${alertId}`).emit('ems:joined', { userId: user.userId, role: user.role });
    });

    // Chat within telemedicine session
    socket.on('chat:message', ({ roomId, message }) => {
      io.to(`room:${roomId}`).emit('chat:message', {
        from: { userId: user.userId, role: user.role },
        message,
        timestamp: new Date().toISOString(),
      });
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${user.email}`);
    });
  });

  return io;
}
