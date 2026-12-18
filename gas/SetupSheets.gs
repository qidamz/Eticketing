/**
 * NEXORA 3D BOOKING — 23-Table Google Sheets Schema Initializer
 *
 * Safely inspects existing sheets before creating missing tabs or seeding demo rows.
 * Never silently renames or overwrites existing populated sheets.
 */

var NEXORA_SCHEMA = {
  CONFIG: ['key', 'value', 'description'],
  USERS: ['user_id', 'full_name', 'email', 'phone', 'created_at'],
  HOTELS: [
    'hotel_id', 'name', 'district', 'city', 'rating', 'review_count',
    'starting_price', 'description', 'facilities', 'coord_x', 'coord_y', 'coord_z',
    'tower_height', 'accent_color'
  ],
  HOTEL_PHOTOS: ['photo_id', 'hotel_id', 'photo_url', 'caption', 'is_primary'],
  HOTEL_ROOMS: [
    'room_id', 'hotel_id', 'name', 'bed_type', 'max_guests', 'size_sqm',
    'nightly_rate', 'total_units', 'available_units', 'amenities', 'photo_url'
  ],
  HOTEL_AVAILABILITY: ['availability_id', 'room_id', 'date', 'available_units'],
  HOTEL_BOOKINGS: [
    'booking_id', 'booking_reference', 'status', 'customer_name',
    'customer_email', 'customer_phone', 'payload_json', 'total_amount', 'created_at'
  ],
  STADIUMS: ['stadium_id', 'name', 'city', 'capacity', 'surface', 'description', 'hero_photo'],
  EVENTS: [
    'event_id', 'stadium_id', 'title', 'category', 'event_date',
    'kickoff_time', 'home_team', 'away_team', 'base_price', 'status'
  ],
  STADIUM_SECTIONS: [
    'section_id', 'stadium_id', 'name', 'tier', 'side', 'price_multiplier',
    'rows', 'seats_per_row', 'camera_position', 'camera_target', 'position_3d', 'rotation_y'
  ],
  STADIUM_SEATS: ['seat_id', 'event_id', 'section_id', 'row_label', 'seat_number', 'price', 'status'],
  STADIUM_BOOKINGS: [
    'booking_id', 'booking_reference', 'status', 'customer_name',
    'customer_email', 'customer_phone', 'payload_json', 'total_amount', 'created_at'
  ],
  STATIONS: ['station_id', 'code', 'name', 'city'],
  TRAINS: ['train_id', 'train_name', 'train_code', 'max_speed_kmh'],
  TRAIN_SCHEDULES: [
    'schedule_id', 'train_id', 'train_name', 'train_code', 'departure_station_id',
    'arrival_station_id', 'departure_date', 'departure_time', 'arrival_time',
    'duration_minutes', 'base_fare', 'status'
  ],
  TRAIN_COACHES: [
    'coach_id', 'train_id', 'coach_number', 'name', 'cabin_class',
    'price_multiplier', 'rows', 'columns'
  ],
  TRAIN_SEATS: [
    'seat_id', 'schedule_id', 'coach_id', 'seat_code', 'row_number',
    'column', 'is_window', 'price', 'status'
  ],
  TRAIN_BOOKINGS: [
    'booking_id', 'booking_reference', 'status', 'customer_name',
    'customer_email', 'customer_phone', 'payload_json', 'total_amount', 'created_at'
  ],
  PAYMENTS: ['payment_id', 'booking_reference', 'mode', 'amount', 'status', 'created_at'],
  BOOKING_TRANSACTIONS: ['tx_id', 'booking_reference', 'module', 'action', 'amount', 'created_at'],
  ACTIVITY_LOG: ['log_id', 'action', 'reference_id', 'detail', 'created_at'],
  API_SETTINGS: ['setting_key', 'setting_value', 'notes'],
  DEMO_DATA: ['dataset_id', 'version', 'seeded_at', 'notes']
};

function setupNexoraSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetNames = Object.keys(NEXORA_SCHEMA);

  for (var i = 0; i < sheetNames.length; i++) {
    var name = sheetNames[i];
    var headers = NEXORA_SCHEMA[name];
    var sheet = ss.getSheetByName(name);

    if (!sheet) {
      sheet = ss.insertSheet(name);
      sheet.appendRow(headers);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    } else if (sheet.getLastRow() === 0) {
      sheet.appendRow(headers);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    }
  }

  seedIfEmpty_(ss, 'CONFIG', [
    ['PLATFORM_NAME', 'NEXORA 3D BOOKING', 'Platform identifier'],
    ['SERVICE_FEE_RATE', '0.08', '8% demo service fee'],
    ['PAYMENT_MODE', 'demo-simulation', 'Never process live cards']
  ]);

  seedIfEmpty_(ss, 'HOTELS', [
    ['HTL-AUR-01', 'The Aurelia Skyline', 'Marina Financial District', 'Metropolis Bay', 4.9, 418, 420, 'Cantilevered glass tower featuring private sky gardens and panoramic harbor residences.', 'Skyline Infinity Pool|Private Helipad|Thermal Spa|24h Concierge', -12, 0, -10, 24, '#14b8a6'],
    ['HTL-MRD-02', 'The Meridian Harbor', 'Waterfront Promenade', 'Metropolis Bay', 4.8, 312, 340, 'Architectural waterfront sanctuary with travertine colonnades and dusk reflecting pools.', 'Pier Lounge|Hydrotherapy Suite|Chef Counter|Valet EV Bay', 14, 0, -12, 19, '#38bdf8'],
    ['HTL-VLT-03', 'Veltrix Grand Tower', 'Central Meridian Avenue', 'Metropolis Bay', 4.7, 289, 290, 'Stepped obsidian high-rise overlooking Central Avenue with acoustic sleep chambers.', 'Acoustic Suites|Observatory Bar|Fitness Lab|Express Check-in', -14, 0, 12, 21, '#0ea5e9'],
    ['HTL-SOL-04', 'Solstice Pavilion', 'Botanical Quarter', 'Metropolis Bay', 4.9, 196, 385, 'Biophilic urban retreat framed by terraced cypress groves and cedar louvers.', 'Botanical Atrium|Rooftop Conservatory|Artisan Tea Salon|Chauffeur', 13, 0, 11, 17, '#2dd4bf']
  ]);

  seedIfEmpty_(ss, 'HOTEL_ROOMS', [
    ['RM-AUR-KING', 'HTL-AUR-01', 'Panoramic Harbor King', '1 King Bed', 2, 54, 420, 6, 4, 'Floor-to-Ceiling Glass|Rain Shower|Espresso Atelier', ''],
    ['RM-AUR-SUITE', 'HTL-AUR-01', 'Sky Corner Suite', '1 King Bed + Lounge', 3, 82, 640, 4, 3, '270-Degree Skyline View|Deep Soaking Tub|Private Bar', ''],
    ['RM-AUR-PENT', 'HTL-AUR-01', 'Obsidian Penthouse', '2 King Beds', 4, 145, 1150, 2, 1, 'Private Terrace|Dedicated Butler|Dining Salon', ''],
    ['RM-MRD-DLX', 'HTL-MRD-02', 'Harbor Deluxe King', '1 King Bed', 2, 48, 340, 8, 5, 'Waterfront Balcony|Travertine Bath|Smart Lighting', ''],
    ['RM-VLT-URB', 'HTL-VLT-03', 'Urban Meridian King', '1 Queen Bed', 2, 42, 290, 10, 7, 'City Boulevard View|Workspace Desk|Fast Fiber', ''],
    ['RM-SOL-ATELIER', 'HTL-SOL-04', 'Garden Atelier Suite', '1 King Bed', 2, 58, 385, 6, 4, 'Cypress Terrace|Cedar Bath|Tea Ceremony Kit', '']
  ]);

  seedIfEmpty_(ss, 'STADIUMS', [
    ['STD-NVA-01', 'Nova Horizon Arena', 'Metropolis Bay', 62000, 'Hybrid Championship Turf', 'Cantilevered diagrid stadium with 360-degree LED ribbon acoustics.', '']
  ]);

  seedIfEmpty_(ss, 'EVENTS', [
    ['EVT-UCL-01', 'STD-NVA-01', 'Metropolis FC vs. Real Solaris — Quarterfinal', 'Continental Football', '2026-12-22', '20:45', 'Metropolis FC', 'Real Solaris', 95, 'on-sale'],
    ['EVT-SYN-02', 'STD-NVA-01', 'Horizon Philharmonic & Electronic Gala', 'Live Concert', '2026-12-27', '19:30', 'Horizon Orchestra', 'Special Guest Ensemble', 115, 'limited']
  ]);

  seedIfEmpty_(ss, 'STATIONS', [
    ['STN-MET', 'MTR', 'Metropolis Central', 'Metropolis Bay'],
    ['STN-HRB', 'HBR', 'Harbor Union Terminal', 'Port Aurelia'],
    ['STN-ALP', 'ALP', 'Alpine Crest Junction', 'Crestview'],
    ['STN-CAP', 'CAP', 'Capital Grand Station', 'New Meridian']
  ]);

  seedIfEmpty_(ss, 'TRAIN_SCHEDULES', [
    ['SCH-NX101', 'TRN-NX1', 'Nexora Bullet 101', 'NX-101', 'STN-MET', 'STN-CAP', '2026-12-20', '08:15', '10:35', 140, 128, 'on-time'],
    ['SCH-NX204', 'TRN-NX2', 'Meridian Express 204', 'NX-204', 'STN-MET', 'STN-CAP', '2026-12-20', '12:40', '15:05', 145, 142, 'on-time']
  ]);

  seedIfEmpty_(ss, 'TRAIN_COACHES', [
    ['C1', 'TRN-SHARED', 1, 'Coach 1 — First Suite', 'First Suite', 1.75, 6, 'A,B,C,D'],
    ['C2', 'TRN-SHARED', 2, 'Coach 2 — Business Quiet', 'Business Quiet', 1.35, 6, 'A,B,C,D'],
    ['C3', 'TRN-SHARED', 3, 'Coach 3 — Panorama Standard', 'Panorama Standard', 1.0, 6, 'A,B,C,D'],
    ['C4', 'TRN-SHARED', 4, 'Coach 4 — Economy Lounge', 'Economy Lounge', 0.85, 6, 'A,B,C,D']
  ]);

  seedIfEmpty_(ss, 'DEMO_DATA', [
    ['NEXORA-V1', '1.0.0', new Date().toISOString(), 'Initialized 23-table NEXORA schema']
  ]);
}

function seedIfEmpty_(ss, sheetName, rows) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() > 1) return;
  for (var i = 0; i < rows.length; i++) {
    sheet.appendRow(rows[i]);
  }
}
