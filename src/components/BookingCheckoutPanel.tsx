import React, { useState } from 'react';
import { CheckCircle2, ArrowLeft, ShieldAlert } from 'lucide-react';
import type { BookingModule, BookingRecord, CustomerDetails } from '../types/booking';
import { formatCurrency } from '../utils/bookingLogic';

interface BookingCheckoutPanelProps {
  module: BookingModule;
  summaryTitle: string;
  summarySubtitle: string;
  dateLabel: string;
  lineItems: Array<{ label: string; amount?: number }>;
  subtotal: number;
  serviceFee: number;
  totalAmount: number;
  submitting: boolean;
  errorMessage: string | null;
  confirmedBooking: BookingRecord | null;
  onBack: () => void;
  onSubmit: (customer: CustomerDetails) => void;
  onViewBookings: () => void;
  onResetFlow: () => void;
}

export function BookingCheckoutPanel({
  summaryTitle,
  summarySubtitle,
  dateLabel,
  lineItems,
  subtotal,
  serviceFee,
  totalAmount,
  submitting,
  errorMessage,
  confirmedBooking,
  onBack,
  onSubmit,
  onViewBookings,
  onResetFlow,
}: BookingCheckoutPanelProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');

  if (confirmedBooking) {
    return (
      <div className="space-y-5" data-testid="booking-confirmation">
        <div className="p-4 rounded-xl bg-teal-500/10 border border-teal-500/30">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">Demo Reservation Confirmed</p>
              <p className="text-xs text-slate-300 mt-1">
                Reference{' '}
                <span className="font-mono-tabular font-semibold text-teal-300">
                  {confirmedBooking.bookingReference}
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3 border-t border-white/10 pt-4 text-sm">
          <div>
            <p className="text-xs text-slate-400">Reservation</p>
            <p className="font-medium text-white mt-0.5">{confirmedBooking.title}</p>
            <p className="text-xs text-slate-400 mt-0.5">{confirmedBooking.subtitle}</p>
          </div>
          <div className="flex justify-between text-xs text-slate-300 pt-2 border-t border-white/10">
            <span>Schedule</span>
            <span className="font-mono-tabular">{confirmedBooking.dateLabel}</span>
          </div>
          <div className="flex justify-between text-xs text-slate-300">
            <span>Guest</span>
            <span>{confirmedBooking.customer.fullName}</span>
          </div>
          <div className="flex justify-between text-sm font-semibold text-white pt-2 border-t border-white/10">
            <span>Simulated Total</span>
            <span className="font-mono-tabular text-teal-300">
              {formatCurrency(confirmedBooking.totalAmount)}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <button
            type="button"
            onClick={onViewBookings}
            className="flex-1 px-4 py-2.5 rounded-lg bg-teal-500 text-slate-950 font-semibold text-sm hover:bg-teal-400 transition-colors cursor-pointer"
          >
            View in My Bookings
          </button>
          <button
            type="button"
            onClick={onResetFlow}
            className="px-4 py-2.5 rounded-lg border border-white/15 text-slate-200 text-sm hover:bg-white/5 transition-colors cursor-pointer"
          >
            New Selection
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ fullName, email, phone, specialRequests });
      }}
      className="space-y-4"
    >
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to selection
        </button>
        <span className="text-xs text-slate-400">Simulated Checkout</span>
      </div>

      <div className="p-3.5 rounded-xl bg-slate-900/90 border border-white/10 space-y-2">
        <p className="text-sm font-semibold text-white">{summaryTitle}</p>
        <p className="text-xs text-slate-400">{summarySubtitle}</p>
        <p className="text-xs font-mono-tabular text-teal-300">{dateLabel}</p>
        <div className="pt-2 border-t border-white/10 space-y-1">
          {lineItems.map((item, idx) => (
            <div key={idx} className="flex justify-between text-xs text-slate-300">
              <span>{item.label}</span>
              {item.amount !== undefined && (
                <span className="font-mono-tabular">{formatCurrency(item.amount)}</span>
              )}
            </div>
          ))}
          <div className="flex justify-between text-xs text-slate-400 pt-1">
            <span>Subtotal</span>
            <span className="font-mono-tabular">{formatCurrency(subtotal)}</span>
          </div>
          <div className="flex justify-between text-xs text-slate-400">
            <span>Platform Fee (8%)</span>
            <span className="font-mono-tabular">{formatCurrency(serviceFee)}</span>
          </div>
          <div className="flex justify-between text-sm font-semibold text-white pt-1.5 border-t border-white/10">
            <span>Total</span>
            <span className="font-mono-tabular text-teal-300">{formatCurrency(totalAmount)}</span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <label htmlFor="customer-name" className="block text-xs font-medium text-slate-300 mb-1">
            Full Name
          </label>
          <input
            id="customer-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Elena Vance"
            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="customer-email" className="block text-xs font-medium text-slate-300 mb-1">
              Email Address
            </label>
            <input
              id="customer-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="elena@nexora.demo"
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>
          <div>
            <label htmlFor="customer-phone" className="block text-xs font-medium text-slate-300 mb-1">
              Phone Number
            </label>
            <input
              id="customer-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 415 555 0199"
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>
        </div>

        <div>
          <label htmlFor="customer-notes" className="block text-xs font-medium text-slate-300 mb-1">
            Notes (Optional)
          </label>
          <input
            id="customer-notes"
            type="text"
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
            placeholder="High floor or aisle preference"
            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
          />
        </div>
      </div>

      <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/25 flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-200/90 leading-relaxed">
          Demo Payment Simulation: No real card credentials are collected and no live financial
          charge occurs.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200"
        >
          {errorMessage}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-2.5 px-4 rounded-lg bg-teal-500 text-slate-950 font-semibold text-sm hover:bg-teal-400 disabled:opacity-60 transition-colors cursor-pointer"
      >
        {submitting
          ? 'Confirming Reservation...'
          : `Confirm Demo Booking · ${formatCurrency(totalAmount)}`}
      </button>
    </form>
  );
}
