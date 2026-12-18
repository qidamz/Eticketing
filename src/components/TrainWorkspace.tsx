import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronUp,
  Clock,
  EyeOff,
  Loader2,
  TrainFront,
  X,
} from 'lucide-react';
import { ASSET_PHOTOS } from '../data/seedDatabase';
import { nexoraApi } from '../services/nexoraApi';
import type {
  BookingRecord,
  CustomerDetails,
  TrainCoach,
  TrainSchedule,
  TrainSeat,
  TrainStation,
} from '../types/booking';
import {
  calculateSeatPricing,
  formatCurrency,
  toggleSeatSelection,
} from '../utils/bookingLogic';
import { BookingCheckoutPanel } from './BookingCheckoutPanel';
import { SafeMediaImage } from './SafeMediaImage';
import { TrainJourneyScene } from './three/TrainJourneyScene';

interface TrainWorkspaceProps {
  onOpenBookings: () => void;
}

export function TrainWorkspace({ onOpenBookings }: TrainWorkspaceProps) {
  const [stations, setStations] = useState<TrainStation[]>([]);
  const [schedules, setSchedules] = useState<TrainSchedule[]>([]);
  const [coaches, setCoaches] = useState<TrainCoach[]>([]);
  const [seats, setSeats] = useState<TrainSeat[]>([]);

  const [departureStationId, setDepartureStationId] = useState('STN-MET');
  const [arrivalStationId, setArrivalStationId] = useState('STN-CAP');
  const [departureDate, setDepartureDate] = useState('2026-12-20');

  const [selectedScheduleId, setSelectedScheduleId] = useState<string>('');
  const [selectedCoachId, setSelectedCoachId] = useState<string>('C1');
  const [viewMode, setViewMode] = useState<'exterior' | 'interior'>('exterior');
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [seatNotice, setSeatNotice] = useState<string | null>(null);

  const [hoveredSeat, setHoveredSeat] = useState<TrainSeat | null>(null);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [step, setStep] = useState<'select' | 'checkout'>('select');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);

  const loadSchedules = useCallback(async () => {
    setLoading(true);
    try {
      const res = await nexoraApi.getTrainSchedules(
        departureStationId,
        arrivalStationId,
        departureDate
      );
      if (res.data) {
        setStations(res.data.stations);
        setSchedules(res.data.schedules);
        setCoaches(res.data.coaches);
        if (res.data.schedules.length > 0) {
          setSelectedScheduleId((prev) =>
            res.data!.schedules.some((s) => s.scheduleId === prev)
              ? prev
              : res.data!.schedules[0].scheduleId
          );
        }
      }
    } finally {
      setLoading(false);
    }
  }, [departureStationId, arrivalStationId, departureDate]);

  useEffect(() => {
    loadSchedules();
  }, [loadSchedules]);

  const loadCoachSeats = useCallback(async (scheduleId: string, coachId: string) => {
    if (!scheduleId || !coachId) return;
    const res = await nexoraApi.getTrainSeatMap(scheduleId, coachId);
    if (res.data) {
      setSeats(res.data.seats);
    }
  }, []);

  useEffect(() => {
    if (selectedScheduleId && selectedCoachId) {
      setSelectedSeatIds([]);
      setSeatNotice(null);
      loadCoachSeats(selectedScheduleId, selectedCoachId);
    }
  }, [selectedScheduleId, selectedCoachId, loadCoachSeats]);

  const activeSchedule = schedules.find((s) => s.scheduleId === selectedScheduleId) ?? null;
  const activeCoach = coaches.find((c) => c.coachId === selectedCoachId) ?? null;
  const selectedSeatObjects = seats.filter((s) => selectedSeatIds.includes(s.seatId));
  const pricing = calculateSeatPricing(selectedSeatObjects.map((s) => s.price));

  const handleToggleSeat = (seat: TrainSeat) => {
    const { nextSelectedIds, error } = toggleSeatSelection(selectedSeatIds, seat.seatId, seat.status);
    setSelectedSeatIds(nextSelectedIds);
    setSeatNotice(error ?? null);
    setDrawerOpen(true);
  };

  const handleCheckoutSubmit = async (customer: CustomerDetails) => {
    if (!activeSchedule || !activeCoach || selectedSeatIds.length === 0) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await nexoraApi.createBooking({
        module: 'train',
        scheduleId: activeSchedule.scheduleId,
        coachId: activeCoach.coachId,
        seatIds: selectedSeatIds,
        customer,
      });
      if (res.data?.booking) {
        setConfirmedBooking(res.data.booking);
        setSelectedSeatIds([]);
        await loadCoachSeats(activeSchedule.scheduleId, activeCoach.coachId);
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to confirm rail booking.');
    } finally {
      setSubmitting(false);
    }
  };

  const getStationCode = (id: string) =>
    stations.find((s) => s.stationId === id)?.code ?? id;

  return (
    <div
      className="relative w-full h-[calc(100vh-65px)] overflow-hidden bg-[#070b14]"
      data-testid="train-workspace"
    >
      <TrainJourneyScene
        viewMode={viewMode}
        coaches={coaches}
        selectedCoachId={selectedCoachId}
        seats={seats}
        selectedSeatIds={selectedSeatIds}
        onSelectCoach={(coachId, enterInterior) => {
          setSelectedCoachId(coachId);
          if (enterInterior) setViewMode('interior');
          setDrawerOpen(true);
        }}
        onToggleSeat={handleToggleSeat}
        onHoverSeat={setHoveredSeat}
      />

      {/* Top-Left Context */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex items-center gap-2">
        <div className="pointer-events-auto px-3.5 py-2 rounded-lg bg-[#0b1120]/95 border border-white/10">
          <p className="text-xs text-teal-400 font-medium">
            Module 03 · High-Speed Rail 3D
          </p>
          <p className="text-sm font-display font-semibold text-white">
            {hoveredSeat
              ? `Seat ${hoveredSeat.seatCode} · $${hoveredSeat.price} · ${hoveredSeat.status.toUpperCase()}`
              : viewMode === 'exterior'
                ? 'Click any train coach to enter its 3D cabin'
                : `${activeCoach?.name ?? 'Coach'} Interior`}
          </p>
        </div>
        {!drawerOpen && (
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="pointer-events-auto px-3.5 py-2 rounded-lg bg-teal-500 text-slate-950 text-xs font-semibold hover:bg-teal-400 cursor-pointer"
          >
            Open Rail Panel
          </button>
        )}
      </div>

      {/* Collapsible Bottom Control Dock */}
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
              Show Rail Controls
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
              <button
                type="button"
                onClick={() => setViewMode('exterior')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                  viewMode === 'exterior'
                    ? 'bg-teal-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Exterior 3D
              </button>
              <button
                type="button"
                onClick={() => setViewMode('interior')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                  viewMode === 'interior'
                    ? 'bg-teal-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Coach Interior
              </button>
            </div>

            <div className="hidden lg:block h-5 w-px bg-white/10" />

            <div className="flex items-center gap-1">
              {coaches.map((c) => (
                <button
                  key={c.coachId}
                  type="button"
                  onClick={() => {
                    setSelectedCoachId(c.coachId);
                    setViewMode('interior');
                  }}
                  className={`px-2 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                    selectedCoachId === c.coachId
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                      : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  C{c.coachNumber}
                </button>
              ))}
            </div>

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

      {/* Right Slide-Over Schedule & Coach Seat Drawer */}
      {drawerOpen && (
        <aside
          aria-label="Train booking panel"
          className="absolute top-3 right-3 bottom-3 w-[calc(100%-24px)] sm:w-[410px] z-20 rounded-2xl bg-[#0b1120]/95 border border-white/10 flex flex-col overflow-hidden shadow-2xl"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0">
            <div>
              <p className="text-xs text-teal-400 font-medium">High-Speed Rail</p>
              <h2 className="text-base font-display font-semibold text-white">
                {activeSchedule ? activeSchedule.trainName : 'Select Route & Train'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Minimize rail panel"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {loading && (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin text-teal-400" />
                Loading rail schedules...
              </div>
            )}

            {!loading && step === 'checkout' && activeSchedule && activeCoach && (
              <BookingCheckoutPanel
                module="train"
                summaryTitle={`${activeSchedule.trainName} (${activeSchedule.trainCode})`}
                summarySubtitle={`${getStationCode(activeSchedule.departureStationId)} → ${getStationCode(activeSchedule.arrivalStationId)} · ${activeCoach.name}`}
                dateLabel={`${activeSchedule.departureDate} · ${activeSchedule.departureTime} → ${activeSchedule.arrivalTime}`}
                lineItems={selectedSeatObjects.map((s) => ({
                  label: `Coach ${activeCoach.coachNumber} Seat ${s.seatCode}${s.isWindow ? ' (Window)' : ' (Aisle)'}`,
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
                <div className="relative h-28 rounded-xl overflow-hidden border border-white/10">
                  <SafeMediaImage
                    src={
                      viewMode === 'interior'
                        ? ASSET_PHOTOS.trainInterior
                        : ASSET_PHOTOS.trainExterior
                    }
                    alt="Nexora High-Speed Rail"
                    module="train"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b1120]/90 via-transparent to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3 flex justify-between text-xs text-slate-200">
                    <span>{viewMode === 'interior' ? activeCoach?.cabinClass : '320 km/h Express'}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setViewMode((m) => (m === 'exterior' ? 'interior' : 'exterior'))
                      }
                      className="text-teal-300 font-medium hover:underline cursor-pointer"
                    >
                      Switch to {viewMode === 'exterior' ? 'Cabin 3D' : 'Exterior 3D'}
                    </button>
                  </div>
                </div>

                {/* Station & Date Filters */}
                <div className="p-3 rounded-xl bg-slate-900/90 border border-white/10 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="train-dep" className="block text-[11px] text-slate-400 mb-1">
                        Departure
                      </label>
                      <select
                        id="train-dep"
                        value={departureStationId}
                        onChange={(e) => setDepartureStationId(e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg bg-[#070b14] border border-white/15 text-xs text-white focus:outline-none focus:border-teal-400"
                      >
                        {stations.map((st) => (
                          <option key={st.stationId} value={st.stationId}>
                            {st.code} · {st.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="train-arr" className="block text-[11px] text-slate-400 mb-1">
                        Destination
                      </label>
                      <select
                        id="train-arr"
                        value={arrivalStationId}
                        onChange={(e) => setArrivalStationId(e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg bg-[#070b14] border border-white/15 text-xs text-white focus:outline-none focus:border-teal-400"
                      >
                        {stations.map((st) => (
                          <option key={st.stationId} value={st.stationId}>
                            {st.code} · {st.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="train-date" className="block text-[11px] text-slate-400 mb-1">
                      Travel Date
                    </label>
                    <input
                      id="train-date"
                      type="date"
                      value={departureDate}
                      onChange={(e) => setDepartureDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#070b14] border border-white/15 text-xs text-white focus:outline-none focus:border-teal-400"
                    />
                  </div>
                </div>

                {/* Available Schedules */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Available Services
                  </p>
                  <div className="space-y-1.5">
                    {schedules.map((sch) => {
                      const active = sch.scheduleId === selectedScheduleId;
                      return (
                        <button
                          key={sch.scheduleId}
                          type="button"
                          onClick={() => {
                            setSelectedScheduleId(sch.scheduleId);
                            setConfirmedBooking(null);
                          }}
                          className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                            active
                              ? 'bg-teal-500/10 border-teal-400'
                              : 'bg-slate-900/70 border-white/10 hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-white">
                              {sch.trainName}
                            </span>
                            <span className="font-mono-tabular text-xs font-semibold text-teal-300">
                              From ${sch.baseFare}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                            <span className="font-mono-tabular">
                              {getStationCode(sch.departureStationId)} {sch.departureTime} →{' '}
                              {getStationCode(sch.arrivalStationId)} {sch.arrivalTime}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {sch.durationMinutes}m
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Coach Selector */}
                <div>
                  <label htmlFor="train-coach" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Coach Selection
                  </label>
                  <select
                    id="train-coach"
                    value={selectedCoachId}
                    onChange={(e) => {
                      setSelectedCoachId(e.target.value);
                      setViewMode('interior');
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-xs text-white focus:outline-none focus:border-teal-400"
                  >
                    {coaches.map((c) => (
                      <option key={c.coachId} value={c.coachId}>
                        {c.name} · ${Math.round((activeSchedule?.baseFare ?? 100) * c.priceMultiplier)}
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

                {/* Coach 2D Cabin Grid Synchronized with 3D Interior */}
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-white">
                      {activeCoach?.name} Seats
                    </p>
                    <button
                      type="button"
                      onClick={() => setViewMode('interior')}
                      className="text-[11px] text-teal-400 hover:underline cursor-pointer"
                    >
                      Inspect in 3D Cabin
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {[1, 2, 3, 4, 5, 6].map((rowNum) => {
                      const rowSeats = seats.filter((s) => s.rowNumber === rowNum);
                      const left = rowSeats.filter((s) => s.column === 'A' || s.column === 'B');
                      const right = rowSeats.filter((s) => s.column === 'C' || s.column === 'D');
                      const renderSeatBtn = (seat: TrainSeat) => {
                        const isSelected = selectedSeatIds.includes(seat.seatId);
                        const blocked = seat.status === 'reserved' || seat.status === 'sold';
                        const cls = isSelected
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
                            aria-label={`Train Seat ${seat.seatCode} ${isSelected ? 'selected' : seat.status} $${seat.price}`}
                            className={`flex-1 h-8 rounded text-[11px] font-mono-tabular border transition-colors ${
                              blocked ? '' : 'cursor-pointer'
                            } ${cls}`}
                          >
                            {seat.seatCode}
                          </button>
                        );
                      };

                      return (
                        <div key={rowNum} className="grid grid-cols-5 gap-1.5 items-center">
                          <div className="col-span-2 flex gap-1.5">
                            {left.map(renderSeatBtn)}
                          </div>
                          <div className="text-center text-[10px] font-mono-tabular text-slate-500">
                            R{rowNum}
                          </div>
                          <div className="col-span-2 flex gap-1.5">
                            {right.map(renderSeatBtn)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Bottom Checkout CTA */}
                <div className="pt-2 border-t border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      Selected Seats ({selectedSeatObjects.length})
                    </span>
                    <span className="font-mono-tabular text-base font-semibold text-white">
                      {formatCurrency(pricing.totalAmount)}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={selectedSeatObjects.length === 0}
                    onClick={() => {
                      setConfirmedBooking(null);
                      setStep('checkout');
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-teal-500 text-slate-950 font-semibold text-sm hover:bg-teal-400 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <TrainFront className="w-4 h-4" />
                    {selectedSeatObjects.length === 0
                      ? 'Select Available Seats'
                      : `Reserve ${selectedSeatObjects.length} Seat${selectedSeatObjects.length > 1 ? 's' : ''}`}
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
