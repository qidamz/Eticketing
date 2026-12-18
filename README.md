# NEXORA 3D BOOKING

An immersive, multi-service 3D booking platform for **Hotels**, **Stadium Arenas**, and **High-Speed Rail**, built with React, Vite, TypeScript, Three.js, React Three Fiber, Drei, Framer Motion, and a Google Apps Script + Google Sheets backend architecture.

---

## Core Modules

1. **Hotel Booking (3D City Skyline)**
   - Explore a dense multi-block 3D metropolitan skyline with day, dusk, and night atmosphere controls, animated avenue traffic, street lamps, and urban landscaping.
   - Click any illuminated hotel tower to inspect room categories, guest capacities, facilities, and live room availability, then complete a simulated demo reservation.
2. **Stadium Ticket Booking (3D Nova Horizon Arena)**
   - Orbit an architectural stadium with cantilevered roof trusses, floodlight pylons, striped turf pitch, and LED perimeter ribbons.
   - Click any seating section to smoothly zoom the camera into individual 3D selectable seats (`Available`, `Selected`, `Reserved`, `Sold`), pick multiple available seats, and confirm a booking reference.
3. **High-Speed Rail Booking (3D Railway & Coach Interior)**
   - Watch an aerodynamic express train glide across an elevated coastal railway corridor, select a coach, and enter the **3D Coach Interior** with panoramic windows, overhead luggage racks, warm LED strips, and individual clickable passenger seats.

---

## Tech Stack

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, Three.js, `@react-three/fiber`, `@react-three/drei`, Framer Motion, Lucide React
- **API Proxy**: Express dev/preview server (`server.ts`) and Vercel Serverless Function (`api/gas.ts`)
- **Backend & Database**: Google Apps Script Web App (`gas/Code.gs`) + 23-table Google Sheets workbook (`gas/SetupSheets.gs`)

---

## Quick Start (Local Development)

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

By default, when `GAS_WEBAPP_URL` is empty in `.env`, the Express server runs a stateful **Local GAS Emulator** (`src/services/gasEmulator.ts`) mirroring all 23 Google Sheets tables and booking mutations so every booking, seat lock, and cancellation works immediately out of the box.

To connect a live Google Sheets workbook, follow [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) and set `GAS_WEBAPP_URL` in `.env` (for local) or Vercel Environment Variables (for production).

---

## Build & Tests

```bash
# Run pure logic and booking lifecycle unit tests
npx --yes tsx --test src/utils/bookingLogic.test.ts src/services/gasEmulator.test.ts

# Type-check
npm run lint

# Production build
npm run build
```

---

## Documentation

- [Database Schema (23 Google Sheets Tables)](docs/DATABASE_SCHEMA.md)
- [API Reference (`/api/gas` & `gas/Code.gs`)](docs/API_DOCS.md)
- [Google Apps Script & Vercel Deployment Guide](docs/DEPLOYMENT.md)
- [3D Asset & GLTF Replacement Manifest](docs/ASSET_MANIFEST.md)

---

## Prototype Disclaimer

- **Payments**: Checkout uses a clearly labeled **Demo Simulation** flow. Never enter real payment card credentials.
- **Concurrency**: Google Sheets + Apps Script (`LockService`) is intended for prototype and low-volume demo use, not high-concurrency production inventory transactions.
