import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateHotelNights,
  calculateHotelPricing,
  calculateSeatPricing,
  canSelectSeat,
  generateBookingReference,
  toggleSeatSelection,
  validateBookingPayload,
} from './bookingLogic';

test('calculateHotelNights computes positive night spans and rejects invalid dates', () => {
  assert.equal(calculateHotelNights('2026-12-20', '2026-12-23'), 3);
  assert.equal(calculateHotelNights('2026-12-20', '2026-12-20'), 0);
  assert.equal(calculateHotelNights('2026-12-23', '2026-12-20'), 0);
  assert.equal(calculateHotelNights('', '2026-12-23'), 0);
});

test('calculateHotelPricing and calculateSeatPricing include 8% service fee', () => {
  const hotel = calculateHotelPricing(400, 2);
  assert.deepEqual(hotel, { subtotal: 800, serviceFee: 64, totalAmount: 864 });

  const seats = calculateSeatPricing([120, 120, 160]);
  assert.deepEqual(seats, { subtotal: 400, serviceFee: 32, totalAmount: 432 });
});

test('seat selection blocks reserved and sold seats and enforces max cap', () => {
  assert.equal(canSelectSeat('available'), true);
  assert.equal(canSelectSeat('selected'), true);
  assert.equal(canSelectSeat('reserved'), false);
  assert.equal(canSelectSeat('sold'), false);

  const blocked = toggleSeatSelection(['S1'], 'S2', 'sold');
  assert.deepEqual(blocked.nextSelectedIds, ['S1']);
  assert.match(blocked.error ?? '', /sold/i);

  const added = toggleSeatSelection(['S1'], 'S2', 'available');
  assert.deepEqual(added.nextSelectedIds, ['S1', 'S2']);
  assert.equal(added.error, undefined);

  const removed = toggleSeatSelection(['S1', 'S2'], 'S1', 'available');
  assert.deepEqual(removed.nextSelectedIds, ['S2']);

  const capped = toggleSeatSelection(['S1', 'S2'], 'S3', 'available', 2);
  assert.deepEqual(capped.nextSelectedIds, ['S1', 'S2']);
  assert.match(capped.error ?? '', /up to 2/i);
});

test('validateBookingPayload enforces customer fields and module-specific requirements', () => {
  const invalidHotel = validateBookingPayload({
    module: 'hotel',
    customer: { fullName: 'A', email: 'bad', phone: '123' },
    hotelId: 'HTL-1',
    roomId: 'RM-1',
    checkIn: '2026-12-22',
    checkOut: '2026-12-21',
    guests: 2,
  });
  assert.equal(invalidHotel.valid, false);
  assert.ok(invalidHotel.errors.length >= 4);

  const validStadium = validateBookingPayload({
    module: 'stadium',
    customer: { fullName: 'Elena Vance', email: 'elena@nexora.demo', phone: '+14155550199' },
    eventId: 'EVT-UCL-01',
    sectionId: 'SEC-E1',
    seatIds: ['SEC-E1-R1-S01', 'SEC-E1-R1-S02'],
  });
  assert.equal(validStadium.valid, true);
  assert.deepEqual(validStadium.errors, []);
});

test('generateBookingReference formats module prefix and date deterministically', () => {
  const ref = generateBookingReference('train', new Date('2026-12-16T10:00:00Z'), '7K9P');
  assert.equal(ref, 'NX-TRN-261216-7K9P');
});
