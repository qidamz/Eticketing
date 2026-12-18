# NEXORA 3D BOOKING — API Reference

All frontend requests target `/api/gas` (handled locally by `server.ts` and in production by `api/gas.ts` on Vercel), which keeps `GAS_WEBAPP_URL` and `GAS_API_TOKEN` private on the server.

## Response Envelope

```json
{
  "ok": true,
  "source": "google-apps-script",
  "timestamp": "2026-12-16T10:00:00.000Z",
  "data": {}
}
```

---

## GET Endpoints

### 1. Health Check
`GET /api/gas?action=health`

### 2. Hotel Catalog
`GET /api/gas?action=hotels`
Returns `hotels[]` and `rooms[]`.

### 3. Room Availability
`GET /api/gas?action=hotelAvailability&hotelId=HTL-AUR-01&checkIn=2026-12-20&checkOut=2026-12-23&guests=2`
Returns `hotel`, `nights`, and `rooms[]` with `fitsGuests` and `estimatedPricing`.

### 4. Stadium Events
`GET /api/gas?action=stadiumEvents`
Returns `stadium`, `events[]`, and `sections[]`.

### 5. Stadium Seat Map
`GET /api/gas?action=stadiumSeats&eventId=EVT-UCL-01&sectionId=SEC-E1`
Returns `seats[]` with `status` (`available` | `reserved` | `sold`).

### 6. Train Schedules
`GET /api/gas?action=trainSchedules&departureStationId=STN-MET&arrivalStationId=STN-CAP&departureDate=2026-12-20`
Returns `stations[]`, `schedules[]`, and `coaches[]`.

### 7. Train Coach Seat Map
`GET /api/gas?action=trainSeats&scheduleId=SCH-NX101&coachId=C1`
Returns `schedule`, `coaches[]`, and `seats[]`.

### 8. Booking Detail & History
- `GET /api/gas?action=bookingDetail&bookingReference=NX-HTL-261216-DEMO`
- `GET /api/gas?action=bookingHistory&email=elena@nexora.demo` (email optional)

---

## POST Endpoints

### 1. Create Booking
`POST /api/gas`

```json
{
  "action": "createBooking",
  "module": "stadium",
  "eventId": "EVT-UCL-01",
  "sectionId": "SEC-E1",
  "seatIds": ["SEC-E1-A01", "SEC-E1-A02"],
  "customer": {
    "fullName": "Elena Vance",
    "email": "elena@nexora.demo",
    "phone": "+1 415 555 0199"
  }
}
```

- Acquires `LockService.getScriptLock()` inside `gas/Code.gs`.
- Validates dates, guest counts, and email/phone fields.
- Rechecks room/seat availability and rejects duplicate or unavailable seats.
- Writes booking, simulated payment, transaction, and activity log rows.

### 2. Cancel Booking
`POST /api/gas`

```json
{
  "action": "cancelBooking",
  "bookingReference": "NX-STD-261216-ABCD"
}
```

- Marks the booking `cancelled` and restores room inventory or resets seats back to `available`.
