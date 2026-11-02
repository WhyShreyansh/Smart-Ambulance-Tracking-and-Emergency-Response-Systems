# Socket.IO Event Reference: Smart Ambulance Emergency Mobility Platform

The platform uses **Socket.IO** for real-time bidirectional communication between the server, ambulance drivers, and normal road users.

---

## 1. Authentication Handshake
Clients must provide a valid JWT access token during connection handshake:
```javascript
const socket = io('http://localhost:5000', {
  auth: { token: 'eyJhbGciOi...' }
});
```
Unauthenticated connections are rejected by server middleware.

---

## 2. Room Architecture
- `driver:<userId>`: Individual driver room for confirmation receipts and telemetry counts.
- `trip:<tripId>`: Shared room for all clients viewing or involved in a specific trip.
- `user:<userId>`: Targeted room for normal road users in the approach corridor.
- `role:normal_users`: General room for system-wide road safety announcements.

---

## 3. Driver to Server Events

### `driver:join-trip`
Joins the designated trip room.
- **Payload:** `{ "tripId": "string" }`
- **Role Enforcement:** `AMBULANCE_DRIVER`

### `ambulance:location-update`
Streams live GPS or simulated telemetry as the vehicle advances. Triggers geospatial corridor evaluation across all online normal road users.
- **Payload:**
  ```typescript
  {
    tripId: string;
    latitude: number;
    longitude: number;
    heading?: number;
    speedKmh?: number;
  }
  ```
- **Role Enforcement:** `AMBULANCE_DRIVER`

### `emergency:activate`
Activates an active emergency alert beacon. Emits confirmation to driver and targets forward road users within 300m corridor.
- **Payload:** `{ "tripId": "string", "radiusMeters"?: 300 }`
- **Role Enforcement:** `AMBULANCE_DRIVER`

### `emergency:deactivate`
Deactivates the emergency beacon.
- **Payload:** `{ "tripId": "string" }`
- **Role Enforcement:** `AMBULANCE_DRIVER`

### `trip:start` & `trip:complete`
Transitions trip lifecycle to `EN_ROUTE_TO_HOSPITAL` or `COMPLETED`.

---

## 4. Server to Normal Users Events

### `emergency:alert`
Dispatched to eligible road users within the 300m forward corridor.
- **Payload:**
  ```typescript
  {
    alertId: string;
    tripId: string;
    vehicleNumber: string;
    ambulanceLocation: { latitude: number, longitude: number };
    distanceMeters: number;
    directionText: string;
    laneInstruction: string;
    destinationName: string;
    activatedAt: string;
    urgencyLevel: 'HIGH' | 'CRITICAL' | 'MODERATE';
  }
  ```

### `ambulance:location`
Streamed dynamically to alerted users to update the distance countdown on their screen.
- **Payload:**
  ```typescript
  {
    tripId: string;
    latitude: number;
    longitude: number;
    heading?: number;
    speedKmh?: number;
    distanceMetersToUser?: number;
  }
  ```

### `emergency:alert-expired`
Sent when the ambulance passes the user's position or the trip concludes.
- **Payload:**
  ```typescript
  {
    alertId: string;
    tripId: string;
    reason: 'PASSED' | 'DEACTIVATED' | 'COMPLETED' | 'OUT_OF_RANGE';
    message: string;
  }
  ```

---

## 5. User to Server Events

### `user:register-location` & `user:location-update`
Updates user's current coordinates.
- **Payload:** `{ "latitude": number, "longitude": number }`

### `user:acknowledge-alert`
Records user acknowledgment that they are yielding the road.
- **Payload:** `{ "alertId": "string" }`

---

## 6. Server to Driver Events

### `emergency:activation-confirmed`
Receipt confirming emergency activation.
- **Payload:** `{ "alertId": string, "eligibleUsersCount": number, "activatedAt": Date }`

### `emergency:eligible-user-count`
Real-time telemetry showing how many road users are currently inside the alert corridor ahead.
- **Payload:** `{ "alertId": string, "eligibleUsersCount": number }`
