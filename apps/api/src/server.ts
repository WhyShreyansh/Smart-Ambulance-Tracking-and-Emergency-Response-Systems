import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';
import { config } from './config/env';
import { logger } from './utils/logger';
import apiRoutes from './routes';
import { SocketManager } from './sockets/socketManager';

const app = express();
const server = http.createServer(app);

// Enable CORS for frontend web client
app.use(
  cors({
    origin: [
      config.corsOrigin,
      'http://localhost:3000',
      'http://127.0.0.1:3000'
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  logger.debug(`${req.method} ${req.url}`);
  next();
});

// Mount API routes
app.use('/api', apiRoutes);

// Root route
app.get('/', (req, res) => {
  res.json({
    name: 'Smart Ambulance Emergency Mobility API',
    version: '1.0.0',
    status: 'ACTIVE',
    endpoints: '/api'
  });
});

// Initialize Socket.IO with CORS
const io = new SocketIOServer(server, {
  cors: {
    origin: [
      config.corsOrigin,
      'http://localhost:3000',
      'http://127.0.0.1:3000'
    ],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

SocketManager.initialize(io);

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Unhandled API Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error occurred.'
  });
});

const PORT = config.port;

if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, () => {
    logger.info(`🚀 Smart Ambulance API Server running on http://localhost:${PORT}`);
    logger.info(`⚡ Socket.IO listening on port ${PORT}`);
    logger.info(`📡 Geospatial Alert Radius: ${config.alertRadiusMeters}m | Corridor Width: ${config.alertCorridorWidthMeters}m`);
  });
}

export { app, server };
