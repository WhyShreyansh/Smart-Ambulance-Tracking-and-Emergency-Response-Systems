export enum UserRole {
  AMBULANCE_DRIVER = 'AMBULANCE_DRIVER',
  NORMAL_USER = 'NORMAL_USER'
}

export enum TripStatus {
  PLANNED = 'PLANNED',
  EN_ROUTE_TO_HOSPITAL = 'EN_ROUTE_TO_HOSPITAL',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export enum AlertStatus {
  ACTIVE = 'ACTIVE',
  DEACTIVATED = 'DEACTIVATED',
  EXPIRED = 'EXPIRED'
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Hospital {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  emergencyPhone?: string;
  availableBeds?: number;
}

export interface RouteStep {
  instruction: string;
  distanceMeters: number;
  durationSeconds: number;
  name: string;
}

export interface RouteCalculationResult {
  coordinates: [number, number][]; // [lat, lng] array
  distanceMeters: number;
  durationSeconds: number;
  summary: string;
  steps?: RouteStep[];
  isFallback?: boolean;
}

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthResponse {
  user: UserSummary;
  token: string;
}

export interface Ambulance {
  id: string;
  vehicleNumber: string;
  driverId: string;
  status: string;
}

export interface Trip {
  id: string;
  ambulanceId: string;
  driverId: string;
  startLatitude: number;
  startLongitude: number;
  startAddress?: string | null;
  destinationLatitude: number;
  destinationLongitude: number;
  destinationName: string;
  destinationAddress?: string | null;
  routePolyline: [number, number][];
  distanceMeters: number;
  durationSeconds: number;
  status: TripStatus;
  startedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  ambulance?: Ambulance;
  driver?: UserSummary;
}

export interface EmergencyAlert {
  id: string;
  tripId: string;
  ambulanceId: string;
  status: AlertStatus;
  radiusMeters: number;
  activatedAt: string;
  expiresAt?: string | null;
  deactivatedAt?: string | null;
}

export interface LaneClearanceGuidance {
  directionText: string; // e.g., "Approaching from behind (South-West)"
  laneInstruction: string; // e.g., "Pull over to the RIGHT curb safely and halt."
  distanceMeters: number;
  estimatedArrivalSeconds: number;
  urgencyLevel: 'HIGH' | 'CRITICAL' | 'MODERATE';
}

// Socket.IO Events
export const SOCKET_EVENTS = {
  // Driver to Server
  DRIVER_JOIN_TRIP: 'driver:join-trip',
  AMBULANCE_LOCATION_UPDATE: 'ambulance:location-update',
  EMERGENCY_ACTIVATE: 'emergency:activate',
  EMERGENCY_DEACTIVATE: 'emergency:deactivate',
  TRIP_START: 'trip:start',
  TRIP_COMPLETE: 'trip:complete',

  // Server to Normal Users
  EMERGENCY_ALERT: 'emergency:alert',
  AMBULANCE_LOCATION: 'ambulance:location',
  EMERGENCY_ALERT_EXPIRED: 'emergency:alert-expired',
  TRIP_STATUS_UPDATE: 'trip:status-update',

  // User to Server
  USER_REGISTER_LOCATION: 'user:register-location',
  USER_LOCATION_UPDATE: 'user:location-update',
  USER_ACKNOWLEDGE_ALERT: 'user:acknowledge-alert',

  // Server to Driver
  EMERGENCY_ACTIVATION_CONFIRMED: 'emergency:activation-confirmed',
  EMERGENCY_ELIGIBLE_USER_COUNT: 'emergency:eligible-user-count',
  EMERGENCY_ERROR: 'emergency:error'
} as const;

export interface AmbulanceLocationUpdatePayload {
  tripId: string;
  latitude: number;
  longitude: number;
  heading?: number;
  speedKmh?: number;
}

export interface EmergencyActivatePayload {
  tripId: string;
  radiusMeters?: number;
}

export interface EmergencyAlertPayload {
  alertId: string;
  tripId: string;
  vehicleNumber: string;
  ambulanceLocation: Coordinates;
  distanceMeters: number;
  directionText: string;
  laneInstruction: string;
  destinationName: string;
  activatedAt: string;
  urgencyLevel: 'HIGH' | 'CRITICAL' | 'MODERATE';
}

export interface AmbulanceBroadcastPayload {
  tripId: string;
  latitude: number;
  longitude: number;
  heading?: number;
  speedKmh?: number;
  distanceMetersToUser?: number;
}

export interface EmergencyAlertExpiredPayload {
  alertId: string;
  tripId: string;
  reason: 'PASSED' | 'DEACTIVATED' | 'COMPLETED' | 'OUT_OF_RANGE';
  message: string;
}

export interface UserLocationPayload {
  latitude: number;
  longitude: number;
}

export const ALERT_DEFAULTS = {
  RADIUS_METERS: 300,
  CORRIDOR_WIDTH_METERS: 45, // lateral distance from road centerline
  AHEAD_BUFFER_METERS: 500, // how far ahead along route to notify
  BEHIND_BUFFER_METERS: 30 // exclude users more than 30m behind ambulance
};
