import type {
  ApiEnvelope,
  BookingRecord,
  CreateBookingPayload,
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

async function requestApi<T>(
  action: string,
  options: { method?: 'GET' | 'POST'; params?: Record<string, string>; body?: unknown } = {}
): Promise<ApiEnvelope<T>> {
  const { method = 'GET', params = {}, body } = options;
  const search = new URLSearchParams({ action, ...params });
  const response = await fetch(`/api/gas?${search.toString()}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: method === 'POST' ? JSON.stringify({ action, ...(body as object) }) : undefined,
  });

  const payload = (await response.json()) as ApiEnvelope<T>;
  if (!response.ok || !payload.ok) {
    throw new Error(payload.error || `Request failed (${response.status})`);
  }
  return payload;
}

export const nexoraApi = {
  getHealth: () =>
    requestApi<{
      status: string;
      mode: string;
      tables?: number;
      bookingsCount?: number;
    }>('health'),

  getHotels: () =>
    requestApi<{ hotels: HotelRecord[]; rooms: HotelRoomCategory[] }>('hotels'),

  getHotelAvailability: (hotelId: string, checkIn: string, checkOut: string, guests: number) =>
    requestApi<{
      hotel: HotelRecord;
      nights: number;
      rooms: Array<
        HotelRoomCategory & {
          fitsGuests: boolean;
          estimatedPricing: { subtotal: number; serviceFee: number; totalAmount: number };
        }
      >;
    }>('hotelAvailability', {
      params: { hotelId, checkIn, checkOut, guests: String(guests) },
    }),

  getStadiumEvents: () =>
    requestApi<{
      stadium: StadiumRecord;
      events: StadiumEvent[];
      sections: StadiumSection[];
    }>('stadiumEvents'),

  getStadiumSeatMap: (eventId: string, sectionId?: string) =>
    requestApi<{
      stadium: StadiumRecord;
      event: StadiumEvent;
      sections: StadiumSection[];
      seats: StadiumSeat[];
    }>('stadiumSeats', {
      params: sectionId ? { eventId, sectionId } : { eventId },
    }),

  getTrainSchedules: (departureStationId?: string, arrivalStationId?: string, departureDate?: string) =>
    requestApi<{
      stations: TrainStation[];
      schedules: TrainSchedule[];
      coaches: TrainCoach[];
    }>('trainSchedules', {
      params: {
        ...(departureStationId ? { departureStationId } : {}),
        ...(arrivalStationId ? { arrivalStationId } : {}),
        ...(departureDate ? { departureDate } : {}),
      },
    }),

  getTrainSeatMap: (scheduleId: string, coachId?: string) =>
    requestApi<{
      stations: TrainStation[];
      schedule: TrainSchedule;
      coaches: TrainCoach[];
      seats: TrainSeat[];
    }>('trainSeats', {
      params: coachId ? { scheduleId, coachId } : { scheduleId },
    }),

  createBooking: (payload: CreateBookingPayload) =>
    requestApi<{ booking: BookingRecord }>('createBooking', {
      method: 'POST',
      body: payload,
    }),

  cancelBooking: (bookingReference: string) =>
    requestApi<{ booking: BookingRecord }>('cancelBooking', {
      method: 'POST',
      body: { bookingReference },
    }),

  getBookingHistory: (email?: string) =>
    requestApi<{ bookings: BookingRecord[] }>('bookingHistory', {
      params: email ? { email } : {},
    }),

  getBookingDetail: (bookingReference: string) =>
    requestApi<{ booking: BookingRecord }>('bookingDetail', {
      params: { bookingReference },
    }),
};
