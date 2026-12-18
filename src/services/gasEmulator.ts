import {
  buildInitialStadiumSeats,
  buildInitialTrainSeats,
  SEED_DEMO_BOOKINGS,
  SEED_HOTEL_ROOMS,
  SEED_HOTELS,
  SEED_STADIUM,
  SEED_STADIUM_EVENTS,
  SEED_STADIUM_SECTIONS,
  SEED_TRAIN_COACHES,
  SEED_TRAIN_SCHEDULES,
  SEED_TRAIN_STATIONS,
} from '../data/seedDatabase';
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
import {
  calculateHotelNights,
  calculateHotelPricing,
  calculateSeatPricing,
  generateBookingReference,
  validateBookingPayload,
} from '../utils/bookingLogic';

export class GasEmulatorStore {
  private hotels: HotelRecord[] = structuredClone(SEED_HOTELS);
  private rooms: HotelRoomCategory[] = structuredClone(SEED_HOTEL_ROOMS);
  private stadium: StadiumRecord = structuredClone(SEED_STADIUM);
  private events: StadiumEvent[] = structuredClone(SEED_STADIUM_EVENTS);
  private sections: StadiumSection[] = structuredClone(SEED_STADIUM_SECTIONS);
  private stadiumSeats: StadiumSeat[] = buildInitialStadiumSeats();
  private stations: TrainStation[] = structuredClone(SEED_TRAIN_STATIONS);
  private schedules: TrainSchedule[] = structuredClone(SEED_TRAIN_SCHEDULES);
  private coaches: TrainCoach[] = structuredClone(SEED_TRAIN_COACHES);
  private trainSeats: TrainSeat[] = buildInitialTrainSeats();
  private bookings: BookingRecord[] = structuredClone(SEED_DEMO_BOOKINGS);

  private envelope<T>(data: T): ApiEnvelope<T> {
    return {
      ok: true,
      source: 'local-gas-emulator',
      timestamp: new Date().toISOString(),
      data,
    };
  }

  private fail<T = never>(error: string): ApiEnvelope<T> {
    return {
      ok: false,
      source: 'local-gas-emulator',
      timestamp: new Date().toISOString(),
      error,
    };
  }

  health() {
    return this.envelope({
      status: 'healthy',
      mode: 'local-gas-emulator',
      tables: 23,
      hotels: this.hotels.length,
      events: this.events.length,
      schedules: this.schedules.length,
      bookingsCount: this.bookings.length,
    });
  }

  getHotels() {
    return this.envelope({
      hotels: this.hotels,
      rooms: this.rooms,
    });
  }

  getHotelAvailability(hotelId: string, checkIn?: string, checkOut?: string, guests = 1) {
    const hotel = this.hotels.find((h) => h.hotelId === hotelId);
    if (!hotel) return this.fail(`Hotel ${hotelId} not found.`);
    const nights = checkIn && checkOut ? calculateHotelNights(checkIn, checkOut) : 1;
    const rooms = this.rooms
      .filter((r) => r.hotelId === hotelId)
      .map((room) => ({
        ...room,
        fitsGuests: room.maxGuests >= guests,
        estimatedPricing: calculateHotelPricing(room.nightlyRate, Math.max(1, nights)),
      }));
    return this.envelope({ hotel, nights: Math.max(1, nights), rooms });
  }

  getStadiumEvents() {
    return this.envelope({
      stadium: this.stadium,
      events: this.events,
      sections: this.sections,
    });
  }

  getStadiumSeatMap(eventId: string, sectionId?: string) {
    const event = this.events.find((e) => e.eventId === eventId);
    if (!event) return this.fail(`Event ${eventId} not found.`);
    const seats = this.stadiumSeats.filter(
      (s) => s.eventId === eventId && (!sectionId || s.sectionId === sectionId)
    );
    return this.envelope({
      stadium: this.stadium,
      event,
      sections: this.sections,
      seats,
    });
  }

  getTrainSchedules(departureStationId?: string, arrivalStationId?: string, departureDate?: string) {
    const filtered = this.schedules.filter((s) => {
      if (departureStationId && s.departureStationId !== departureStationId) return false;
      if (arrivalStationId && s.arrivalStationId !== arrivalStationId) return false;
      if (departureDate && s.departureDate !== departureDate) return false;
      return true;
    });
    return this.envelope({
      stations: this.stations,
      schedules: filtered.length > 0 ? filtered : this.schedules,
      coaches: this.coaches,
    });
  }

  getTrainSeatMap(scheduleId: string, coachId?: string) {
    const schedule = this.schedules.find((s) => s.scheduleId === scheduleId);
    if (!schedule) return this.fail(`Schedule ${scheduleId} not found.`);
    const seats = this.trainSeats.filter(
      (s) => s.scheduleId === scheduleId && (!coachId || s.coachId === coachId)
    );
    return this.envelope({
      stations: this.stations,
      schedule,
      coaches: this.coaches,
      seats,
    });
  }

  getBookingHistory(email?: string) {
    const list = email
      ? this.bookings.filter((b) => b.customer.email.toLowerCase() === email.trim().toLowerCase())
      : this.bookings;
    return this.envelope({
      bookings: [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    });
  }

  getBookingDetail(bookingReference: string) {
    const found = this.bookings.find(
      (b) => b.bookingReference.toUpperCase() === bookingReference.trim().toUpperCase()
    );
    if (!found) return this.fail(`Booking ${bookingReference} not found.`);
    return this.envelope({ booking: found });
  }

  createBooking(payload: CreateBookingPayload): ApiEnvelope<{ booking: BookingRecord }> {
    const validation = validateBookingPayload(payload);
    if (!validation.valid) {
      return this.fail(validation.errors[0] ?? 'Invalid booking payload.');
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const ref = generateBookingReference(payload.module, now);
    const bookingId = `BK-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;

    if (payload.module === 'hotel') {
      const hotel = this.hotels.find((h) => h.hotelId === payload.hotelId);
      const room = this.rooms.find(
        (r) => r.roomId === payload.roomId && r.hotelId === payload.hotelId
      );
      if (!hotel || !room) return this.fail('Selected hotel or room category not found.');
      if (room.availableUnits <= 0) {
        return this.fail(`${room.name} is sold out for the selected period.`);
      }
      if ((payload.guests ?? 1) > room.maxGuests) {
        return this.fail(`${room.name} accommodates at most ${room.maxGuests} guests.`);
      }

      const nights = calculateHotelNights(payload.checkIn ?? '', payload.checkOut ?? '');
      const pricing = calculateHotelPricing(room.nightlyRate, nights);
      room.availableUnits -= 1;

      const record: BookingRecord = {
        bookingId,
        bookingReference: ref,
        module: 'hotel',
        status: 'confirmed',
        customer: payload.customer,
        title: `${hotel.name} — ${room.name}`,
        subtitle: `${hotel.district} · ${nights} night${nights > 1 ? 's' : ''} · ${payload.guests} guest${(payload.guests ?? 1) > 1 ? 's' : ''}`,
        dateLabel: `${payload.checkIn} → ${payload.checkOut}`,
        itemsSummary: [`${room.name} (${room.bedType})`, `${nights} nights @ $${room.nightlyRate}/night`],
        hotelId: hotel.hotelId,
        roomId: room.roomId,
        checkIn: payload.checkIn,
        checkOut: payload.checkOut,
        guests: payload.guests,
        ...pricing,
        paymentMode: 'demo-simulation',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      this.bookings.unshift(record);
      return this.envelope({ booking: record });
    }

    if (payload.module === 'stadium') {
      const event = this.events.find((e) => e.eventId === payload.eventId);
      const section = this.sections.find((s) => s.sectionId === payload.sectionId);
      if (!event || !section) return this.fail('Selected stadium event or section not found.');

      const requestedIds = Array.from(new Set(payload.seatIds ?? []));
      const targetSeats = requestedIds.map((id) =>
        this.stadiumSeats.find((s) => s.eventId === event.eventId && s.seatId === id)
      );
      if (targetSeats.some((s) => !s)) {
        return this.fail('One or more selected stadium seats do not exist.');
      }
      const unavailable = targetSeats.filter((s) => s && s.status !== 'available');
      if (unavailable.length > 0) {
        return this.fail(
          `Seat(s) ${unavailable.map((s) => s!.seatId).join(', ')} are no longer available.`
        );
      }

      const validSeats = targetSeats as StadiumSeat[];
      validSeats.forEach((s) => {
        s.status = 'sold';
      });
      const pricing = calculateSeatPricing(validSeats.map((s) => s.price));

      const record: BookingRecord = {
        bookingId,
        bookingReference: ref,
        module: 'stadium',
        status: 'confirmed',
        customer: payload.customer,
        title: `${event.title}`,
        subtitle: `${this.stadium.name} · ${section.name} (${section.tier})`,
        dateLabel: `${event.date} · ${event.kickoffTime}`,
        itemsSummary: validSeats.map((s) => `Seat ${s.seatId} (Row ${s.rowLabel} #${s.seatNumber}) — $${s.price}`),
        seatIds: validSeats.map((s) => s.seatId),
        eventId: event.eventId,
        sectionId: section.sectionId,
        ...pricing,
        paymentMode: 'demo-simulation',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      this.bookings.unshift(record);
      return this.envelope({ booking: record });
    }

    // Train booking
    const schedule = this.schedules.find((s) => s.scheduleId === payload.scheduleId);
    const coach = this.coaches.find((c) => c.coachId === payload.coachId);
    if (!schedule || !coach) return this.fail('Selected train schedule or coach not found.');

    const requestedIds = Array.from(new Set(payload.seatIds ?? []));
    const targetSeats = requestedIds.map((id) =>
      this.trainSeats.find(
        (s) => s.scheduleId === schedule.scheduleId && s.coachId === coach.coachId && s.seatId === id
      )
    );
    if (targetSeats.some((s) => !s)) {
      return this.fail('One or more selected train seats do not exist.');
    }
    const unavailable = targetSeats.filter((s) => s && s.status !== 'available');
    if (unavailable.length > 0) {
      return this.fail(
        `Seat(s) ${unavailable.map((s) => s!.seatCode).join(', ')} are no longer available.`
      );
    }

    const validSeats = targetSeats as TrainSeat[];
    validSeats.forEach((s) => {
      s.status = 'sold';
    });
    const pricing = calculateSeatPricing(validSeats.map((s) => s.price));
    const dep = this.stations.find((st) => st.stationId === schedule.departureStationId);
    const arr = this.stations.find((st) => st.stationId === schedule.arrivalStationId);

    const record: BookingRecord = {
      bookingId,
      bookingReference: ref,
      module: 'train',
      status: 'confirmed',
      customer: payload.customer,
      title: `${schedule.trainName} (${schedule.trainCode})`,
      subtitle: `${dep?.code ?? ''} → ${arr?.code ?? ''} · ${coach.name}`,
      dateLabel: `${schedule.departureDate} · ${schedule.departureTime} → ${schedule.arrivalTime}`,
      itemsSummary: validSeats.map((s) => `Coach ${coach.coachNumber} Seat ${s.seatCode} — $${s.price}`),
      seatIds: validSeats.map((s) => s.seatId),
      scheduleId: schedule.scheduleId,
      coachId: coach.coachId,
      ...pricing,
      paymentMode: 'demo-simulation',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    this.bookings.unshift(record);
    return this.envelope({ booking: record });
  }

  cancelBooking(bookingReference: string): ApiEnvelope<{ booking: BookingRecord }> {
    const found = this.bookings.find(
      (b) => b.bookingReference.toUpperCase() === bookingReference.trim().toUpperCase()
    );
    if (!found) return this.fail(`Booking ${bookingReference} not found.`);
    if (found.status === 'cancelled') {
      return this.fail(`Booking ${bookingReference} is already cancelled.`);
    }

    if (found.module === 'hotel' && found.roomId) {
      const room = this.rooms.find((r) => r.roomId === found.roomId);
      if (room && room.availableUnits < room.totalUnits) {
        room.availableUnits += 1;
      }
    } else if (found.module === 'stadium' && found.eventId && found.seatIds) {
      for (const seatId of found.seatIds) {
        const seat = this.stadiumSeats.find(
          (s) => s.eventId === found.eventId && s.seatId === seatId
        );
        if (seat) seat.status = 'available';
      }
    } else if (found.module === 'train' && found.scheduleId && found.seatIds) {
      for (const seatId of found.seatIds) {
        const seat = this.trainSeats.find(
          (s) => s.scheduleId === found.scheduleId && s.seatId === seatId
        );
        if (seat) seat.status = 'available';
      }
    }

    found.status = 'cancelled';
    found.updatedAt = new Date().toISOString();
    return this.envelope({ booking: found });
  }
}
