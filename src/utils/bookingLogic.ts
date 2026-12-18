import type { BookingModule, CreateBookingPayload, SeatStatus } from '../types/booking';

export const SERVICE_FEE_RATE = 0.08;

export function calculateHotelNights(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const start = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 0;
}

export function calculateHotelPricing(nightlyRate: number, nights: number): {
  subtotal: number;
  serviceFee: number;
  totalAmount: number;
} {
  const safeRate = Math.max(0, nightlyRate);
  const safeNights = Math.max(0, nights);
  const subtotal = Math.round(safeRate * safeNights);
  const serviceFee = Math.round(subtotal * SERVICE_FEE_RATE);
  return {
    subtotal,
    serviceFee,
    totalAmount: subtotal + serviceFee,
  };
}

export function calculateSeatPricing(prices: number[]): {
  subtotal: number;
  serviceFee: number;
  totalAmount: number;
} {
  const subtotal = Math.round(prices.reduce((sum, p) => sum + Math.max(0, p), 0));
  const serviceFee = Math.round(subtotal * SERVICE_FEE_RATE);
  return {
    subtotal,
    serviceFee,
    totalAmount: subtotal + serviceFee,
  };
}

export function canSelectSeat(status: SeatStatus): boolean {
  return status === 'available' || status === 'selected';
}

export function toggleSeatSelection(
  currentSelectedIds: string[],
  seatId: string,
  status: Exclude<SeatStatus, 'selected'>,
  maxSeats = 8
): { nextSelectedIds: string[]; error?: string } {
  if (status === 'reserved' || status === 'sold') {
    return {
      nextSelectedIds: currentSelectedIds,
      error: `Seat ${seatId} is ${status} and cannot be selected.`,
    };
  }
  if (currentSelectedIds.includes(seatId)) {
    return {
      nextSelectedIds: currentSelectedIds.filter((id) => id !== seatId),
    };
  }
  if (currentSelectedIds.length >= maxSeats) {
    return {
      nextSelectedIds: currentSelectedIds,
      error: `You can select up to ${maxSeats} seats per demo booking.`,
    };
  }
  return {
    nextSelectedIds: [...currentSelectedIds, seatId],
  };
}

export function validateBookingPayload(payload: CreateBookingPayload): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const fullName = payload.customer?.fullName?.trim() ?? '';
  const email = payload.customer?.email?.trim() ?? '';
  const phone = payload.customer?.phone?.trim() ?? '';

  if (fullName.length < 2) {
    errors.push('Full name must be at least 2 characters.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('Please enter a valid email address.');
  }
  if (phone.replace(/\D/g, '').length < 7) {
    errors.push('Please enter a valid contact phone number.');
  }

  if (payload.module === 'hotel') {
    if (!payload.hotelId || !payload.roomId) {
      errors.push('A hotel and room category must be selected.');
    }
    const nights = calculateHotelNights(payload.checkIn ?? '', payload.checkOut ?? '');
    if (nights < 1) {
      errors.push('Check-out date must be at least 1 night after check-in.');
    }
    if (!payload.guests || payload.guests < 1 || payload.guests > 6) {
      errors.push('Guest count must be between 1 and 6.');
    }
  } else if (payload.module === 'stadium') {
    if (!payload.eventId || !payload.sectionId) {
      errors.push('An event and stadium section must be selected.');
    }
    if (!payload.seatIds || payload.seatIds.length === 0) {
      errors.push('Select at least 1 available stadium seat.');
    }
  } else if (payload.module === 'train') {
    if (!payload.scheduleId || !payload.coachId) {
      errors.push('A train schedule and coach must be selected.');
    }
    if (!payload.seatIds || payload.seatIds.length === 0) {
      errors.push('Select at least 1 available train seat.');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function generateBookingReference(
  module: BookingModule,
  now: Date = new Date(),
  randomSuffix?: string
): string {
  const prefix = module === 'hotel' ? 'HTL' : module === 'stadium' ? 'STD' : 'TRN';
  const y = now.getUTCFullYear().toString().slice(-2);
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const code =
    randomSuffix ??
    Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4).padEnd(4, 'X');
  return `NX-${prefix}-${y}${m}${d}-${code}`;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}
