import type {
  BookingRecord,
  HotelRecord,
  HotelRoomCategory,
  StadiumEvent,
  StadiumRecord,
  StadiumSeat,
  StadiumSection,
  TrainCoach,
  TrainSchedule,
  TrainSeat,
  TrainStation,
} from '../types/booking';

export const ASSET_PHOTOS = {
  hotelExterior: '/src/assets/images/hotel_aurelia_exterior_1797440749859.jpg',
  hotelSuite: '/src/assets/images/hotel_suite_interior_1797440749833.jpg',
  stadiumAerial: '/src/assets/images/stadium_arena_aerial_1797440750664.jpg',
  trainExterior: '/src/assets/images/train_highspeed_exterior_1797440748802.jpg',
  trainInterior: '/src/assets/images/train_coach_interior_1797440751349.jpg',
} as const;

export const SEED_HOTELS: HotelRecord[] = [
  {
    hotelId: 'HTL-AUR-01',
    name: 'The Aurelia Skyline',
    district: 'Marina Financial District',
    city: 'Metropolis Bay',
    rating: 4.9,
    reviewCount: 418,
    startingPrice: 420,
    description:
      'Cantilevered glass tower featuring private sky gardens, heated infinity deck, and panoramic harbor residences.',
    facilities: ['Skyline Infinity Pool', 'Private Helipad', 'Thermal Spa', '24h Concierge'],
    coordinates: { x: -12, y: 0, z: -10 },
    towerHeight: 24,
    accentColor: '#14b8a6',
    heroPhoto: ASSET_PHOTOS.hotelExterior,
    galleryPhotos: [ASSET_PHOTOS.hotelExterior, ASSET_PHOTOS.hotelSuite],
  },
  {
    hotelId: 'HTL-MRD-02',
    name: 'The Meridian Harbor',
    district: 'Waterfront Promenade',
    city: 'Metropolis Bay',
    rating: 4.8,
    reviewCount: 312,
    startingPrice: 340,
    description:
      'Architectural waterfront sanctuary with travertine colonnades, dusk reflecting pools, and direct yacht pier access.',
    facilities: ['Pier Lounge', 'Hydrotherapy Suite', 'Chef Counter', 'Valet EV Bay'],
    coordinates: { x: 14, y: 0, z: -12 },
    towerHeight: 19,
    accentColor: '#38bdf8',
    heroPhoto: ASSET_PHOTOS.hotelExterior,
    galleryPhotos: [ASSET_PHOTOS.hotelSuite, ASSET_PHOTOS.hotelExterior],
  },
  {
    hotelId: 'HTL-VLT-03',
    name: 'Veltrix Grand Tower',
    district: 'Central Meridian Avenue',
    city: 'Metropolis Bay',
    rating: 4.7,
    reviewCount: 289,
    startingPrice: 290,
    description:
      'Stepped obsidian high-rise overlooking Central Avenue with double-height sky ateliers and acoustic sleep chambers.',
    facilities: ['Acoustic Suites', 'Observatory Bar', 'Fitness Lab', 'Express Check-in'],
    coordinates: { x: -14, y: 0, z: 12 },
    towerHeight: 21,
    accentColor: '#0ea5e9',
    heroPhoto: ASSET_PHOTOS.hotelSuite,
    galleryPhotos: [ASSET_PHOTOS.hotelSuite, ASSET_PHOTOS.hotelExterior],
  },
  {
    hotelId: 'HTL-SOL-04',
    name: 'Solstice Pavilion',
    district: 'Botanical Quarter',
    city: 'Metropolis Bay',
    rating: 4.9,
    reviewCount: 196,
    startingPrice: 385,
    description:
      'Biophilic urban retreat framed by terraced cypress groves, cedar louvers, and serene twilight courtyard lounges.',
    facilities: ['Botanical Atrium', 'Rooftop Conservatory', 'Artisan Tea Salon', 'Chauffeur'],
    coordinates: { x: 13, y: 0, z: 11 },
    towerHeight: 17,
    accentColor: '#2dd4bf',
    heroPhoto: ASSET_PHOTOS.hotelExterior,
    galleryPhotos: [ASSET_PHOTOS.hotelExterior, ASSET_PHOTOS.hotelSuite],
  },
];

export const SEED_HOTEL_ROOMS: HotelRoomCategory[] = [
  {
    roomId: 'RM-AUR-KING',
    hotelId: 'HTL-AUR-01',
    name: 'Panoramic Harbor King',
    bedType: '1 King Bed',
    maxGuests: 2,
    sizeSqm: 54,
    nightlyRate: 420,
    totalUnits: 6,
    availableUnits: 4,
    amenities: ['Floor-to-Ceiling Glass', 'Rain Shower', 'Espresso Atelier'],
    photoUrl: ASSET_PHOTOS.hotelSuite,
  },
  {
    roomId: 'RM-AUR-SUITE',
    hotelId: 'HTL-AUR-01',
    name: 'Sky Corner Suite',
    bedType: '1 King Bed + Lounge',
    maxGuests: 3,
    sizeSqm: 82,
    nightlyRate: 640,
    totalUnits: 4,
    availableUnits: 3,
    amenities: ['270-Degree Skyline View', 'Deep Soaking Tub', 'Private Bar'],
    photoUrl: ASSET_PHOTOS.hotelSuite,
  },
  {
    roomId: 'RM-AUR-PENT',
    hotelId: 'HTL-AUR-01',
    name: 'Obsidian Penthouse',
    bedType: '2 King Beds',
    maxGuests: 4,
    sizeSqm: 145,
    nightlyRate: 1150,
    totalUnits: 2,
    availableUnits: 1,
    amenities: ['Private Terrace', 'Dedicated Butler', 'Dining Salon'],
    photoUrl: ASSET_PHOTOS.hotelSuite,
  },
  {
    roomId: 'RM-MRD-DLX',
    hotelId: 'HTL-MRD-02',
    name: 'Harbor Deluxe King',
    bedType: '1 King Bed',
    maxGuests: 2,
    sizeSqm: 48,
    nightlyRate: 340,
    totalUnits: 8,
    availableUnits: 5,
    amenities: ['Waterfront Balcony', 'Travertine Bath', 'Smart Lighting'],
    photoUrl: ASSET_PHOTOS.hotelSuite,
  },
  {
    roomId: 'RM-MRD-EXEC',
    hotelId: 'HTL-MRD-02',
    name: 'Executive Terrace Suite',
    bedType: '1 King Bed + Study',
    maxGuests: 4,
    sizeSqm: 76,
    nightlyRate: 520,
    totalUnits: 4,
    availableUnits: 2,
    amenities: ['Private Sun Deck', 'Lounge Access', 'Acoustic Glass'],
    photoUrl: ASSET_PHOTOS.hotelSuite,
  },
  {
    roomId: 'RM-VLT-URB',
    hotelId: 'HTL-VLT-03',
    name: 'Urban Meridian King',
    bedType: '1 Queen Bed',
    maxGuests: 2,
    sizeSqm: 42,
    nightlyRate: 290,
    totalUnits: 10,
    availableUnits: 7,
    amenities: ['City Boulevard View', 'Workspace Desk', 'Fast Fiber'],
    photoUrl: ASSET_PHOTOS.hotelSuite,
  },
  {
    roomId: 'RM-VLT-LOFT',
    hotelId: 'HTL-VLT-03',
    name: 'Glass Mezzanine Loft',
    bedType: '1 King Bed + Sofa Bed',
    maxGuests: 4,
    sizeSqm: 70,
    nightlyRate: 460,
    totalUnits: 5,
    availableUnits: 3,
    amenities: ['Double-Height Windows', 'Curated Minibar', 'Walk-in Closet'],
    photoUrl: ASSET_PHOTOS.hotelSuite,
  },
  {
    roomId: 'RM-SOL-ATELIER',
    hotelId: 'HTL-SOL-04',
    name: 'Garden Atelier Suite',
    bedType: '1 King Bed',
    maxGuests: 2,
    sizeSqm: 58,
    nightlyRate: 385,
    totalUnits: 6,
    availableUnits: 4,
    amenities: ['Cypress Terrace', 'Cedar Bath', 'Tea Ceremony Kit'],
    photoUrl: ASSET_PHOTOS.hotelSuite,
  },
  {
    roomId: 'RM-SOL-CROWN',
    hotelId: 'HTL-SOL-04',
    name: 'Crown Sanctuary Residence',
    bedType: '2 Queen Beds',
    maxGuests: 4,
    sizeSqm: 110,
    nightlyRate: 780,
    totalUnits: 3,
    availableUnits: 2,
    amenities: ['Private Conservatory', 'Wellness Steam Room', 'Chauffeur Transfer'],
    photoUrl: ASSET_PHOTOS.hotelSuite,
  },
];

export const SEED_STADIUM: StadiumRecord = {
  stadiumId: 'STD-NVA-01',
  name: 'Nova Horizon Arena',
  city: 'Metropolis Bay',
  capacity: 62000,
  surface: 'Hybrid Championship Turf',
  description:
    'Cantilevered diagrid stadium featuring 360-degree LED ribbon acoustics, pitch-side club suites, and unobstructed bowl sightlines.',
  heroPhoto: ASSET_PHOTOS.stadiumAerial,
};

export const SEED_STADIUM_EVENTS: StadiumEvent[] = [
  {
    eventId: 'EVT-UCL-01',
    stadiumId: 'STD-NVA-01',
    title: 'Metropolis FC vs. Real Solaris — Quarterfinal',
    category: 'Continental Football',
    date: '2026-12-22',
    kickoffTime: '20:45',
    homeTeam: 'Metropolis FC',
    awayTeam: 'Real Solaris',
    basePrice: 95,
    status: 'on-sale',
  },
  {
    eventId: 'EVT-SYN-02',
    stadiumId: 'STD-NVA-01',
    title: 'Horizon Philharmonic & Electronic Gala',
    category: 'Live Concert',
    date: '2026-12-27',
    kickoffTime: '19:30',
    homeTeam: 'Horizon Orchestra',
    awayTeam: 'Special Guest Ensemble',
    basePrice: 115,
    status: 'limited',
  },
  {
    eventId: 'EVT-RBY-03',
    stadiumId: 'STD-NVA-01',
    title: 'Pacific Nations Super Clash',
    category: 'Championship Final',
    date: '2027-01-04',
    kickoffTime: '18:00',
    homeTeam: 'Northern Lions',
    awayTeam: 'Southern Titans',
    basePrice: 85,
    status: 'on-sale',
  },
];

export const SEED_STADIUM_SECTIONS: StadiumSection[] = [
  {
    sectionId: 'SEC-E1',
    stadiumId: 'STD-NVA-01',
    name: 'East VIP Club',
    tier: 'Club Level',
    side: 'east',
    priceMultiplier: 1.85,
    rows: 4,
    seatsPerRow: 8,
    cameraPosition: [14, 11, 0],
    cameraTarget: [21, 5, 0],
    position3D: [21, 4.2, 0],
    rotationY: -Math.PI / 2,
  },
  {
    sectionId: 'SEC-W1',
    stadiumId: 'STD-NVA-01',
    name: 'West Grandstand Lower',
    tier: 'Lower Bowl',
    side: 'west',
    priceMultiplier: 1.45,
    rows: 4,
    seatsPerRow: 8,
    cameraPosition: [-14, 11, 0],
    cameraTarget: [-21, 4.5, 0],
    position3D: [-21, 4.2, 0],
    rotationY: Math.PI / 2,
  },
  {
    sectionId: 'SEC-N1',
    stadiumId: 'STD-NVA-01',
    name: 'North Goal Terrace',
    tier: 'Lower Bowl',
    side: 'north',
    priceMultiplier: 1.0,
    rows: 4,
    seatsPerRow: 8,
    cameraPosition: [0, 11, -17],
    cameraTarget: [0, 4.5, -26],
    position3D: [0, 4.2, -26],
    rotationY: 0,
  },
  {
    sectionId: 'SEC-S1',
    stadiumId: 'STD-NVA-01',
    name: 'South Supporter Bowl',
    tier: 'Lower Bowl',
    side: 'south',
    priceMultiplier: 1.05,
    rows: 4,
    seatsPerRow: 8,
    cameraPosition: [0, 11, 17],
    cameraTarget: [0, 4.5, 26],
    position3D: [0, 4.2, 26],
    rotationY: Math.PI,
  },
  {
    sectionId: 'SEC-E2',
    stadiumId: 'STD-NVA-01',
    name: 'East Panorama Upper',
    tier: 'Upper Tier',
    side: 'east',
    priceMultiplier: 0.85,
    rows: 4,
    seatsPerRow: 8,
    cameraPosition: [16, 17, 0],
    cameraTarget: [27, 9.5, 0],
    position3D: [27, 9.2, 0],
    rotationY: -Math.PI / 2,
  },
  {
    sectionId: 'SEC-W2',
    stadiumId: 'STD-NVA-01',
    name: 'West Skydeck Upper',
    tier: 'Upper Tier',
    side: 'west',
    priceMultiplier: 0.85,
    rows: 4,
    seatsPerRow: 8,
    cameraPosition: [-16, 17, 0],
    cameraTarget: [-27, 9.5, 0],
    position3D: [-27, 9.2, 0],
    rotationY: Math.PI / 2,
  },
];

function deterministicHash(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function buildInitialStadiumSeats(): StadiumSeat[] {
  const seats: StadiumSeat[] = [];
  const rowLabels = ['A', 'B', 'C', 'D'];

  for (const event of SEED_STADIUM_EVENTS) {
    for (const section of SEED_STADIUM_SECTIONS) {
      const price = Math.round(event.basePrice * section.priceMultiplier);
      for (let r = 0; r < section.rows; r += 1) {
        const rowLabel = rowLabels[r] ?? `R${r + 1}`;
        for (let s = 1; s <= section.seatsPerRow; s += 1) {
          const seatId = `${section.sectionId}-${rowLabel}${String(s).padStart(2, '0')}`;
          const h = deterministicHash(`${event.eventId}:${seatId}`) % 10;
          let status: 'available' | 'reserved' | 'sold' = 'available';
          if (h === 0 || h === 1) status = 'sold';
          else if (h === 2) status = 'reserved';
          seats.push({
            seatId,
            eventId: event.eventId,
            sectionId: section.sectionId,
            rowLabel,
            seatNumber: s,
            price,
            status,
          });
        }
      }
    }
  }
  return seats;
}

export const SEED_TRAIN_STATIONS: TrainStation[] = [
  { stationId: 'STN-MET', code: 'MTR', name: 'Metropolis Central', city: 'Metropolis Bay' },
  { stationId: 'STN-HRB', code: 'HBR', name: 'Harbor Union Terminal', city: 'Port Aurelia' },
  { stationId: 'STN-ALP', code: 'ALP', name: 'Alpine Crest Junction', city: 'Crestview' },
  { stationId: 'STN-CAP', code: 'CAP', name: 'Capital Grand Station', city: 'New Meridian' },
];

export const SEED_TRAIN_SCHEDULES: TrainSchedule[] = [
  {
    scheduleId: 'SCH-NX101',
    trainId: 'TRN-NX1',
    trainName: 'Nexora Bullet 101',
    trainCode: 'NX-101',
    departureStationId: 'STN-MET',
    arrivalStationId: 'STN-CAP',
    departureDate: '2026-12-20',
    departureTime: '08:15',
    arrivalTime: '10:35',
    durationMinutes: 140,
    baseFare: 128,
    status: 'on-time',
  },
  {
    scheduleId: 'SCH-NX204',
    trainId: 'TRN-NX2',
    trainName: 'Meridian Express 204',
    trainCode: 'NX-204',
    departureStationId: 'STN-MET',
    arrivalStationId: 'STN-CAP',
    departureDate: '2026-12-20',
    departureTime: '12:40',
    arrivalTime: '15:05',
    durationMinutes: 145,
    baseFare: 142,
    status: 'on-time',
  },
  {
    scheduleId: 'SCH-NX308',
    trainId: 'TRN-NX3',
    trainName: 'Coastal Arrow 308',
    trainCode: 'NX-308',
    departureStationId: 'STN-MET',
    arrivalStationId: 'STN-HRB',
    departureDate: '2026-12-20',
    departureTime: '16:20',
    arrivalTime: '17:50',
    durationMinutes: 90,
    baseFare: 94,
    status: 'boarding',
  },
  {
    scheduleId: 'SCH-NX412',
    trainId: 'TRN-NX4',
    trainName: 'Alpine Panorama 412',
    trainCode: 'NX-412',
    departureStationId: 'STN-HRB',
    arrivalStationId: 'STN-ALP',
    departureDate: '2026-12-20',
    departureTime: '18:30',
    arrivalTime: '20:45',
    durationMinutes: 135,
    baseFare: 118,
    status: 'on-time',
  },
];

export const SEED_TRAIN_COACHES: TrainCoach[] = [
  {
    coachId: 'C1',
    trainId: 'TRN-SHARED',
    coachNumber: 1,
    name: 'Coach 1 — First Suite',
    cabinClass: 'First Suite',
    priceMultiplier: 1.75,
    rows: 6,
    columns: ['A', 'B', 'C', 'D'],
  },
  {
    coachId: 'C2',
    trainId: 'TRN-SHARED',
    coachNumber: 2,
    name: 'Coach 2 — Business Quiet',
    cabinClass: 'Business Quiet',
    priceMultiplier: 1.35,
    rows: 6,
    columns: ['A', 'B', 'C', 'D'],
  },
  {
    coachId: 'C3',
    trainId: 'TRN-SHARED',
    coachNumber: 3,
    name: 'Coach 3 — Panorama Standard',
    cabinClass: 'Panorama Standard',
    priceMultiplier: 1.0,
    rows: 6,
    columns: ['A', 'B', 'C', 'D'],
  },
  {
    coachId: 'C4',
    trainId: 'TRN-SHARED',
    coachNumber: 4,
    name: 'Coach 4 — Economy Lounge',
    cabinClass: 'Economy Lounge',
    priceMultiplier: 0.85,
    rows: 6,
    columns: ['A', 'B', 'C', 'D'],
  },
];

export function buildInitialTrainSeats(): TrainSeat[] {
  const seats: TrainSeat[] = [];
  for (const schedule of SEED_TRAIN_SCHEDULES) {
    for (const coach of SEED_TRAIN_COACHES) {
      const price = Math.round(schedule.baseFare * coach.priceMultiplier);
      for (let r = 1; r <= coach.rows; r += 1) {
        for (const col of coach.columns) {
          const seatCode = `${r}${col}`;
          const seatId = `${coach.coachId}-${seatCode}`;
          const h = deterministicHash(`${schedule.scheduleId}:${seatId}`) % 11;
          let status: 'available' | 'reserved' | 'sold' = 'available';
          if (h === 0 || h === 1) status = 'sold';
          else if (h === 2) status = 'reserved';
          seats.push({
            seatId,
            scheduleId: schedule.scheduleId,
            coachId: coach.coachId,
            seatCode,
            rowNumber: r,
            column: col,
            isWindow: col === 'A' || col === 'D',
            price,
            status,
          });
        }
      }
    }
  }
  return seats;
}

export const SEED_DEMO_BOOKINGS: BookingRecord[] = [
  {
    bookingId: 'BK-DEMO-1001',
    bookingReference: 'NX-HTL-261216-DEMO',
    module: 'hotel',
    status: 'confirmed',
    customer: {
      fullName: 'Ariana Lindqvist',
      email: 'ariana@nexora.demo',
      phone: '+1 415 555 0142',
      specialRequests: 'High floor corner view',
    },
    title: 'The Aurelia Skyline — Panoramic Harbor King',
    subtitle: 'Marina Financial District · 2 nights · 2 guests',
    dateLabel: '2026-12-20 → 2026-12-22',
    itemsSummary: ['Panoramic Harbor King (1 Room)', '2 Nights @ $420/night'],
    hotelId: 'HTL-AUR-01',
    roomId: 'RM-AUR-KING',
    checkIn: '2026-12-20',
    checkOut: '2026-12-22',
    guests: 2,
    subtotal: 840,
    serviceFee: 67,
    totalAmount: 907,
    paymentMode: 'demo-simulation',
    createdAt: '2026-12-16T08:30:00.000Z',
    updatedAt: '2026-12-16T08:30:00.000Z',
  },
];
