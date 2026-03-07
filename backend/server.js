require('dotenv').config();
const app = require('./src/app');

const http = require('http');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

// Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
  }
});

// Attach io to the app so controllers can use it
app.set('io', io);

io.on('connection', (socket) => {
  console.log('🔗 Client connected:', socket.id);

  // Authenticated HMS users will join a room based on their ownerId
  socket.on('join_hms', (ownerId) => {
    if (ownerId) {
      socket.join(`hms_${ownerId}`);
      console.log(`🏨 Client ${socket.id} joined HMS room: hms_${ownerId}`);
    }
  });

  socket.on('disconnect', () => {
    console.log('❌ Client disconnected:', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`🚀 AMS Server running on port ${PORT}`);
  console.log(`   EMS API: http://localhost:${PORT}/api/ems`);
  console.log(`   HMS API: http://localhost:${PORT}/api/hms`);
});
