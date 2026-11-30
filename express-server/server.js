const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from .env file
dotenv.config({ path: path.join(__dirname, '.env') });

const connectDB = require('./config/db');
const routeRoutes = require('./routes/routeRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB Atlas
connectDB();

// Middleware: Enable CORS for React frontend (Vite dev runs on 5173 / preview on 4173)
app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Middleware: Parse incoming JSON request bodies
app.use(express.json());

// Request logger for debugging and audit
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.originalUrl}`);
  next();
});

// Root / Health Check Endpoints
app.get('/', (req, res) => {
  res.status(200).json({
    project: 'MARGA — Multi-Modal Travel Optimizer',
    service: 'Express.js + Mongoose Backend',
    exercise: 'Exercise 8: MongoDB + Express.js Full Stack Integration',
    status: 'online',
    port: PORT,
    endpoints: {
      getAllRoutes: 'GET /api/routes',
      getRouteById: 'GET /api/routes/:id',
      createRoute: 'POST /api/routes',
      updateRoute: 'PUT /api/routes/:id',
      deleteRoute: 'DELETE /api/routes/:id',
      filterByMode: 'GET /api/routes?mode=metro',
      filterByOrigin: 'GET /api/routes?origin=Indiranagar',
      searchGlobal: 'GET /api/routes?q=keyword',
      seedSampleRoutes: 'POST /api/routes/seed',
    },
  });
});

app.get('/api/health', (req, res) => {
  const mongoose = require('mongoose');
  const dbState = mongoose.connection.readyState;
  const stateMap = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };

  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    database: {
      status: stateMap[dbState] || 'unknown',
      name: mongoose.connection.name || 'marga_db',
      connected: dbState === 1,
    },
  });
});

// Mount Routes CRUD API
app.use('/api/routes', routeRoutes);

// Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

// Start Express Server
const server = app.listen(PORT, () => {
  console.log('====================================================');
  console.log(` MARGA Express Server running on port ${PORT}`);
  console.log(` API URL: http://localhost:${PORT}/api/routes`);
  console.log(` Health:  http://localhost:${PORT}/api/health`);
  console.log('====================================================');
});

// Handle unhandled Promise rejections gracefully
process.on('unhandledRejection', (err) => {
  console.error(`[Unhandled Rejection] ${err.message}`);
});

module.exports = { app, server };
