const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let ioInstance = null;

const initSocket = (httpServer) => {
  const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
  ioInstance = new Server(httpServer, {
    cors: {
      origin: allowedOrigin.split(',').map((o) => o.trim()),
      credentials: true,
    },
  });

  ioInstance.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) {
      return next();
    }
    try {
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET || 'dev_access_secret');
      socket.userId = decoded.id;
      socket.userRole = decoded.role;
    } catch {
      // Allow anonymous connection; authenticated rooms simply won't be joined
    }
    return next();
  });

  ioInstance.on('connection', (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }

    socket.on('join:user', (userId) => {
      if (userId && (!socket.userId || String(socket.userId) === String(userId))) {
        socket.join(`user:${userId}`);
      }
    });

    socket.on('disconnect', () => {});
  });

  return ioInstance;
};

const getIO = () => ioInstance;

const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId}`).emit(event, payload);
};

module.exports = {
  initSocket,
  getIO,
  emitToUser,
};
