require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');

const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

// Route imports
const emsAuthRoutes = require('./ems/routes/authRoutes');
const emsEventRoutes = require('./ems/routes/eventRoutes');
const emsParticipantRoutes = require('./ems/routes/participantRoutes');
const emsDashboardRoutes = require('./ems/routes/dashboardRoutes');
const emsPublicRoutes = require('./ems/routes/publicRoutes');

const hmsAuthRoutes = require('./hms/routes/authRoutes');
const hmsRoomRoutes = require('./hms/routes/roomRoutes');
const hmsGuestRoutes = require('./hms/routes/guestRoutes');
const hmsReservationRoutes = require('./hms/routes/reservationRoutes');
const hmsBillingRoutes = require('./hms/routes/billingRoutes');
const hmsHousekeepingRoutes = require('./hms/routes/housekeepingRoutes');
const hmsDashboardRoutes = require('./hms/routes/dashboardRoutes');

const app = express();

// Connect to DB
connectDB();

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

// Static folder for uploads
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'AMS API is running', timestamp: new Date() });
});

// ─── EMS Routes ───────────────────────────────────────────
app.use('/api/ems/auth', emsAuthRoutes);
app.use('/api/ems/events', emsEventRoutes);
app.use('/api/ems/participants', emsParticipantRoutes);
app.use('/api/ems/dashboard', emsDashboardRoutes);
app.use('/api/ems/public', emsPublicRoutes);

// ─── HMS Routes ───────────────────────────────────────────
app.use('/api/hms/auth', hmsAuthRoutes);
app.use('/api/hms/rooms', hmsRoomRoutes);
app.use('/api/hms/guests', hmsGuestRoutes);
app.use('/api/hms/reservations', hmsReservationRoutes);
app.use('/api/hms/billing', hmsBillingRoutes);
app.use('/api/hms/housekeeping', hmsHousekeepingRoutes);
app.use('/api/hms/dashboard', hmsDashboardRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Global error handler
app.use(errorHandler);

module.exports = app;
