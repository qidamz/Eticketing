# NEXORA 3D BOOKING — Google Sheets Database Schema

Google Sheets serves as the sole application database via `gas/SetupSheets.gs` and `gas/Code.gs`.

> **Important Concurrency Note**: Google Sheets + Apps Script is intended for demo and low-volume prototype traffic. Critical write operations (`createBooking`, `cancelBooking`) acquire `LockService.getScriptLock()`, which serializes concurrent requests up to a ~15–30s script timeout. It is not designed for high-throughput production ticketing inventory.

---

## 23-Table Logical Schema

| # | Sheet Name | Primary Key | Purpose |
|---|---|---|---|
| 01 | `CONFIG` | `key` | Global platform settings (`SERVICE_FEE_RATE`, `PAYMENT_MODE`) |
| 02 | `USERS` | `user_id` | Demo customer directory |
| 03 | `HOTELS` | `hotel_id` | Hotel towers, districts, ratings, 3D city coordinates |
| 04 | `HOTEL_PHOTOS` | `photo_id` | Exterior & suite photography per `hotel_id` |
| 05 | `HOTEL_ROOMS` | `room_id` | Room categories, bed types, capacities, rates, `available_units` |
| 06 | `HOTEL_AVAILABILITY` | `availability_id` | Per-date availability overrides per `room_id` |
| 07 | `HOTEL_BOOKINGS` | `booking_id` | Confirmed/cancelled hotel reservations + JSON payload |
| 08 | `STADIUMS` | `stadium_id` | Arena metadata (`STD-NVA-01` Nova Horizon Arena) |
| 09 | `EVENTS` | `event_id` | Scheduled matches & concerts (`base_price`, kickoff time) |
| 10 | `STADIUM_SECTIONS` | `section_id` | Bowl sections, tiers, price multipliers, 3D camera vectors |
| 11 | `STADIUM_SEATS` | `seat_id` | Individual seat inventory per `event_id` + `section_id` |
| 12 | `STADIUM_BOOKINGS` | `booking_id` | Confirmed/cancelled stadium ticket bookings |
| 13 | `STATIONS` | `station_id` | Rail terminals (`MTR`, `HBR`, `ALP`, `CAP`) |
| 14 | `TRAINS` | `train_id` | High-speed train rolling stock registry |
| 15 | `TRAIN_SCHEDULES` | `schedule_id` | Departures, arrivals, durations, and base fares |
| 16 | `TRAIN_COACHES` | `coach_id` | Cabin classes (`First Suite`, `Business Quiet`, `Panorama`, `Economy`) |
| 17 | `TRAIN_SEATS` | `seat_id` | Individual coach seats per `schedule_id` + `coach_id` |
| 18 | `TRAIN_BOOKINGS` | `booking_id` | Confirmed/cancelled rail bookings |
| 19 | `PAYMENTS` | `payment_id` | Simulated demo payment authorization ledger |
| 20 | `BOOKING_TRANSACTIONS` | `tx_id` | Financial & status transition audit entries |
| 21 | `ACTIVITY_LOG` | `log_id` | Operational event trail (`CREATE_BOOKING`, `CANCEL_BOOKING`) |
| 22 | `API_SETTINGS` | `setting_key` | Proxy & GAS script tuning parameters |
| 23 | `DEMO_DATA` | `dataset_id` | Seed dataset version tracking |

---

## Safe Initialization Rules (`gas/SetupSheets.gs`)

`setupNexoraSheets()` inspects existing sheets before creating any tab or appending seed rows:
- Existing populated sheets are **never** renamed or overwritten.
- Missing sheets are created with their exact column headers.
- Empty tables (`getLastRow() <= 1`) receive deterministic demo rows.
