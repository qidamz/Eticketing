import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GasEmulatorStore } from './src/services/gasEmulator';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3000);
const GAS_WEBAPP_URL = process.env.GAS_WEBAPP_URL?.trim() ?? '';
const GAS_API_TOKEN = process.env.GAS_API_TOKEN?.trim() ?? '';

const emulator = new GasEmulatorStore();

async function forwardToGas(
  method: 'GET' | 'POST',
  action: string,
  params: Record<string, string>,
  body?: unknown
) {
  if (!GAS_WEBAPP_URL) {
    return null;
  }

  const url = new URL(GAS_WEBAPP_URL);
  url.searchParams.set('action', action);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') {
      url.searchParams.set(k, v);
    }
  }
  if (GAS_API_TOKEN) {
    url.searchParams.set('token', GAS_API_TOKEN);
  }

  const response = await fetch(url.toString(), {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
    body: method === 'POST' ? JSON.stringify({ action, token: GAS_API_TOKEN, ...(body as object) }) : undefined,
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`GAS upstream error (${response.status})`);
  }

  const json = await response.json();
  return {
    ...json,
    source: 'google-apps-script',
  };
}

function dispatchEmulator(action: string, query: Record<string, string>, body: Record<string, unknown>) {
  switch (action) {
    case 'health':
      return emulator.health();
    case 'hotels':
      return emulator.getHotels();
    case 'hotelAvailability':
      return emulator.getHotelAvailability(
        query.hotelId ?? '',
        query.checkIn,
        query.checkOut,
        Number(query.guests ?? 1)
      );
    case 'stadiumEvents':
      return emulator.getStadiumEvents();
    case 'stadiumSeats':
      return emulator.getStadiumSeatMap(query.eventId ?? '', query.sectionId);
    case 'trainSchedules':
      return emulator.getTrainSchedules(query.departureStationId, query.arrivalStationId, query.departureDate);
    case 'trainSeats':
      return emulator.getTrainSeatMap(query.scheduleId ?? '', query.coachId);
    case 'bookingHistory':
      return emulator.getBookingHistory(query.email);
    case 'bookingDetail':
      return emulator.getBookingDetail(query.bookingReference ?? '');
    case 'createBooking':
      return emulator.createBooking(body as never);
    case 'cancelBooking':
      return emulator.cancelBooking(String(body.bookingReference ?? query.bookingReference ?? ''));
    default:
      return {
        ok: false,
        source: 'local-gas-emulator',
        timestamp: new Date().toISOString(),
        error: `Unsupported action: ${action}`,
      };
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (_req, res) => {
    try {
      const upstream = await forwardToGas('GET', 'health', {});
      if (upstream) {
        return res.json(upstream);
      }
      return res.json(emulator.health());
    } catch (error) {
      return res.status(502).json({
        ok: false,
        error: error instanceof Error ? error.message : 'Health check failed',
      });
    }
  });

  app.all('/api/gas', async (req, res) => {
    const action = String(req.query.action ?? req.body?.action ?? '').trim();
    if (!action) {
      return res.status(400).json({ ok: false, error: 'Missing required action parameter.' });
    }

    const queryParams: Record<string, string> = {};
    for (const [key, val] of Object.entries(req.query)) {
      if (typeof val === 'string') {
        queryParams[key] = val;
      }
    }

    try {
      const method = req.method === 'POST' ? 'POST' : 'GET';
      const upstream = await forwardToGas(method, action, queryParams, req.body);
      if (upstream) {
        return res.json(upstream);
      }
      const localResult = dispatchEmulator(action, queryParams, (req.body ?? {}) as Record<string, unknown>);
      return res.status(localResult.ok ? 200 : 400).json(localResult);
    } catch (error) {
      return res.status(502).json({
        ok: false,
        source: GAS_WEBAPP_URL ? 'google-apps-script' : 'local-gas-emulator',
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Upstream GAS request failed',
      });
    }
  });

  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NEXORA 3D BOOKING server listening on http://localhost:${PORT}`);
  });
}

startServer();
