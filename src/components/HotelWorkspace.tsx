import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  EyeOff,
  Loader2,
  MapPin,
  RotateCcw,
  Star,
  Sun,
  Moon,
  Sunset,
  Users,
  X,
} from 'lucide-react';
import { nexoraApi } from '../services/nexoraApi';
import type {
  AtmosphereMode,
  BookingRecord,
  CustomerDetails,
  HotelRecord,
  HotelRoomCategory,
} from '../types/booking';
import { calculateHotelNights, calculateHotelPricing, formatCurrency } from '../utils/bookingLogic';
import { BookingCheckoutPanel } from './BookingCheckoutPanel';
import { SafeMediaImage } from './SafeMediaImage';
import { HotelCityScene } from './three/HotelCityScene';

interface HotelWorkspaceProps {
  onOpenBookings: () => void;
}

export function HotelWorkspace({ onOpenBookings }: HotelWorkspaceProps) {
  const [hotels, setHotels] = useState<HotelRecord[]>([]);
  const [selectedHotelId, setSelectedHotelId] = useState<string | null>(null);
  const [rooms, setRooms] = useState<HotelRoomCategory[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);

  const [checkIn, setCheckIn] = useState('2026-12-20');
  const [checkOut, setCheckOut] = useState('2026-12-23');
  const [guests, setGuests] = useState(2);
  const [atmosphere, setAtmosphere] = useState<AtmosphereMode>('dusk');

  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [hoveredHotel, setHoveredHotel] = useState<HotelRecord | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [step, setStep] = useState<'browse' | 'checkout'>('browse');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingCatalog(true);
    nexoraApi
      .getHotels()
      .then((res) => {
        if (!active || !res.data) return;
        setHotels(res.data.hotels);
        setRooms(res.data.rooms);
      })
      .catch((err) => {
        if (active) setCatalogError(err instanceof Error ? err.message : 'Failed to load hotels');
      })
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshAvailability = useCallback(
    async (hotelId: string) => {
      setLoadingAvailability(true);
      try {
        const res = await nexoraApi.getHotelAvailability(hotelId, checkIn, checkOut, guests);
        if (res.data) {
          setRooms((prev) => {
            const others = prev.filter((r) => r.hotelId !== hotelId);
            return [...others, ...res.data!.rooms];
          });
        }
      } catch {
        // Keep current room snapshot on transient check failure
      } finally {
        setLoadingAvailability(false);
      }
    },
    [checkIn, checkOut, guests]
  );

  useEffect(() => {
    if (selectedHotelId) {
      refreshAvailability(selectedHotelId);
    }
  }, [selectedHotelId, refreshAvailability]);

  const selectedHotel = hotels.find((h) => h.hotelId === selectedHotelId) ?? null;
  const hotelRooms = rooms.filter((r) => r.hotelId === selectedHotelId);
  const selectedRoom = hotelRooms.find((r) => r.roomId === selectedRoomId) ?? hotelRooms[0] ?? null;

  const nights = Math.max(1, calculateHotelNights(checkIn, checkOut));
  const pricing = calculateHotelPricing(selectedRoom?.nightlyRate ?? 0, nights);

  const handleSelectHotel = (hotelId: string) => {
    setSelectedHotelId(hotelId);
    setSelectedRoomId(null);
    setConfirmedBooking(null);
    setStep('browse');
    setDrawerOpen(true);
  };

  const handleCheckoutSubmit = async (customer: CustomerDetails) => {
    if (!selectedHotel || !selectedRoom) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await nexoraApi.createBooking({
        module: 'hotel',
        hotelId: selectedHotel.hotelId,
        roomId: selectedRoom.roomId,
        checkIn,
        checkOut,
        guests,
        customer,
      });
      if (res.data?.booking) {
        setConfirmedBooking(res.data.booking);
        refreshAvailability(selectedHotel.hotelId);
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to confirm booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="relative w-full h-[calc(100vh-65px)] overflow-hidden bg-[#070b14]"
      data-testid="hotel-workspace"
    >
      {/* Full-Bleed 3D City Skyline */}
      <HotelCityScene
        hotels={hotels}
        selectedHotelId={selectedHotelId}
        atmosphere={atmosphere}
        onSelectHotel={handleSelectHotel}
        onHoverHotel={setHoveredHotel}
      />

      {/* Minimal Top-Left Scene Context Header */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex items-center gap-2">
        <div className="pointer-events-auto px-3.5 py-2 rounded-lg bg-[#0b1120]/95 border border-white/10">
          <p className="text-xs text-teal-400 font-medium">Module 01 · City Skyline 3D</p>
          <p className="text-sm font-display font-semibold text-white">
            {hoveredHotel
              ? `${hoveredHotel.name} · $${hoveredHotel.startingPrice}/nt`
              : selectedHotel
                ? selectedHotel.name
                : 'Click a hotel tower to inspect rooms'}
          </p>
        </div>
        {!drawerOpen && (
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="pointer-events-auto px-3.5 py-2 rounded-lg bg-teal-500 text-slate-950 text-xs font-semibold hover:bg-teal-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            Open Hotel Panel
          </button>
        )}
      </div>

      {/* Collapsible Bottom Control Dock (centered inside unobstructed viewport) */}
      <div
        className={`absolute bottom-4 left-4 z-10 flex flex-col items-center pointer-events-none ${
          drawerOpen ? 'right-4 sm:right-[424px]' : 'right-4'
        }`}
      >
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#0b1120]/95 border border-white/10 text-[11px] text-slate-300 hover:text-white cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              Show Scene Controls
            </>
          ) : (
            <>
              <EyeOff className="w-3.5 h-3.5" />
              Hide Controls
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#0b1120]/95 border border-white/10 shadow-xl max-w-full">
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg">
              {(
                [
                  { id: 'day', label: 'Day', icon: Sun },
                  { id: 'dusk', label: 'Dusk', icon: Sunset },
                  { id: 'night', label: 'Night', icon: Moon },
                ] as const
              ).map((mode) => {
                const Icon = mode.icon;
                const active = atmosphere === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setAtmosphere(mode.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-teal-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {mode.label}
                  </button>
                );
              })}
            </div>

            <div className="hidden lg:block h-5 w-px bg-white/10" />

            <div className="flex flex-wrap items-center gap-1">
              {hotels.map((h) => (
                <button
                  key={h.hotelId}
                  type="button"
                  onClick={() => handleSelectHotel(h.hotelId)}
                  className={`px-2 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selectedHotelId === h.hotelId
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                      : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  {h.name.replace('The ', '')}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSelectedHotelId(null)}
              aria-label="Reset city camera overview"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs text-slate-300 hover:text-white hover:bg-white/5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Overview
            </button>
          </div>
        )}
      </div>

      {/* Slide-Over Practical Booking Drawer */}
      {drawerOpen && (
        <aside
          aria-label="Hotel booking details"
          className="absolute top-3 right-3 bottom-3 w-[calc(100%-24px)] sm:w-[400px] z-20 rounded-2xl bg-[#0b1120]/95 border border-white/10 flex flex-col overflow-hidden shadow-2xl"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0">
            <div>
              <p className="text-xs text-teal-400 font-medium">Hotel Reservation</p>
              <h2 className="text-base font-display font-semibold text-white">
                {selectedHotel ? selectedHotel.name : 'Select a Hotel Tower'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Minimize hotel panel"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            {loadingCatalog && (
              <div className="flex items-center gap-2 text-sm text-slate-300 py-8 justify-center">
                <Loader2 className="w-4 h-4 animate-spin text-teal-400" />
                Loading skyline inventory...
              </div>
            )}

            {catalogError && (
              <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200">
                {catalogError}
              </div>
            )}

            {!loadingCatalog && selectedHotel && step === 'checkout' && selectedRoom && (
              <BookingCheckoutPanel
                module="hotel"
                summaryTitle={`${selectedHotel.name} — ${selectedRoom.name}`}
                summarySubtitle={`${selectedHotel.district} · ${guests} guest${guests > 1 ? 's' : ''}`}
                dateLabel={`${checkIn} → ${checkOut} (${nights} night${nights > 1 ? 's' : ''})`}
                lineItems={[
                  {
                    label: `${selectedRoom.name} (${nights} × ${formatCurrency(selectedRoom.nightlyRate)})`,
                    amount: pricing.subtotal,
                  },
                ]}
                subtotal={pricing.subtotal}
                serviceFee={pricing.serviceFee}
                totalAmount={pricing.totalAmount}
                submitting={submitting}
                errorMessage={submitError}
                confirmedBooking={confirmedBooking}
                onBack={() => {
                  setStep('browse');
                  setSubmitError(null);
                }}
                onSubmit={handleCheckoutSubmit}
                onViewBookings={onOpenBookings}
                onResetFlow={() => {
                  setConfirmedBooking(null);
                  setStep('browse');
                }}
              />
            )}

            {!loadingCatalog && selectedHotel && step === 'browse' && (
              <>
                <div className="relative h-40 rounded-xl overflow-hidden border border-white/10">
                  <SafeMediaImage
                    src={selectedHotel.heroPhoto}
                    alt={selectedHotel.name}
                    module="hotel"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b1120]/90 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-slate-200">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-teal-400" />
                      {selectedHotel.district}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono-tabular">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      {selectedHotel.rating} ({selectedHotel.reviewCount})
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {selectedHotel.description}
                  </p>
                  <p className="text-xs text-slate-400">
                    {selectedHotel.facilities.join(' · ')}
                  </p>
                </div>

                {/* Stay Dates & Guest Selector */}
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-white/10 space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="hotel-checkin" className="block text-[11px] text-slate-400 mb-1">
                        Check-in
                      </label>
                      <div className="relative">
                        <input
                          id="hotel-checkin"
                          type="date"
                          value={checkIn}
                          onChange={(e) => setCheckIn(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#070b14] border border-white/15 text-xs text-white focus:outline-none focus:border-teal-400"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="hotel-checkout" className="block text-[11px] text-slate-400 mb-1">
                        Check-out
                      </label>
                      <input
                        id="hotel-checkout"
                        type="date"
                        value={checkOut}
                        onChange={(e) => setCheckOut(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#070b14] border border-white/15 text-xs text-white focus:outline-none focus:border-teal-400"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <label htmlFor="hotel-guests" className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                      <Users className="w-3.5 h-3.5 text-teal-400" />
                      Guests
                    </label>
                    <select
                      id="hotel-guests"
                      value={guests}
                      onChange={(e) => setGuests(Number(e.target.value))}
                      className="px-2.5 py-1 rounded-lg bg-[#070b14] border border-white/15 text-xs text-white focus:outline-none focus:border-teal-400"
                    >
                      {[1, 2, 3, 4].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? 'Guest' : 'Guests'}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-white/10 pt-2">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {nights} {nights === 1 ? 'Night' : 'Nights'}
                    </span>
                    {loadingAvailability && <span>Checking live inventory...</span>}
                  </div>
                </div>

                {/* Room Categories */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Available Room Categories
                  </h3>
                  {hotelRooms.map((room) => {
                    const isActive = (selectedRoom?.roomId ?? '') === room.roomId;
                    const soldOut = room.availableUnits <= 0;
                    const tooSmall = room.maxGuests < guests;
                    const disabled = soldOut || tooSmall;

                    return (
                      <button
                        key={room.roomId}
                        type="button"
                        disabled={disabled}
                        onClick={() => setSelectedRoomId(room.roomId)}
                        className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                          isActive
                            ? 'bg-teal-500/10 border-teal-400'
                            : 'bg-slate-900/70 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex gap-3">
                          <SafeMediaImage
                            src={room.photoUrl}
                            alt={room.name}
                            module="hotel"
                            className="w-20 h-16 rounded-lg object-cover shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-semibold text-white truncate">
                                {room.name}
                              </p>
                              <span className="font-mono-tabular text-sm font-semibold text-teal-300 shrink-0">
                                ${room.nightlyRate}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">
                              {room.bedType} · Up to {room.maxGuests} guests · {room.sizeSqm} m²
                            </p>
                            <p className="text-[11px] mt-1 font-medium text-slate-300">
                              {soldOut
                                ? 'Sold Out'
                                : tooSmall
                                  ? `Max ${room.maxGuests} guests`
                                  : `${room.availableUnits} of ${room.totalUnits} available`}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {selectedRoom && (
                  <div className="pt-2 border-t border-white/10 space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span>Estimated Total ({nights} nights + fee)</span>
                      <span className="font-mono-tabular text-base font-semibold text-white">
                        {formatCurrency(pricing.totalAmount)}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={selectedRoom.availableUnits <= 0 || selectedRoom.maxGuests < guests}
                      onClick={() => {
                        setSelectedRoomId(selectedRoom.roomId);
                        setStep('checkout');
                      }}
                      className="w-full py-2.5 px-4 rounded-lg bg-teal-500 text-slate-950 font-semibold text-sm hover:bg-teal-400 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      Continue to Guest Details
                    </button>
                  </div>
                )}
              </>
            )}

            {!loadingCatalog && !selectedHotel && (
              <div className="text-center py-8 space-y-3">
                <p className="text-sm text-slate-300">
                  Click any illuminated hotel tower in the 3D skyline or select below:
                </p>
                <div className="space-y-2">
                  {hotels.map((h) => (
                    <button
                      key={h.hotelId}
                      type="button"
                      onClick={() => handleSelectHotel(h.hotelId)}
                      className="w-full p-3 rounded-xl bg-slate-900 border border-white/10 text-left hover:border-teal-400 transition-colors cursor-pointer"
                    >
                      <p className="text-sm font-semibold text-white">{h.name}</p>
                      <p className="text-xs text-slate-400">
                        {h.district} · From ${h.startingPrice}/night
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
