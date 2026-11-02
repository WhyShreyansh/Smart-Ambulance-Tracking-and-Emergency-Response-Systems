# Smart Ambulance Emergency Mobility Platform (AmbuLane)

> An intelligent, real-time emergency mobility and road clearance web platform engineered to help ambulances navigate through congested traffic corridors by proactively notifying nearby road users with directional lane-clearance guidance.

[![Tests](https://img.shields.io/badge/tests-12%2F12%20passing-brightgreen)](file:///./apps/api/tests)
[![Next.js](https://img.shields.io/badge/frontend-Next.js%2014%20App%20Router-black)](file:///./apps/web)
[![Express](https://img.shields.io/badge/backend-Express%20%2B%20Socket.IO-blue)](file:///./apps/api)
[![Prisma](https://img.shields.io/badge/ORM-Prisma-teal)](file:///./prisma)

---

## 🚑 The Problem & Solution

Ambulances frequently experience dangerous delays in traffic because motorists cannot hear sirens over ambient noise or cannot see approaching emergency vehicles in advance.

**The AmbuLane Solution:**
1. An ambulance driver sets origin and destination hospital.
2. The system computes a road route and initializes an active emergency trip.
3. When the driver activates **SEND EMERGENCY ALERT**, the server calculates an approach corridor.
4. Normal road users within **300 metres** ahead along the route receive real-time audio/visual notifications with live distance countdowns and safe lane-clearance guidance (e.g., *"Pull over to the RIGHT curb safely"*).
5. The geospatial engine excludes drivers on unrelated parallel roads and drivers behind the vehicle.
6. Once the ambulance passes, alerts expire automatically with a *"Passed safely"* notice.

> [!NOTE]
> **Safety Disclaimer:** This platform is an advisory notification system designed to enhance situational awareness. It does not directly control traffic signals, guarantee open roads, or replace official emergency dispatch (911/112).

---

## 🛠️ Technology Stack

- **Frontend:** Next.js 14 (App Router), React, TypeScript, Tailwind CSS, Leaflet (OpenStreetMap tiles), Lucide icons, Zustand state management, Web Audio API synthesized alert chimes.
- **Backend:** Node.js, Express, TypeScript, Socket.IO (bidirectional real-time events), JWT authentication, bcrypt password hashing.
- **Database:** Prisma ORM with SQLite (`dev.db`) default for zero-config persistence, plus ready-to-use PostgreSQL schema (`prisma/schema.postgresql.prisma`).
- **Geospatial & Routing:** Haversine distance, orthogonal polyline projection, OSRM routing engine with multi-point interpolation fallback, Nominatim OpenStreetMap geocoding with local cache.

---

## 📦 Project Structure

```text
smart-ambulance-platform/
├── apps/
│   ├── api/                     # Node.js + Express + Socket.IO Backend
│   │   ├── src/
│   │   │   ├── config/          # Prisma & environment configuration
│   │   │   ├── controllers/     # Auth, Trip, Alert, Location, Hospital, Route, Demo
│   │   │   ├── middleware/      # JWT auth and server-side role authorization guards
│   │   │   ├── routes/          # Express route declarations
│   │   │   ├── services/        # Business logic, OSRM routing, Nominatim geocoding
│   │   │   ├── sockets/         # Socket.IO event handlers and corridor evaluation
│   │   │   ├── utils/           # Geospatial Haversine, bearing, and projection math
│   │   │   └── server.ts        # Server entrypoint
│   │   └── tests/               # Jest automated tests (geospatial + integration)
│   └── web/                     # Next.js 14 App Router Frontend
│       ├── src/
│       │   ├── app/             # App router pages (/, /driver, /user, /demo, /login, /register)
│       │   ├── components/      # LeafletMap, EmergencyAlertModal, Driver & User controls
│       │   ├── lib/             # Axios API client, Socket.IO client, Web Audio chimes
│       │   └── store/           # Zustand state stores (useAuth, useTrip, useAlert)
├── packages/
│   └── shared/                  # Shared TypeScript interfaces, enums, Socket event constants
├── prisma/
│   ├── schema.prisma            # Active database schema (SQLite)
│   ├── schema.postgresql.prisma # Production PostgreSQL schema
│   └── seed.ts                  # Database seeder with demo accounts & hospitals
├── docs/
│   ├── architecture.md          # System architecture & geospatial corridor math
│   ├── api.md                   # Complete REST API documentation
│   └── socket-events.md         # Real-time Socket.IO event reference
├── .env.example                 # Environment variables template
├── package.json                 # Monorepo workspaces configuration
└── README.md
```

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js** v18+ (tested on v24.17.0)
- **npm** v9+ (tested on v11.13.0)

### 2. Install Dependencies
```bash
npm install
```

### 3. Initialize & Seed Database
```bash
npm run db:setup
```
This runs:
1. `prisma generate` (generates Prisma Client)
2. `prisma db push` (creates local SQLite database `dev.db`)
3. `ts-node prisma/seed.ts` (seeds demo driver, sample road users along corridor, and hospitals)

### 4. Run Automated Tests
```bash
npm test
```
Runs 12 unit and integration tests verifying:
- Haversine metric distance & forward bearing calculations
- Point-to-polyline orthogonal projection
- 300m forward corridor alerting & off-route exclusion
- Ambulance-passed alert expiry
- Authentication & JWT token generation
- Server-side role authorization (Normal users blocked from creating trips or alerts)
- Emergency alert deduplication & cooldown safeguards
- Trip lifecycle completion

### 5. Launch the Application
Start both backend (Port 5000) and frontend (Port 3000) concurrently:
```bash
npm run dev
```

Open your browser to:
- **Web Client:** [http://localhost:3000](http://localhost:3000)
- **API Server:** [http://localhost:5000/api/health](http://localhost:5000/api/health)

---

## 👥 Demo Accounts & Roles

| Role | Email | Password | Description |
| :--- | :--- | :--- | :--- |
| **Ambulance Driver** | `driver@ambulance.org` | `password123` | Unit: AMB-911-RESCUE |
| **Normal Road User (Ahead)** | `sarah@road.org` | `password123` | Commuter in 250m corridor |
| **Normal Road User (Further)**| `marcus@road.org` | `password123` | Delivery driver in 650m corridor |
| **Normal Road User (Off-Route)**| `elena@road.org` | `password123` | Driver on parallel street |

> [!TIP]
> **One-Click Demo Login:** The login page at [http://localhost:3000/login](http://localhost:3000/login) provides instant one-click buttons (`Demo Driver` and `Demo User`) for zero-typing evaluation.

---

## 🎬 How to Run the Demonstration Scenario

You can demonstrate the application in two ways:

### Option A: The Guided Interactive Demo Hub (Recommended for Quick Presentations)
1. Navigate to [http://localhost:3000/demo](http://localhost:3000/demo) (or click **Interactive Demo Mode** in the top bar).
2. Click **Run Full Guided Scenario**.
3. Watch the simulated ambulance advance along the corridor:
   - When distance to **Sarah Connor** drops under 300m, her alert triggers with high-urgency guidance.
   - When the ambulance overtakes Sarah, her alert clears with a *"Passed safely"* notice.
   - **Marcus Vance** receives an alert next as the ambulance approaches his location.
   - **Elena Rostova** on the parallel street remains completely unaffected, verifying the system's off-route spatial isolation.

### Option B: Dual-Window Live End-to-End Test
1. Open **Window 1** (or incognito): Log in as **Ambulance Driver** at [http://localhost:3000/driver](http://localhost:3000/driver).
2. Open **Window 2**: Log in as **Road User** at [http://localhost:3000/user](http://localhost:3000/user).
3. In Window 1 (Driver):
   - Click **Detect Current GPS Location** (or click a start location).
   - Select **Metro General Emergency Hospital**.
   - Click **Calculate Emergency Route**.
   - Click **Start Ambulance Trip**.
   - Click **SEND EMERGENCY ALERT** and confirm.
4. In Window 2 (Road User):
   - Notice the prominent **🚨 AMBULANCE APPROACHING** alert banner and modal card appear instantly with live distance and lane guidance.
   - Click **I Acknowledge (Giving Way)**.
5. In Window 1 (Driver):
   - Use the **Real-Time Movement Simulator** bar: press **Auto Drive** or click **Next Step**.
   - As the ambulance passes the road user's location, Window 2 immediately displays the **Corridor Cleared** banner.
   - Click **Complete / End Ambulance Trip**.

---

## 🌐 External Services & API Keys

| Service | Purpose | API Key Required? | Fallback Behavior |
| :--- | :--- | :---: | :--- |
| **OpenStreetMap** | Map tile rendering | No | None needed (Standard public OSM tiles) |
| **OSRM** | Road routing & polyline | No | Automatic multi-waypoint interpolation fallback if offline |
| **Nominatim** | Address geocoding | No | Local dictionary of pre-configured demo locations if offline |

---

## 🔒 Production PostgreSQL Migration

To switch from local SQLite to PostgreSQL in production:
1. Set `DATABASE_URL="postgresql://user:password@localhost:5432/ambulane?schema=public"` in your `.env`.
2. Copy `prisma/schema.postgresql.prisma` to `prisma/schema.prisma`.
3. Run `npx prisma migrate deploy` and `npm run db:seed`.
