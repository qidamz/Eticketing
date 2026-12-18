import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronUp,
  EyeOff,
  Loader2,
  RotateCcw,
  Ticket,
  X,
} from 'lucide-react';
import { nexoraApi } from '../services/nexoraApi';
import type {
  BookingRecord,
  CustomerDetails,
  StadiumEvent,
  StadiumRecord,
  StadiumSeat,
  StadiumSection,
} from '../types/booking';
import {
  calculateSeatPricing,
  formatCurrency,
  toggleSeatSelection,
} from '../utils/bookingLogic';
import { BookingCheckoutPanel } from './BookingCheckoutPanel';
import { SafeMediaImage } from './SafeMediaImage';
import { StadiumArenaScene } from './three/StadiumArenaScene';

interface StadiumWorkspaceProps {
  onOpenBookings: () => void;
}

export function StadiumWorkspace({ onOpenBookings }: StadiumWorkspaceProps) {
  const [stadium, setStadium] = useState<StadiumRecord | null>(null);
  const [events, setEvents] = useState<StadiumEvent[]>([]);
  const [sections, setSections] = useState<StadiumSection[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [seats, setSeats] = useState<StadiumSeat[]>([]);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [seatNotice, setSeatNotice] = useState<string | null>(null);

  const [hoveredSeat, setHoveredSeat] = useState<StadiumSeat | null>(null);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [step, setStep] = useState<'select' | 'checkout'>('select');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    nexoraApi
      .getStadiumEvents()
      .then((res) => {
        if (!active || !res.data) return;
        setStadium(res.data.stadium);
        setEvents(res.data.events);
        setSections(res.data.sections);
        if (res.data.events.length > 0) {
          setSelectedEventId(res.data.events[0].eventId);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadSeatMap = useCallback(async (eventId: string) => {
    if (!eventId) return;
    const res = await nexoraApi.getStadiumSeatMap(eventId);
    if (res.data) {
      setSeats(res.data.seats);
    }
  }, []);

  useEffect(() => {
    if (selectedEventId) {
      setSelectedSeatIds([]);
      setSeatNotice(null);
      loadSeatMap(selectedEventId);
    }
  }, [selectedEventId, loadSeatMap]);

  const activeEvent = events.find((e) => e.eventId === selectedEventId) ?? null;
  const activeSection = sections.find((s) => s.sectionId === selectedSectionId) ?? null;
  const drawerSection = activeSection ?? sections[0] ?? null;
  const sectionSeats = seats.filter((s) => s.sectionId === (drawerSection?.sectionId ?? ''));
  const selectedSeatObjects = seats.filter((s) => selectedSeatIds.includes(s.seatId));
  const pricing = calculateSeatPricing(selectedSeatObjects.map((s) => s.price));

  const handleToggleSeat = (seat: StadiumSeat) => {
    if (seat.sectionId !== selectedSectionId) {
      setSelectedSectionId(seat.sectionId);
      setSelectedSeatIds([]);
    }
    const { nextSelectedIds, error } = toggleSeatSelection(selectedSeatIds, seat.seatId, seat.status);
    setSelectedSeatIds(nextSelectedIds);
    setSeatNotice(error ?? null);
    setDrawerOpen(true);
  };

  const handleCheckoutSubmit = async (customer: CustomerDetails) => {
    const targetSection = activeSection ?? drawerSection;
    if (!activeEvent || !targetSection || selectedSeatIds.length === 0) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await nexoraApi.createBooking({
        module: 'stadium',
        eventId: activeEvent.eventId,
        sectionId: targetSection.sectionId,
        seatIds: selectedSeatIds,
        customer,
      });
      if (res.data?.booking) {
        setConfirmedBooking(res.data.booking);
        setSelectedSeatIds([]);
        await loadSeatMap(activeEvent.eventId);
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to confirm stadium tickets.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="relative w-full h-[calc(100vh-65px)] overflow-hidden bg-[#070b14]"
      data-testid="stadium-workspace"
    >
      <StadiumArenaScene
        sections={sections}
        seats={seats}
        selectedSectionId={selectedSectionId}
        selectedSeatIds={selectedSeatIds}
        onSelectSection={(id) => {
          setSelectedSectionId(id);
          setSelectedSeatIds([]);
          setSeatNotice(null);
          setDrawerOpen(true);
        }}
        onToggleSeat={handleToggleSeat}
        onHoverSeat={setHoveredSeat}
      />

      {/* Top-Left Context */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex items-center gap-2">
        <div className="pointer-events-auto px-3.5 py-2 rounded-lg bg-[#0b1120]/95 border border-white/10">
          <p className="text-xs text-teal-400 font-medium">
            {stadium?.name ?? 'Nova Horizon Arena'} · 3D Seating Bowl
          </p>
          <p className="text-sm font-display font-semibold text-white">
            {hoveredSeat
              ? `Seat ${hoveredSeat.seatId} · $${hoveredSeat.price} · ${hoveredSeat.status.toUpperCase()}`
              : activeSection
                ? `${activeSection.name} (${activeSection.tier})`
                : 'Select a section to zoom into seats'}
          </p>
        </div>
        {!drawerOpen && (
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="pointer-events-auto px-3.5 py-2 rounded-lg bg-teal-500 text-slate-950 text-xs font-semibold hover:bg-teal-400 cursor-pointer"
          >
            Open Ticket Panel
          </button>
        )}
      </div>

      {/* Collapsible Bottom Section & Seat Legend Dock */}
      <div
        className={`absolute bottom-4 left-4 z-10 flex flex-col items-center pointer-events-none ${
          drawerOpen ? 'right-4 sm:right-[434px]' : 'right-4'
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
              Show Arena Controls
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
            <div className="flex flex-wrap items-center gap-1">
              {sections.map((sec) => (
                <button
                  key={sec.sectionId}
                  type="button"
                  onClick={() => {
                    setSelectedSectionId(sec.sectionId);
                    setSelectedSeatIds([]);
                    setSeatNotice(null);
                  }}
                  className={`px-2 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selectedSectionId === sec.sectionId
                      ? 'bg-teal-500 text-slate-950'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {sec.name.replace(' Lower', '').replace(' Upper', '')}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSelectedSectionId(null)}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs text-slate-300 hover:text-white hover:bg-white/5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Overview
            </button>

            <div className="hidden lg:block h-5 w-px bg-white/10" />

            <div className="flex items-center gap-2.5 text-[11px] text-slate-300 px-1">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-teal-500" />
                Available
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-400" />
                Selected
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
                Reserved
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-700" />
                Sold
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Right Slide-Over Event & Seat Selection Drawer */}
      {drawerOpen && (
        <aside
          aria-label="Stadium ticket selection"
          className="absolute top-3 right-3 bottom-3 w-[calc(100%-24px)] sm:w-[410px] z-20 rounded-2xl bg-[#0b1120]/95 border border-white/10 flex flex-col overflow-hidden shadow-2xl"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0">
            <div>
              <p className="text-xs text-teal-400 font-medium">Stadium Box Office</p>
              <h2 className="text-base font-display font-semibold text-white">
                {stadium?.name ?? 'Nova Horizon Arena'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Minimize stadium panel"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {loading && (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin text-teal-400" />
                Loading stadium schedule...
              </div>
            )}

            {!loading && step === 'checkout' && activeEvent && (activeSection || drawerSection) && (
              <BookingCheckoutPanel
                module="stadium"
                summaryTitle={activeEvent.title}
                summarySubtitle={`${(activeSection ?? drawerSection)!.name} · ${selectedSeatObjects.length} ticket(s)`}
                dateLabel={`${activeEvent.date} · Kickoff ${activeEvent.kickoffTime}`}
                lineItems={selectedSeatObjects.map((s) => ({
                  label: `Seat ${s.seatId} (Row ${s.rowLabel} #${s.seatNumber})`,
                  amount: s.price,
                }))}
                subtotal={pricing.subtotal}
                serviceFee={pricing.serviceFee}
                totalAmount={pricing.totalAmount}
                submitting={submitting}
                errorMessage={submitError}
                confirmedBooking={confirmedBooking}
                onBack={() => {
                  setStep('select');
                  setSubmitError(null);
                }}
                onSubmit={handleCheckoutSubmit}
                onViewBookings={onOpenBookings}
                onResetFlow={() => {
                  setConfirmedBooking(null);
                  setStep('select');
                }}
              />
            )}

            {!loading && step === 'select' && (
              <>
                {stadium && (
                  <div className="relative h-28 rounded-xl overflow-hidden border border-white/10">
                    <SafeMediaImage
                      src={stadium.heroPhoto}
                      alt={stadium.name}
                      module="stadium"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b1120]/90 via-transparent to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3 flex justify-between text-xs text-slate-200">
                      <span>{stadium.city}</span>
                      <span className="font-mono-tabular">
                        {stadium.capacity.toLocaleString()} seats
                      </span>
                    </div>
                  </div>
                )}

                {/* Event Picker */}
                <div>
                  <label htmlFor="stadium-event" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Select Event
                  </label>
                  <select
                    id="stadium-event"
                    value={selectedEventId}
                    onChange={(e) => {
                      setSelectedEventId(e.target.value);
                      setConfirmedBooking(null);
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-xs text-white focus:outline-none focus:border-teal-400"
                  >
                    {events.map((ev) => (
                      <option key={ev.eventId} value={ev.eventId}>
                        {ev.date} · {ev.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Section Picker */}
                <div>
                  <label htmlFor="stadium-section" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Focused Seating Section
                  </label>
                  <select
                    id="stadium-section"
                    value={selectedSectionId ?? drawerSection?.sectionId ?? ''}
                    onChange={(e) => {
                      setSelectedSectionId(e.target.value || null);
                      setSelectedSeatIds([]);
                      setSeatNotice(null);
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-xs text-white focus:outline-none focus:border-teal-400"
                  >
                    {sections.map((sec) => (
                      <option key={sec.sectionId} value={sec.sectionId}>
                        {sec.name} ({sec.tier}) · {Math.round((activeEvent?.basePrice ?? 100) * sec.priceMultiplier)}$
                      </option>
                    ))}
                  </select>
                </div>

                {seatNotice && (
                  <div
                    role="status"
                    className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-xs text-amber-200"
                  >
                    {seatNotice}
                  </div>
                )}

                {/* Interactive Synchronized Seat Map */}
                {drawerSection && (
                  <div className="p-3.5 rounded-xl bg-slate-900/90 border border-white/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-white">
                        {drawerSection.name} Seats
                      </p>
                      <button
                        type="button"
                        onClick={() => setSelectedSectionId(drawerSection.sectionId)}
                        className="text-[11px] text-teal-400 hover:underline cursor-pointer"
                      >
                        Zoom 3D Section
                      </button>
                    </div>

                    <div className="grid grid-cols-8 gap-1.5">
                      {sectionSeats.map((seat) => {
                        const isSelected = selectedSeatIds.includes(seat.seatId);
                        const blocked = seat.status === 'reserved' || seat.status === 'sold';
                        const bgClass = isSelected
                          ? 'bg-sky-400 text-slate-950 border-sky-200 font-semibold'
                          : seat.status === 'available'
                            ? 'bg-teal-500/20 text-teal-200 border-teal-500/40 hover:bg-teal-500/40'
                            : seat.status === 'reserved'
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/30 cursor-not-allowed opacity-70'
                              : 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed opacity-60';

                        return (
                          <button
                            key={seat.seatId}
                            type="button"
                            onClick={() => handleToggleSeat(seat)}
                            aria-label={`Seat ${seat.seatId} ${isSelected ? 'selected' : seat.status} $${seat.price}`}
                            title={`${seat.seatId} · Row ${seat.rowLabel} #${seat.seatNumber} · $${seat.price} (${seat.status})`}
                            className={`h-8 rounded text-[10px] font-mono-tabular border transition-colors ${
                              blocked ? '' : 'cursor-pointer'
                            } ${bgClass}`}
                          >
                            {seat.rowLabel}
                            {seat.seatNumber}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Selected Seats Summary */}
                <div className="pt-2 border-t border-white/10 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      Selected Seats ({selectedSeatObjects.length})
                    </span>
                    <span className="font-mono-tabular text-base font-semibold text-white">
                      {formatCurrency(pricing.totalAmount)}
                    </span>
                  </div>

                  {selectedSeatObjects.length > 0 && (
                    <div className="text-xs text-slate-300 space-y-1 max-h-24 overflow-y-auto">
                      {selectedSeatObjects.map((s) => (
                        <div key={s.seatId} className="flex justify-between">
                          <span className="font-mono-tabular">
                            {s.seatId} · Row {s.rowLabel} Seat {s.seatNumber}
                          </span>
                          <span className="font-mono-tabular text-teal-300">${s.price}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={selectedSeatObjects.length === 0}
                    onClick={() => {
                      setConfirmedBooking(null);
                      setStep('checkout');
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-teal-500 text-slate-950 font-semibold text-sm hover:bg-teal-400 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Ticket className="w-4 h-4" />
                    {selectedSeatObjects.length === 0
                      ? 'Select Available Seats'
                      : `Checkout ${selectedSeatObjects.length} Ticket${selectedSeatObjects.length > 1 ? 's' : ''}`}
                  </button>
                </div>
              </>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
