import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { BookingModule } from './types/booking';
import { ArchitectureModal } from './components/ArchitectureModal';
import { BookingsView } from './components/BookingsView';
import { HotelWorkspace } from './components/HotelWorkspace';
import { OverviewPortal } from './components/OverviewPortal';
import { StadiumWorkspace } from './components/StadiumWorkspace';
import { TrainWorkspace } from './components/TrainWorkspace';

type ActiveRoute = 'overview' | BookingModule | 'bookings';

function resolveInitialRoute(): ActiveRoute {
  if (typeof window === 'undefined') return 'overview';
  const params = new URLSearchParams(window.location.search);
  const mod = params.get('module');
  if (mod === 'hotel' || mod === 'stadium' || mod === 'train' || mod === 'bookings') {
    return mod;
  }
  if (params.get('autostart') === '1') {
    return 'hotel';
  }
  return 'overview';
}

export default function App() {
  const [route, setRoute] = useState<ActiveRoute>(resolveInitialRoute);
  const [archModalOpen, setArchModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    document.body.dataset.route = route;
  }, [route]);

  const navigate = (next: ActiveRoute) => {
    setRoute(next);
    setMobileMenuOpen(false);
  };

  const navItems: Array<{ id: ActiveRoute; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'hotel', label: 'Hotels' },
    { id: 'stadium', label: 'Stadium' },
    { id: 'train', label: 'Rail' },
    { id: 'bookings', label: 'Bookings' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#070b14] text-slate-100">
      {/* Three-Zone Top Bar Contract */}
      <header className="h-[65px] px-5 lg:px-8 border-b border-white/10 bg-[#070b14] flex items-center justify-between gap-8 shrink-0 z-30">
        {/* Zone 1: Single-element wordmark */}
        <button
          type="button"
          onClick={() => navigate('overview')}
          className="text-lg font-display font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer hover:text-teal-300 transition-colors"
        >
          NEXORA
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
          {navItems.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'text-white border-teal-400'
                    : 'text-slate-400 border-transparent hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action + mobile menu button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setArchModalOpen(true)}
            className="px-4 py-2 rounded-lg bg-slate-900 border border-white/15 text-xs font-medium text-slate-100 hover:border-teal-400/60 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sheets API
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 rounded-lg border border-white/15 text-slate-200 hover:bg-white/5 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-b border-white/10 bg-[#0b1120] px-5 py-3 flex flex-wrap gap-2 z-30"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                route === item.id
                  ? 'bg-teal-500 text-slate-950 font-semibold'
                  : 'bg-slate-900 text-slate-300 border border-white/10'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}

      <main className="flex-1">
        {route === 'overview' && (
          <OverviewPortal
            onEnterModule={(mod) => navigate(mod)}
            onOpenBookings={() => navigate('bookings')}
          />
        )}
        {route === 'hotel' && (
          <HotelWorkspace onOpenBookings={() => navigate('bookings')} />
        )}
        {route === 'stadium' && (
          <StadiumWorkspace onOpenBookings={() => navigate('bookings')} />
        )}
        {route === 'train' && (
          <TrainWorkspace onOpenBookings={() => navigate('bookings')} />
        )}
        {route === 'bookings' && (
          <BookingsView onNavigateModule={(mod) => navigate(mod)} />
        )}
      </main>

      <ArchitectureModal open={archModalOpen} onClose={() => setArchModalOpen(false)} />
    </div>
  );
}
