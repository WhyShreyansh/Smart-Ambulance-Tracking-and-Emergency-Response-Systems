# REST API Specification: Smart Ambulance Emergency Mobility Platform

Base URL: `http://localhost:5000/api`

---

## 1. Authentication Endpoints

### POST `/auth/register`
Creates a new user account.
- **Request Body:**
  ```json
  {
    "name": "Paramedic Alex",
    "email": "alex@ambulance.org",
    "password": "password123",
    "role": "AMBULANCE_DRIVER" // or "NORMAL_USER"
  }
  ```
- **Response (201):**
  ```json
  {
    "user": { "id": "...", "name": "Paramedic Alex", "email": "alex@ambulance.org", "role": "AMBULANCE_DRIVER" },
    "token": "eyJhbGciOi..."
  }
  ```

### POST `/auth/login`
Authenticates with email and password.
- **Request Body:**
  ```json
  {
    "email": "alex@ambulance.org",
    "password": "password123"
  }
  ```
- **Response (200):** Same as register.

### POST `/auth/demo-login`
One-click authentication for instant demonstrations.
- **Request Body:**
  ```json
  { "role": "AMBULANCE_DRIVER" } // or "NORMAL_USER"
  ```
- **Response (200):** Returns pre-seeded account session and token.

### GET `/auth/me`
Headers: `Authorization: Bearer <token>`
- **Response (200):** Returns authenticated user profile.

---

## 2. Trip Endpoints (Driver Only)

### POST `/trips`
Enforces `requireRole(AMBULANCE_DRIVER)`. Creates a new emergency trip plan.
- **Request Body:**
  ```json
  {
    "startLatitude": 37.7749,
    "startLongitude": -122.4194,
    "startAddress": "Downtown Central Station",
    "destinationLatitude": 37.7886,
    "destinationLongitude": -122.4072,
    "destinationName": "Metro General Hospital",
    "destinationAddress": "750 Harrison St",
    "routePolyline": [[37.7749, -122.4194], [37.7886, -122.4072]],
    "distanceMeters": 2350,
    "durationSeconds": 380
  }
  ```

### POST `/trips/:id/start`
Enforces `requireRole(AMBULANCE_DRIVER)`. Transitions trip status to `EN_ROUTE_TO_HOSPITAL`.

### POST `/trips/:id/complete`
Enforces `requireRole(AMBULANCE_DRIVER)`. Concludes trip, deactivates remaining emergency alerts, marks ambulance AVAILABLE.

### GET `/trips/active`
Returns the currently active emergency trip, including attached active alert and driver details.

### GET `/trips/history`
Returns past completed trips with distance, duration, and timestamps.

---

## 3. Emergency Alert Endpoints

### POST `/alerts/activate`
Enforces `requireRole(AMBULANCE_DRIVER)`.
- **Request Body:**
  ```json
  {
    "tripId": "trip-uuid",
    "radiusMeters": 300,
    "currentLocation": { "latitude": 37.7749, "longitude": -122.4194 }
  }
  ```
- **Features:** Server-side deduplication prevents duplicate active alerts within a cooldown window.
- **Response (200):**
  ```json
  {
    "alert": { "id": "alert-uuid", "status": "ACTIVE", "radiusMeters": 300 },
    "eligibleUserCount": 2,
    "wasDeduplicated": false
  }
  ```

### POST `/alerts/deactivate`
Enforces `requireRole(AMBULANCE_DRIVER)`. Deactivates the active emergency alert.

### POST `/alerts/:id/acknowledge`
Authenticated road users record acknowledgment that they are yielding way safely.

---

## 4. Location & Routing Endpoints

### POST `/location/update`
Registers the authenticated road user's latest latitude and longitude.

### GET `/routes/calculate`
Parameters: `startLat`, `startLon`, `destLat`, `destLon`
Proxies to OSRM with response caching and realistic multi-waypoint interpolation fallback.

### GET `/routes/geocode` & `/routes/reverse-geocode`
Parameters: `q` or `lat`, `lon`
Proxies to Nominatim with request throttling and demo address fallback.
