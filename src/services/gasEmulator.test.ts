import test from 'node:test';
import assert from 'node:assert/strict';
import { GasEmulatorStore } from './gasEmulator';

test('hotel booking decrements room availability and cancellation restores it', () => {
  const store = new GasEmulatorStore();
  const before = store.getHotelAvailability('HTL-AUR-01', '2026-12-20', '2026-12-22', 2);
  assert.equal(before.ok, true);
  const initialKing = before.data!.rooms.find((r) => r.roomId === 'RM-AUR-KING')!;

  const created = store.createBooking({
    module: 'hotel',
    hotelId: 'HTL-AUR-01',
    roomId: 'RM-AUR-KING',
    checkIn: '2026-12-20',
    checkOut: '2026-12-22',
    guests: 2,
    customer: { fullName: 'Marcus Chen', email: 'marcus@nexora.demo', phone: '+14155550111' },
  });
  assert.equal(created.ok, true);
  const ref = created.data!.booking.bookingReference;

  const afterCreate = store.getHotelAvailability('HTL-AUR-01', '2026-12-20', '2026-12-22', 2);
  const afterKing = afterCreate.data!.rooms.find((r) => r.roomId === 'RM-AUR-KING')!;
  assert.equal(afterKing.availableUnits, initialKing.availableUnits - 1);

  const cancelled = store.cancelBooking(ref);
  assert.equal(cancelled.ok, true);
  assert.equal(cancelled.data!.booking.status, 'cancelled');

  const afterCancel = store.getHotelAvailability('HTL-AUR-01', '2026-12-20', '2026-12-22', 2);
  const restoredKing = afterCancel.data!.rooms.find((r) => r.roomId === 'RM-AUR-KING')!;
  assert.equal(restoredKing.availableUnits, initialKing.availableUnits);
});

test('stadium booking prevents double-booking and restores seats on cancellation', () => {
  const store = new GasEmulatorStore();
  const seatMap = store.getStadiumSeatMap('EVT-UCL-01', 'SEC-E1');
  const availableSeats = seatMap.data!.seats.filter((s) => s.status === 'available').slice(0, 2);
  assert.equal(availableSeats.length, 2);

  const seatIds = availableSeats.map((s) => s.seatId);
  const first = store.createBooking({
    module: 'stadium',
    eventId: 'EVT-UCL-01',
    sectionId: 'SEC-E1',
    seatIds,
    customer: { fullName: 'Elena Vance', email: 'elena@nexora.demo', phone: '+14155550122' },
  });
  assert.equal(first.ok, true);

  const duplicate = store.createBooking({
    module: 'stadium',
    eventId: 'EVT-UCL-01',
    sectionId: 'SEC-E1',
    seatIds,
    customer: { fullName: 'Other User', email: 'other@nexora.demo', phone: '+14155550133' },
  });
  assert.equal(duplicate.ok, false);
  assert.match(duplicate.error ?? '', /no longer available/i);

  const cancel = store.cancelBooking(first.data!.booking.bookingReference);
  assert.equal(cancel.ok, true);

  const afterCancel = store.getStadiumSeatMap('EVT-UCL-01', 'SEC-E1');
  const restored = afterCancel.data!.seats.filter((s) => seatIds.includes(s.seatId));
  assert.ok(restored.every((s) => s.status === 'available'));
});

test('train booking locks selected coach seats and prevents duplicate booking', () => {
  const store = new GasEmulatorStore();
  const seatMap = store.getTrainSeatMap('SCH-NX101', 'C1');
  const available = seatMap.data!.seats.filter((s) => s.status === 'available').slice(0, 2);
  assert.equal(available.length, 2);

  const created = store.createBooking({
    module: 'train',
    scheduleId: 'SCH-NX101',
    coachId: 'C1',
    seatIds: available.map((s) => s.seatId),
    customer: { fullName: 'Kenji Sato', email: 'kenji@nexora.demo', phone: '+14155550144' },
  });
  assert.equal(created.ok, true);
  assert.match(created.data!.booking.bookingReference, /^NX-TRN-/);

  const dup = store.createBooking({
    module: 'train',
    scheduleId: 'SCH-NX101',
    coachId: 'C1',
    seatIds: [available[0].seatId],
    customer: { fullName: 'Kenji Two', email: 'k2@nexora.demo', phone: '+14155550155' },
  });
  assert.equal(dup.ok, false);
});
