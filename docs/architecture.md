# System Architecture: Smart Ambulance Emergency Mobility Platform

The **Smart Ambulance Emergency Mobility Platform** is a distributed real-time web application engineered to clear emergency corridors for ambulances moving through congested urban corridors.

---

## 1. High-Level Architecture Diagram

```
+-----------------------------------------------------------------------------------+
|                                  CLIENT LAYER                                     |
|                                                                                   |
|  [ Ambulance Driver Dashboard ]               [ Normal Road User Dashboard ]     |
|   - GPS Tracking & Route Setup                 - Live Map & User Pin Location     |
|   - Destination Hospital Selector              - Real-Time Approach Corridor Alert|
|   - SEND EMERGENCY ALERT Beacon                - Lane Clearance Direction Cards   |
|   - Telemetry Movement Simulator               - One-Click Alert Acknowledgment   |
+-----------------------------------------------------------------------------------+
                                   |           ^
                         REST APIs |           | Socket.IO Real-Time Events
                                   v           |
+-----------------------------------------------------------------------------------+
|                                 APPLICATION LAYER                                 |
|                                                                                   |
|  Express + TypeScript REST Controllers       Socket.IO Real-Time Dispatcher       |
|  - Auth & Role Guards (Driver vs User)       - driver:join-trip                   |
|  - Trip Lifecycle Management                 - ambulance:location-update          |
|  - Emergency Alert Activation                - emergency:alert (targeted)         |
|  - OSRM Routing & Nominatim Geocoding        - emergency:alert-expired            |
+-----------------------------------------------------------------------------------+
                                         |
                                         v
+-----------------------------------------------------------------------------------+
|                           GEOSPATIAL CORRIDOR ENGINE                              |
|                                                                                   |
|  - Haversine Metric Distance Computation                                          |
|  - Route Polyline Projection: min_dist(user, polyline)                            |
|  - Forward Corridor Vector: delta_S = user_along_route - ambulance_along_route     |
|  - Proximity & Unrelated Road Filtering:                                          |
|      * Distance <= 300m                                                           |
|      * Lateral offset <= 45m (excludes parallel streets)                          |
|      * Approach Delta: -30m <= delta_S <= +500m (excludes users already passed)  |
|  - Lane-Clearance Direction Guidance Synthesizer                                  |
+-----------------------------------------------------------------------------------+
                                         |
                                         v
+-----------------------------------------------------------------------------------+
|                                PERSISTENCE LAYER                                  |
|                                                                                   |
|  Prisma ORM                                                                       |
|  - SQLite (dev.db) for zero-config, out-of-the-box local development               |
|  - PostgreSQL production schema support via schema.postgresql.prisma              |
|  - Models: User, Ambulance, Trip, EmergencyAlert, UserLocation, Hospital         |
+-----------------------------------------------------------------------------------+
```

---

## 2. Geospatial Alerting & Corridor Algorithm

To prevent false alarms for drivers on unrelated streets or drivers behind the vehicle, the system implements route-aware corridor filtering:

1. **Euclidean / Haversine Distance Filter**:
   Computes direct distance $D_{au} = \text{haversine}(\text{ambulance}, \text{user})$.
   If $D_{au} > 300\text{m}$, the user is immediately excluded.

2. **Polyline Orthogonal Projection**:
   Given the route polyline $P = [p_0, p_1, ..., p_n]$, project the user point $U$ onto each segment $p_i \to p_{i+1}$:
   $$t = \text{clamp}\left(\frac{(U - A) \cdot (B - A)}{\|B - A\|^2}, 0, 1\right)$$
   Yields:
   - $D_{ur}$: Lateral distance from user to route centerline. If $D_{ur} > 45\text{m}$, the user is on a parallel/crossroad and excluded.
   - $S_u$: Accumulated road distance from route origin to user's projection point.

3. **Approach Verification**:
   Similarly projects ambulance $A$ onto polyline to compute $S_a$.
   $$\Delta S = S_u - S_a$$
   - If $\Delta S < -30\text{m}$: The ambulance has already passed the user. Emits `emergency:alert-expired` (`reason: 'PASSED'`).
   - If $-30\text{m} \le \Delta S \le 500\text{m}$: The ambulance is approaching the user along their road. Emits `emergency:alert`.

4. **Directional Lane Guidance**:
   Computes azimuth bearing from ambulance to user. Synthesizes contextual clearance guidance (e.g., *"Approaching from South-West. Pull over to the RIGHT curb safely."*).

---

## 3. Security & Role-Based Permissions

- **Stateless JWT**: Access tokens carry cryptographic signature, user ID, and `role`.
- **Server-Side Role Guard**: Endpoints `/api/trips`, `/api/trips/:id/start`, `/api/trips/:id/complete`, `/api/alerts/activate`, and `/api/alerts/deactivate` enforce `requireRole(UserRole.AMBULANCE_DRIVER)`.
- **Tamper Resistance**: Normal road users attempting to trigger emergency beacons or create trips are blocked with HTTP `403 Forbidden`.
