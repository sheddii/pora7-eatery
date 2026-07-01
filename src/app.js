const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const mongoose = require('mongoose');

// Middlewares
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { generalLimiter } = require('./middleware/rateLimiter');

// Routes
const authRoutes = require('./routes/authRoutes');
const menuRoutes = require('./routes/menuRoutes');
const orderRoutes = require('./routes/orderRoutes');
const reviewRoutes = require('./routes/reviewRoutes');

const app = express();

// General middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Serves static uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Rate Limiting
app.use(generalLimiter);

// Health Check & Root (Main Entry) routes
const checkHealth = (req, res) => {
  const dbState = mongoose.connection.readyState;
  let dbStatus = 'DOWN';
  
  if (dbState === 1) dbStatus = 'UP';
  else if (dbState === 2) dbStatus = 'CONNECTING';
  else if (dbState === 3) dbStatus = 'DISCONNECTING';

  const isHealthy = dbState === 1;

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    status: isHealthy ? 'UP' : 'DEGRADED',
    message: isHealthy ? 'Server is healthy and database is connected' : 'Database connection is degraded or disconnected',
    timestamp: new Date(),
    uptime: `${process.uptime().toFixed(2)}s`,
    environment: process.env.NODE_ENV || 'development',
    services: {
      database: dbStatus
    }
  });
};

app.get('/', checkHealth);
app.get('/health', checkHealth);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);

// Error Middleware
app.use(notFound);
app.use(errorHandler);

module.exports = app;
