import dotenv from 'dotenv';
import path from 'path';

// Load root or local .env
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  jwtSecret: process.env.JWT_SECRET || 'smart_ambulance_super_secret_jwt_key_2026_dev_mode',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  
  // Geospatial thresholds in meters
  alertRadiusMeters: parseFloat(process.env.ALERT_RADIUS_METERS || '300'),
  alertCorridorWidthMeters: parseFloat(process.env.ALERT_CORRIDOR_WIDTH_METERS || '45'),
  alertAheadBufferMeters: parseFloat(process.env.ALERT_AHEAD_BUFFER_METERS || '500'),
  alertBehindBufferMeters: parseFloat(process.env.ALERT_BEHIND_BUFFER_METERS || '30'),

  osrmRoutingUrl: process.env.OSRM_ROUTING_URL || 'https://router.project-osrm.org',
  nominatimGeocodingUrl: process.env.NOMINATIM_GEOCODING_URL || 'https://nominatim.openstreetmap.org'
};
