require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');

const authRoutes    = require('./src/routes/auth');
const adminRoutes   = require('./src/routes/admin');
const facultyRoutes = require('./src/routes/faculty');
const studentRoutes = require('./src/routes/student');
const triproofRoutes = require('./src/routes/triproof');
const setupSocket        = require('./src/socket/socketHandler');
const { startClassScheduler } = require('./src/services/classScheduler');

const app = express();
const server = http.createServer(app);

// ─── Socket.io setup ────────────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: ['http://localhost:5173', 'http://localhost:3000'],
    methods: ['GET', 'POST'],
  },
});

setupSocket(io);

// Start auto class scheduler (IST-based cron)
startClassScheduler(io);

// ─── Middleware ──────────────────────────────────────────────────
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded OD files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Attach io to every request (so controllers can emit events)
app.use((req, res, next) => {
  req.io = io;
  next();
});

// ─── Routes ─────────────────────────────────────────────────────
app.use('/api/auth',    authRoutes);
app.use('/api/admin',   adminRoutes);
app.use('/api/faculty', facultyRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/triproof', triproofRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Attenyu API is running 🚀', timestamp: new Date() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

// ─── Start server ────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`\n🚀 Attenyu backend running at http://localhost:${PORT}`);
  console.log(`📡 Socket.io ready`);
  console.log(`🗄️  Database: ${process.env.DB_NAME}@${process.env.DB_HOST}:${process.env.DB_PORT}\n`);
});
