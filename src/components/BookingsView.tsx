import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Loader2,
  Search,
  TrainFront,
  Trophy,
  XCircle,
} from 'lucide-react';
import { nexoraApi } from '../services/nexoraApi';
import type { BookingModule, BookingRecord } from '../types/booking';
import { formatCurrency } from '../utils/bookingLogic';

interface BookingsViewProps {
  onNavigateModule: (module: BookingModule) => void;
}

export function BookingsView({ onNavigateModule }: BookingsViewProps) {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingRef, setCancellingRef] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await nexoraApi.getBookingHistory();
      if (res.data) {
        setBookings(res.data.bookings);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch booking records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleCancel = async (bookingReference: string) => {
    setCancellingRef(bookingReference);
    setError(null);
    try {
      const res = await nexoraApi.cancelBooking(bookingReference);
      if (res.data?.booking) {
        setBookings((prev) =>
          prev.map((b) =>
            b.bookingReference === bookingReference ? res.data!.booking : b
          )
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancellation failed.');
    } finally {
      setCancellingRef(null);
    }
  };

  const filtered = bookings.filter((b) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      b.bookingReference.toLowerCase().includes(q) ||
      b.customer.email.toLowerCase().includes(q) ||
      b.customer.fullName.toLowerCase().includes(q) ||
      b.title.toLowerCase().includes(q)
    );
  });

  const ModuleIcon = ({ module }: { module: BookingModule }) => {
    if (module === 'hotel') return <Building2 className="w-4 h-4 text-teal-400" />;
    if (module === 'stadium') return <Trophy className="w-4 h-4 text-sky-400" />;
    return <TrainFront className="w-4 h-4 text-teal-300" />;
  };

  return (
    <div className="min-h-[calc(100vh-65px)] bg-[#070b14] text-slate-100">
      <div className="max-w-5xl mx-auto px-6 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-xs text-teal-400 font-medium">
              Reservation Ledger · Google Sheets Backend
            </p>
            <h1 className="text-3xl font-display font-bold text-white mt-1">
              Demo Bookings & Cancellations
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Look up by reference code or guest email. Cancelling a demo reservation immediately
              restores room or seat inventory.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by reference or email"
              aria-label="Filter bookings by reference or email"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0b1120] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-sm text-rose-200"
          >
            {error}
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin text-teal-400" />
            Loading booking records...
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="p-10 rounded-2xl bg-[#0b1120] border border-white/10 text-center space-y-4">
            <p className="text-base font-medium text-white">No matching demo reservations found</p>
            <p className="text-sm text-slate-400">
              Explore one of the 3D booking environments to create a new reservation.
            </p>
            <div className="flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigateModule('hotel')}
                className="px-4 py-2 rounded-lg bg-teal-500 text-slate-950 text-sm font-semibold hover:bg-teal-400 cursor-pointer"
              >
                Explore Hotels
              </button>
              <button
                type="button"
                onClick={() => onNavigateModule('stadium')}
                className="px-4 py-2 rounded-lg border border-white/15 text-slate-200 text-sm hover:bg-white/5 cursor-pointer"
              >
                Explore Stadium
              </button>
              <button
                type="button"
                onClick={() => onNavigateModule('train')}
                className="px-4 py-2 rounded-lg border border-white/15 text-slate-200 text-sm hover:bg-white/5 cursor-pointer"
              >
                Explore Rail
              </button>
            </div>
          </div>
        )}

        {!loading && filtered.length > 0 && (
          <div className="space-y-4">
            {filtered.map((booking) => {
              const isCancelled = booking.status === 'cancelled';
              return (
                <article
                  key={booking.bookingId}
                  data-testid={`booking-card-${booking.bookingReference}`}
                  className="p-5 rounded-2xl bg-[#0b1120] border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-5"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <ModuleIcon module={booking.module} />
                      <span className="font-mono-tabular font-semibold text-teal-300">
                        {booking.bookingReference}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          isCancelled ? 'text-rose-400 font-medium' : 'text-emerald-400 font-medium'
                        }
                      >
                        {isCancelled ? 'Cancelled' : 'Confirmed'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{booking.dateLabel}</span>
                    </div>

                    <h2 className="text-lg font-display font-semibold text-white">
                      {booking.title}
                    </h2>
                    <p className="text-xs text-slate-400">
                      {booking.subtitle} · Guest: {booking.customer.fullName} ({booking.customer.email})
                    </p>
                    <p className="text-xs text-slate-300">
                      {booking.itemsSummary.join(' · ')}
                    </p>
                  </div>

                  <div className="flex sm:flex-row md:flex-col items-center md:items-end justify-between gap-3 shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-white/10">
                    <div className="text-left md:text-right">
                      <p className="text-[11px] text-slate-400">Simulated Total</p>
                      <p className="text-xl font-mono-tabular font-semibold text-white">
                        {formatCurrency(booking.totalAmount)}
                      </p>
                    </div>

                    {!isCancelled && (
                      <button
                        type="button"
                        disabled={cancellingRef === booking.bookingReference}
                        onClick={() => handleCancel(booking.bookingReference)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-200 text-xs font-medium hover:bg-rose-500/20 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        {cancellingRef === booking.bookingReference
                          ? 'Cancelling...'
                          : 'Cancel Demo Booking'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
