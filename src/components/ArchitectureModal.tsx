import React, { useEffect, useState } from 'react';
import { Database, Layers, Server, X } from 'lucide-react';
import { nexoraApi } from '../services/nexoraApi';

interface ArchitectureModalProps {
  open: boolean;
  onClose: () => void;
}

const SHEET_TABLES = [
  'CONFIG', 'USERS', 'HOTELS', 'HOTEL_PHOTOS', 'HOTEL_ROOMS',
  'HOTEL_AVAILABILITY', 'HOTEL_BOOKINGS', 'STADIUMS', 'EVENTS',
  'STADIUM_SECTIONS', 'STADIUM_SEATS', 'STADIUM_BOOKINGS', 'STATIONS',
  'TRAINS', 'TRAIN_SCHEDULES', 'TRAIN_COACHES', 'TRAIN_SEATS',
  'TRAIN_BOOKINGS', 'PAYMENTS', 'BOOKING_TRANSACTIONS', 'ACTIVITY_LOG',
  'API_SETTINGS', 'DEMO_DATA',
];

export function ArchitectureModal({ open, onClose }: ArchitectureModalProps) {
  const [healthMode, setHealthMode] = useState<string>('checking');
  const [bookingsCount, setBookingsCount] = useState<number>(0);

  useEffect(() => {
    if (!open) return;
    nexoraApi
      .getHealth()
      .then((res) => {
        setHealthMode(res.source);
        setBookingsCount(res.data?.bookingsCount ?? 0);
      })
      .catch(() => setHealthMode('unavailable'));
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Google Apps Script and 3D Architecture Overview"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-2xl max-h-[85vh] rounded-2xl bg-[#0b1120] border border-white/15 flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <p className="text-xs text-teal-400 font-medium">Backend & Asset Manifest</p>
            <h2 className="text-lg font-display font-semibold text-white">
              Google Apps Script + Sheets Architecture
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close architecture modal"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm text-slate-300">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-900 border border-white/10">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Server className="w-3.5 h-3.5 text-teal-400" />
                Active Proxy Target
              </div>
              <p className="font-mono-tabular text-sm font-semibold text-white mt-1">
                {healthMode === 'google-apps-script'
                  ? 'Live Google Apps Script Web App'
                  : 'Local GAS Emulator (Demo Ready)'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Set <code className="text-teal-300">GAS_WEBAPP_URL</code> in Vercel or{' '}
                <code className="text-teal-300">.env</code> to connect your live spreadsheet.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900 border border-white/10">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Database className="w-3.5 h-3.5 text-sky-400" />
                Database Engine
              </div>
              <p className="font-mono-tabular text-sm font-semibold text-white mt-1">
                23 Google Sheets Tables · {bookingsCount} Active Records
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Protected by <code className="text-teal-300">LockService.getScriptLock()</code>{' '}
                (designed for low-volume demo prototype traffic).
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              23-Table Google Sheets Schema (gas/SetupSheets.gs)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 font-mono-tabular text-[11px] text-slate-300">
              {SHEET_TABLES.map((tbl, i) => (
                <div
                  key={tbl}
                  className="px-2.5 py-1.5 rounded bg-slate-900/90 border border-white/5 truncate"
                >
                  {String(i + 1).padStart(2, '0')}. {tbl}
                </div>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-white/10 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Layers className="w-3.5 h-3.5 text-teal-400" />
              Procedural 3D Models & GLTF Upgrade Manifest
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              All three scenes render zero-404 multi-part procedural PBR geometry immediately. To
              swap in custom studio GLB models, place assets in{' '}
              <code className="text-teal-300">public/models/</code> for{' '}
              <code className="text-slate-200">hotel_tower.glb</code>,{' '}
              <code className="text-slate-200">stadium_bowl.glb</code>,{' '}
              <code className="text-slate-200">express_train.glb</code>, and{' '}
              <code className="text-slate-200">coach_seat.glb</code> (see{' '}
              <code className="text-teal-300">docs/ASSET_MANIFEST.md</code>).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
