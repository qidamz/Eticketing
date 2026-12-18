export type BookingModule = 'hotel' | 'stadium' | 'train';

export type SeatStatus = 'available' | 'selected' | 'reserved' | 'sold';

export type AtmosphereMode = 'day' | 'dusk' | 'night';

export interface HotelRecord {
  hotelId: string;
  name: string;
  district: string;
  city: string;
  rating: number;
  reviewCount: number;
  startingPrice: number;
  description: string;
  facilities: string[];
  coordinates: { x: number; y: number; z: number };
  towerHeight: number;
  accentColor: string;
  heroPhoto: string;
  galleryPhotos: string[];
}

export interface HotelRoomCategory {
  roomId: string;
  hotelId: string;
  name: string;
  bedType: string;
  maxGuests: number;
  sizeSqm: number;
  nightlyRate: number;
  totalUnits: number;
  availableUnits: number;
  amenities: string[];
  photoUrl: string;
}

export interface StadiumRecord {
  stadiumId: string;
  name: string;
  city: string;
  capacity: number;
  surface: string;
  description: string;
  heroPhoto: string;
}

export interface StadiumEvent {
  eventId: string;
  stadiumId: string;
  title: string;
  category: string;
  date: string;
  kickoffTime: string;
  homeTeam: string;
  awayTeam: string;
  basePrice: number;
  status: 'on-sale' | 'limited' | 'sold-out';
}

export interface StadiumSection {
  sectionId: string;
  stadiumId: string;
  name: string;
  tier: 'Lower Bowl' | 'Club Level' | 'Upper Tier';
  side: 'north' | 'south' | 'east' | 'west';
  priceMultiplier: number;
  rows: number;
  seatsPerRow: number;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  position3D: [number, number, number];
  rotationY: number;
}

export interface StadiumSeat {
  seatId: string;
  eventId: string;
  sectionId: string;
  rowLabel: string;
  seatNumber: number;
  price: number;
  status: Exclude<SeatStatus, 'selected'>;
}

export interface TrainStation {
  stationId: string;
  code: string;
  name: string;
  city: string;
}

export interface TrainSchedule {
  scheduleId: string;
  trainId: string;
  trainName: string;
  trainCode: string;
  departureStationId: string;
  arrivalStationId: string;
  departureDate: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  baseFare: number;
  status: 'on-time' | 'boarding';
}

export interface TrainCoach {
  coachId: string;
  trainId: string;
  coachNumber: number;
  name: string;
  cabinClass: 'First Suite' | 'Business Quiet' | 'Panorama Standard' | 'Economy Lounge';
  priceMultiplier: number;
  rows: number;
  columns: ('A' | 'B' | 'C' | 'D')[];
}

export interface TrainSeat {
  seatId: string;
  scheduleId: string;
  coachId: string;
  seatCode: string;
  rowNumber: number;
  column: 'A' | 'B' | 'C' | 'D';
  isWindow: boolean;
  price: number;
  status: Exclude<SeatStatus, 'selected'>;
}

export interface CustomerDetails {
  fullName: string;
  email: string;
  phone: string;
  specialRequests?: string;
}

export interface BookingRecord {
  bookingId: string;
  bookingReference: string;
  module: BookingModule;
  status: 'confirmed' | 'cancelled';
  customer: CustomerDetails;
  title: string;
  subtitle: string;
  dateLabel: string;
  itemsSummary: string[];
  seatIds?: string[];
  hotelId?: string;
  roomId?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  eventId?: string;
  sectionId?: string;
  scheduleId?: string;
  coachId?: string;
  subtotal: number;
  serviceFee: number;
  totalAmount: number;
  paymentMode: 'demo-simulation';
  createdAt: string;
  updatedAt: string;
}

export interface CreateBookingPayload {
  module: BookingModule;
  customer: CustomerDetails;
  hotelId?: string;
  roomId?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  eventId?: string;
  sectionId?: string;
  seatIds?: string[];
  scheduleId?: string;
  coachId?: string;
}

export interface ApiEnvelope<T> {
  ok: boolean;
  source: 'google-apps-script' | 'local-gas-emulator';
  timestamp: string;
  data?: T;
  error?: string;
}
