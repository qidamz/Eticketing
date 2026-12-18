import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Building2, Compass, TrainFront, Trophy } from 'lucide-react';
import { ASSET_PHOTOS } from '../data/seedDatabase';
import type { BookingModule } from '../types/booking';
import { SafeMediaImage } from './SafeMediaImage';

interface OverviewPortalProps {
  onEnterModule: (module: BookingModule) => void;
  onOpenBookings: () => void;
}

const MODULE_CARDS: Array<{
  id: BookingModule;
  title: string;
  kicker: string;
  description: string;
  stats: string;
  image: string;
  cta: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'hotel',
    title: 'City Skyline Hotels',
    kicker: 'Module 01 · Architectural District',
    description:
      'Orbit a living metropolitan skyline with day, dusk, and night lighting. Click any luxury tower to inspect room categories and reserve dates.',
    stats: '4 Luxury Towers · 9 Suite Categories · Live Room Counts',
    image: ASSET_PHOTOS.hotelExterior,
    cta: 'Explore City 3D',
    icon: Building2,
  },
  {
    id: 'stadium',
    title: 'Nova Horizon Arena',
    kicker: 'Module 02 · Interactive Seating Bowl',
    description:
      'Zoom from panoramic stadium roof trusses into individual seating sections and select available 3D seats with live availability checks.',
    stats: '6 Arena Sections · 192 Selectable 3D Seats · 3 Live Events',
    image: ASSET_PHOTOS.stadiumAerial,
    cta: 'Enter Arena 3D',
    icon: Trophy,
  },
  {
    id: 'train',
    title: 'High-Speed Express Rail',
    kicker: 'Module 03 · Viaduct & Coach Cabin',
    description:
      'Watch high-speed expresses glide across coastal viaducts, then step inside individual coaches to pick window or aisle recliner seats.',
    stats: '4 City Terminals · 4 Cabin Classes · 3D Coach Interiors',
    image: ASSET_PHOTOS.trainExterior,
    cta: 'Board Rail 3D',
    icon: TrainFront,
  },
];

export function OverviewPortal({ onEnterModule, onOpenBookings }: OverviewPortalProps) {
  return (
    <div className="min-h-[calc(100vh-65px)] bg-[#070b14] text-slate-100">
      <div className="max-w-7xl mx-auto px-6 py-10 lg:py-14 space-y-12">
        {/* Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <p className="text-xs font-medium tracking-wider text-teal-400">
              Spatial Reservation Platform · Hotels · Stadiums · High-Speed Rail
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-display font-bold tracking-tight text-white leading-[1.08] text-balance">
              Explore the space before you reserve the seat.
            </h1>
            <p className="text-base text-slate-300 max-w-2xl leading-relaxed">
              NEXORA replaces flat booking tables with real-time 3D environments. Inspect
              city-block hotel towers, zoom into stadium seating bowls, and walk inside high-speed
              train coaches backed by a Google Apps Script and Google Sheets ledger.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onEnterModule('hotel')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-teal-500 text-slate-950 font-semibold text-sm hover:bg-teal-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-4 h-4" />
                Launch 3D City Hotels
              </button>
              <button
                type="button"
                onClick={() => onEnterModule('stadium')}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-white/15 bg-slate-900/70 text-slate-100 text-sm font-medium hover:border-teal-400/60 transition-colors cursor-pointer whitespace-nowrap"
              >
                Stadium Seat Map
              </button>
              <button
                type="button"
                onClick={() => onEnterModule('train')}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-white/15 bg-slate-900/70 text-slate-100 text-sm font-medium hover:border-teal-400/60 transition-colors cursor-pointer whitespace-nowrap"
              >
                Rail Coach 3D
              </button>
              <button
                type="button"
                onClick={onOpenBookings}
                className="px-3 py-3 text-sm font-medium text-slate-300 hover:text-white underline-offset-4 hover:underline cursor-pointer whitespace-nowrap"
              >
                Manage Demo Bookings
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-white/10 min-h-[280px] lg:h-full">
            <SafeMediaImage
              src={ASSET_PHOTOS.hotelSuite}
              alt="The Aurelia Skyline luxury hotel suite overlooking the city at twilight"
              module="hotel"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070b14]/90 via-[#070b14]/25 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs text-teal-300 font-medium">Featured Residence</p>
                <p className="text-lg font-display font-semibold text-white">
                  The Aurelia Skyline · Marina District
                </p>
              </div>
              <span className="font-mono-tabular text-sm font-semibold text-white whitespace-nowrap">
                $420 / night
              </span>
            </div>
          </div>
        </section>

        {/* 4-Column Capability Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-y border-white/10 py-6">
          <div>
            <p className="text-xs text-slate-400">3D Rendering Engine</p>
            <p className="text-lg font-display font-semibold text-white mt-1">
              Three.js + R3F
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Inventory Selection</p>
            <p className="text-lg font-display font-semibold text-white mt-1 tabular-nums">
              288+ Interactive Units
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Prototype Backend</p>
            <p className="text-lg font-display font-semibold text-white mt-1">
              Apps Script + Sheets
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Checkout Mode</p>
            <p className="text-lg font-display font-semibold text-white mt-1">
              Demo Simulation
            </p>
          </div>
        </section>

        {/* 3 Booking Experiences */}
        <section className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-display font-semibold text-white">
                Interactive 3D Booking Environments
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Select a service below to enter its spatial viewport and complete a reservation.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {MODULE_CARDS.map((card, index) => {
              const Icon = card.icon;
              return (
                <motion.article
                  key={card.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: index * 0.06 }}
                  className="group rounded-2xl bg-[#0b1120] border border-white/10 overflow-hidden flex flex-col hover:border-teal-500/40 transition-colors"
                >
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <SafeMediaImage
                      src={card.image}
                      alt={card.title}
                      module={card.id}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b1120] via-transparent to-transparent" />
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <p className="text-xs text-teal-400 font-medium">{card.kicker}</p>
                      <h3 className="text-xl font-display font-semibold text-white flex items-center gap-2">
                        <Icon className="w-4 h-4 text-teal-400 shrink-0" />
                        <span>{card.title}</span>
                      </h3>
                      <p className="text-sm text-slate-300 leading-relaxed">{card.description}</p>
                    </div>

                    <div className="space-y-4 pt-2 border-t border-white/10">
                      <p className="text-xs text-slate-400">{card.stats}</p>
                      <button
                        type="button"
                        onClick={() => onEnterModule(card.id)}
                        className="w-full inline-flex items-center justify-between px-4 py-2.5 rounded-lg bg-slate-900 border border-white/10 text-sm font-medium text-white hover:bg-teal-500 hover:text-slate-950 hover:border-teal-400 transition-colors cursor-pointer"
                      >
                        <span>{card.cta}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
