import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  HOTEL_INFO,
  INITIAL_SPECIAL_EVENTS,
  ROOM_CLASSES,
  type GuestSessionInfo,
  type HotelSpecialEvent,
  type PaymentMethod,
  type PaymentStatus,
  type PhysicalRoom,
  type PhysicalRoomStatus,
  type ReservationRecord,
  type ReservationStatus,
  type RoomClassId,
} from './src/data/hotelData.ts';

interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  topic: string;
  message: string;
  createdAt: string;
}

interface PmsSyncLog {
  id: string;
  direction: 'outbound' | 'inbound' | 'manual';
  summary: string;
  timestamp: string;
  success: boolean;
}

interface StoredGuestSession extends GuestSessionInfo {
  tokenHash: string;
}

interface HotelStore {
  rooms: PhysicalRoom[];
  reservations: ReservationRecord[];
  contacts: ContactInquiry[];
  events: HotelSpecialEvent[];
  pmsConfig: {
    providerName: string;
    webhookUrl: string;
    lastSyncedAt: string | null;
    claimedPasscodeHash: string | null;
    claimedPasscodeSalt: string | null;
  };
  pmsLogs: PmsSyncLog[];
  guestSessions: StoredGuestSession[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'hotel-store.json');

function buildInitialRooms(): PhysicalRoom[] {
  const rooms: PhysicalRoom[] = [];
  for (const spec of ROOM_CLASSES) {
    for (const num of spec.roomNumbers) {
      rooms.push({
        roomNumber: num,
        roomClass: spec.id,
        wing: spec.wing,
        status: 'available',
      });
    }
  }
  return rooms;
}

function loadStore(): HotelStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<HotelStore>;
      return {
        rooms: Array.isArray(parsed.rooms) && parsed.rooms.length === 12 ? parsed.rooms : buildInitialRooms(),
        reservations: Array.isArray(parsed.reservations) ? parsed.reservations : [],
        contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
        events: Array.isArray(parsed.events) && parsed.events.length > 0 ? parsed.events : [...INITIAL_SPECIAL_EVENTS],
        pmsConfig: {
          providerName: parsed.pmsConfig?.providerName || 'Zioelite Direct PMS Bridge',
          webhookUrl: parsed.pmsConfig?.webhookUrl || '',
          lastSyncedAt: parsed.pmsConfig?.lastSyncedAt || null,
          claimedPasscodeHash: parsed.pmsConfig?.claimedPasscodeHash || null,
          claimedPasscodeSalt: parsed.pmsConfig?.claimedPasscodeSalt || null,
        },
        pmsLogs: Array.isArray(parsed.pmsLogs) ? parsed.pmsLogs : [],
        guestSessions: Array.isArray(parsed.guestSessions) ? parsed.guestSessions : [],
      };
    }
  } catch {
    // Fall back to fresh store if corrupted
  }
  return {
    rooms: buildInitialRooms(),
    reservations: [],
    contacts: [],
    events: [...INITIAL_SPECIAL_EVENTS],
    pmsConfig: {
      providerName: 'Zioelite Direct PMS Bridge',
      webhookUrl: '',
      lastSyncedAt: null,
      claimedPasscodeHash: null,
      claimedPasscodeSalt: null,
    },
    pmsLogs: [
      {
        id: 'log-init',
        direction: 'manual',
        summary: '12-room inventory initialized (4 Executive, 4 Standard, 4 Deluxe).',
        timestamp: new Date().toISOString(),
        success: true,
      },
    ],
    guestSessions: [],
  };
}

let store: HotelStore = loadStore();

function saveStore(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to persist hotel store:', err);
  }
}

// Ephemeral in-memory PMS staff bearer sessions
const pmsStaffTokens = new Map<string, { createdAt: number }>();

function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

function isSafeWebhookUrl(rawUrl: string): boolean {
  if (!rawUrl) return true;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.endsWith('.localhost')
    ) {
      return false;
    }
    const ipType = net.isIP(host);
    if (ipType === 4) {
      const parts = host.split('.').map(Number);
      if (
        parts[0] === 127 ||
        parts[0] === 10 ||
        parts[0] === 0 ||
        (parts[0] === 169 && parts[1] === 254) ||
        (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
        (parts[0] === 192 && parts[1] === 168)
      ) {
        return false;
      }
    }
    if (ipType === 6) {
      const normalized = host.toLowerCase();
      if (normalized === '::1' || normalized.startsWith('fc') || normalized.startsWith('fd') || normalized.startsWith('fe80')) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function parseIsoDate(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const d = new Date(`${dateStr}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function datesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  return startA < endB && startB < endA;
}

function getAvailableRoomsForClass(roomClass: RoomClassId, checkIn: string, checkOut: string): PhysicalRoom[] {
  const reservedRoomNumbers = new Set(
    store.reservations
      .filter(
        (r) =>
          r.roomClass === roomClass &&
          r.status !== 'cancelled' &&
          r.status !== 'checked_out' &&
          datesOverlap(r.checkIn, r.checkOut, checkIn, checkOut)
      )
      .map((r) => r.assignedRoomNumber)
  );

  return store.rooms.filter(
    (room) =>
      room.roomClass === roomClass &&
      room.status !== 'maintenance' &&
      !reservedRoomNumbers.has(room.roomNumber)
  );
}

function syncPhysicalRoomOccupancy(): void {
  const activeByRoom = new Map<string, ReservationRecord>();
  for (const res of store.reservations) {
    if (res.status === 'checked_in') {
      activeByRoom.set(res.assignedRoomNumber, res);
    }
  }
  store.rooms = store.rooms.map((room) => {
    const active = activeByRoom.get(room.roomNumber);
    if (active) {
      return { ...room, status: 'occupied', currentReservationCode: active.confirmationCode };
    }
    if (room.status === 'occupied') {
      return { ...room, status: 'available', currentReservationCode: undefined };
    }
    return room;
  });
}

// SSE client registry
const sseClients = new Set<Response>();

function broadcastSseEvent(eventType: string, payload: Record<string, unknown>): void {
  const data = `event: ${eventType}\ndata: ${JSON.stringify({
    ...payload,
    timestamp: new Date().toISOString(),
  })}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(data);
    } catch {
      sseClients.delete(client);
    }
  }
}

function escapeCsvCell(value: string | number): string {
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatIcsDate(isoDate: string): string {
  return isoDate.replace(/-/g, '');
}

async function dispatchOutboundPmsWebhook(event: string, data: Record<string, unknown>): Promise<boolean> {
  const url = store.pmsConfig.webhookUrl;
  if (!url || !isSafeWebhookUrl(url)) return false;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Zioelite-Event': event,
      },
      body: JSON.stringify({
        hotel: HOTEL_INFO.name,
        event,
        timestamp: new Date().toISOString(),
        data,
      }),
      signal: controller.signal,
    });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

interface AuthedGuestRequest extends Request {
  guestSession?: StoredGuestSession;
}

function requireGuestSession(req: AuthedGuestRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: 'Guest session token required.' });
    return;
  }
  const hashed = hashToken(token);
  const found = store.guestSessions.find((s) => timingSafeCompare(s.tokenHash, hashed));
  if (!found) {
    res.status(401).json({ error: 'Invalid or expired guest session.' });
    return;
  }
  req.guestSession = found;
  next();
}

function requirePmsStaff(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  if (!token || !pmsStaffTokens.has(token)) {
    res.status(401).json({ error: 'PMS staff authentication required.' });
    return;
  }
  next();
}

function publicSessionView(session: StoredGuestSession): GuestSessionInfo {
  return {
    sessionId: session.sessionId,
    guestCode: session.guestCode,
    displayName: session.displayName,
    email: session.email,
    phone: session.phone,
    signedInAt: session.signedInAt,
    autoLoggedIn: session.autoLoggedIn,
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hotel: HOTEL_INFO.name, roomsTotal: HOTEL_INFO.totalRooms });
  });

  // Real-time Server-Sent Events stream (reservation status updates + special hotel events)
  app.get('/api/events/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    res.write(
      `event: connected\ndata: ${JSON.stringify({
        message: 'Connected to Zioelite Luxury Hotel real-time updates.',
        timestamp: new Date().toISOString(),
      })}\n\n`
    );

    sseClients.add(res);
    const heartbeat = setInterval(() => {
      try {
        res.write(': keep-alive\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  // Automatic Guest Login after 7-second Logo Splash
  app.post('/api/session/auto', (_req, res) => {
    const rawToken = crypto.randomBytes(24).toString('hex');
    const guestNum = crypto.randomInt(1000, 9999);
    const session: StoredGuestSession = {
      sessionId: crypto.randomUUID(),
      guestCode: `ZLH-G${guestNum}`,
      displayName: 'Zioelite Guest',
      email: '',
      phone: '',
      signedInAt: new Date().toISOString(),
      autoLoggedIn: true,
      tokenHash: hashToken(rawToken),
    };

    // Keep last 120 sessions bounded
    store.guestSessions = [session, ...store.guestSessions.slice(0, 119)];
    saveStore();

    res.status(201).json({
      token: rawToken,
      session: publicSessionView(session),
    });
  });

  app.patch('/api/session/profile', requireGuestSession, (req: AuthedGuestRequest, res) => {
    const session = req.guestSession!;
    const displayName = cleanString(req.body?.displayName, 80);
    const email = cleanString(req.body?.email, 120);
    const phone = cleanString(req.body?.phone, 32);

    if (displayName) session.displayName = displayName;
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) session.email = email;
    if (phone) session.phone = phone;
    saveStore();

    res.json({ session: publicSessionView(session) });
  });

  // Live 12-room availability lookup
  app.get('/api/hotel/availability', (req, res) => {
    const today = new Date();
    const tomorrow = new Date(today.getTime() + 86400000);
    const defaultIn = today.toISOString().slice(0, 10);
    const defaultOut = tomorrow.toISOString().slice(0, 10);

    const checkIn = cleanString(req.query.checkIn, 10) || defaultIn;
    const checkOut = cleanString(req.query.checkOut, 10) || defaultOut;

    const dIn = parseIsoDate(checkIn);
    const dOut = parseIsoDate(checkOut);
    if (!dIn || !dOut || dOut <= dIn) {
      res.status(400).json({ error: 'Check-out date must be after check-in date.' });
      return;
    }

    const availability = ROOM_CLASSES.map((spec) => {
      const openRooms = getAvailableRoomsForClass(spec.id, checkIn, checkOut);
      return {
        roomClass: spec.id,
        name: spec.name,
        pricePerNight: spec.pricePerNight,
        totalRooms: spec.roomCount,
        availableCount: openRooms.length,
        availableRoomNumbers: openRooms.map((r) => r.roomNumber),
      };
    });

    res.json({
      checkIn,
      checkOut,
      totalHotelRooms: HOTEL_INFO.totalRooms,
      totalAvailable: availability.reduce((acc, item) => acc + item.availableCount, 0),
      availability,
    });
  });

  // Guest Reservations (scoped strictly to the logged-in guest session)
  app.get('/api/reservations', requireGuestSession, (req: AuthedGuestRequest, res) => {
    const session = req.guestSession!;
    const mine = store.reservations.filter((r) => r.guestSessionId === session.sessionId);
    res.json({ reservations: mine });
  });

  app.post('/api/reservations', requireGuestSession, async (req: AuthedGuestRequest, res) => {
    const session = req.guestSession!;
    const guestName = cleanString(req.body?.guestName, 100);
    const guestEmail = cleanString(req.body?.guestEmail, 120);
    const guestPhone = cleanString(req.body?.guestPhone, 36);
    const roomClass = cleanString(req.body?.roomClass, 20) as RoomClassId;
    const checkIn = cleanString(req.body?.checkIn, 10);
    const checkOut = cleanString(req.body?.checkOut, 10);
    const guestsCount = Number(req.body?.guestsCount || 1);
    const specialRequests = cleanString(req.body?.specialRequests, 400);
    const rawPaymentMethod = cleanString(req.body?.paymentMethod, 20);
    const paymentMethod: PaymentMethod = rawPaymentMethod === 'card' ? 'card' : 'transfer';
    const paymentReference = cleanString(req.body?.paymentReference, 80);
    const paymentStatus: PaymentStatus =
      paymentMethod === 'card' ? 'pay_on_arrival' : 'pending_verification';

    const spec = ROOM_CLASSES.find((c) => c.id === roomClass);
    if (!spec) {
      res.status(400).json({ error: 'Please select Executive, Standard, or Deluxe room class.' });
      return;
    }
    if (!guestName || guestName.length < 2) {
      res.status(400).json({ error: 'Please provide the guest full name.' });
      return;
    }
    if (!guestEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (!guestPhone || guestPhone.length < 7) {
      res.status(400).json({ error: 'Please provide a valid phone or WhatsApp number.' });
      return;
    }

    const dIn = parseIsoDate(checkIn);
    const dOut = parseIsoDate(checkOut);
    if (!dIn || !dOut || dOut <= dIn) {
      res.status(400).json({ error: 'Check-out date must be after check-in date.' });
      return;
    }

    const nights = Math.max(1, Math.round((dOut.getTime() - dIn.getTime()) / 86400000));
    if (nights > 60) {
      res.status(400).json({ error: 'Online stays are limited to 60 nights. Contact concierge for extended stays.' });
      return;
    }

    const openRooms = getAvailableRoomsForClass(spec.id, checkIn, checkOut);
    if (openRooms.length === 0) {
      res.status(409).json({
        error: `All ${spec.roomCount} ${spec.name}s are booked for those dates. Please try another room class or date range.`,
      });
      return;
    }

    const assignedRoom = openRooms[0];
    const confirmationCode = `ZLH-${new Date().getFullYear()}-${crypto.randomInt(10000, 99999)}`;
    const now = new Date().toISOString();

    const reservation: ReservationRecord = {
      id: crypto.randomUUID(),
      confirmationCode,
      guestSessionId: session.sessionId,
      guestName,
      guestEmail,
      guestPhone,
      roomClass: spec.id,
      roomClassName: spec.name,
      assignedRoomNumber: assignedRoom.roomNumber,
      checkIn,
      checkOut,
      nights,
      guestsCount: Math.min(Math.max(1, Number.isFinite(guestsCount) ? guestsCount : 1), spec.maxGuests),
      nightlyRate: spec.pricePerNight,
      totalAmount: spec.pricePerNight * nights,
      paymentMethod,
      paymentStatus,
      paymentReference: paymentReference || undefined,
      specialRequests,
      status: 'confirmed',
      pmsSyncStatus: 'synced',
      createdAt: now,
      updatedAt: now,
    };

    // Update guest profile for convenience
    session.displayName = guestName;
    session.email = guestEmail;
    session.phone = guestPhone;

    store.reservations.unshift(reservation);

    // Push to configured external PMS webhook if configured
    if (store.pmsConfig.webhookUrl) {
      const pushed = await dispatchOutboundPmsWebhook('reservation.created', {
        confirmationCode: reservation.confirmationCode,
        roomClass: reservation.roomClassName,
        roomNumber: reservation.assignedRoomNumber,
        checkIn: reservation.checkIn,
        checkOut: reservation.checkOut,
        totalAmount: reservation.totalAmount,
        status: reservation.status,
      });
      reservation.pmsSyncStatus = pushed ? 'external_pushed' : 'synced';
      store.pmsLogs.unshift({
        id: crypto.randomUUID(),
        direction: 'outbound',
        summary: pushed
          ? `Pushed ${reservation.confirmationCode} (Room ${reservation.assignedRoomNumber}) to ${store.pmsConfig.providerName}.`
          : `Queued ${reservation.confirmationCode} locally; outbound webhook unreachable.`,
        timestamp: new Date().toISOString(),
        success: pushed,
      });
    } else {
      store.pmsLogs.unshift({
        id: crypto.randomUUID(),
        direction: 'inbound',
        summary: `New direct booking ${reservation.confirmationCode} assigned to Room ${reservation.assignedRoomNumber}.`,
        timestamp: new Date().toISOString(),
        success: true,
      });
    }

    store.pmsLogs = store.pmsLogs.slice(0, 40);
    saveStore();

    broadcastSseEvent('reservation_update', {
      confirmationCode: reservation.confirmationCode,
      roomNumber: reservation.assignedRoomNumber,
      roomClassName: reservation.roomClassName,
      status: reservation.status,
      title: 'Reservation Confirmed',
      message: `Booking ${reservation.confirmationCode} confirmed for ${reservation.roomClassName} (Room ${reservation.assignedRoomNumber}).`,
    });

    res.status(201).json({ reservation, session: publicSessionView(session) });
  });

  app.patch('/api/reservations/:id', requireGuestSession, (req: AuthedGuestRequest, res) => {
    const session = req.guestSession!;
    const target = store.reservations.find(
      (r) => r.id === req.params.id && r.guestSessionId === session.sessionId
    );
    if (!target) {
      res.status(404).json({ error: 'Reservation not found.' });
      return;
    }

    const action = cleanString(req.body?.action, 24);
    if (action === 'cancel') {
      target.status = 'cancelled';
      target.updatedAt = new Date().toISOString();
      syncPhysicalRoomOccupancy();
      store.pmsLogs.unshift({
        id: crypto.randomUUID(),
        direction: 'inbound',
        summary: `Guest cancelled booking ${target.confirmationCode} (Room ${target.assignedRoomNumber} released).`,
        timestamp: target.updatedAt,
        success: true,
      });
      saveStore();

      broadcastSseEvent('reservation_update', {
        confirmationCode: target.confirmationCode,
        roomNumber: target.assignedRoomNumber,
        roomClassName: target.roomClassName,
        status: target.status,
        title: 'Reservation Cancelled',
        message: `Booking ${target.confirmationCode} has been cancelled and synced with front desk.`,
      });

      res.json({ reservation: target });
      return;
    }

    const specialRequests = cleanString(req.body?.specialRequests, 400);
    target.specialRequests = specialRequests;
    target.updatedAt = new Date().toISOString();
    saveStore();
    res.json({ reservation: target });
  });

  // Direct Contact Form
  app.post('/api/contact', (req, res) => {
    const name = cleanString(req.body?.name, 100);
    const email = cleanString(req.body?.email, 120);
    const phone = cleanString(req.body?.phone, 36);
    const topic = cleanString(req.body?.topic, 60) || 'General Inquiry';
    const message = cleanString(req.body?.message, 1200);

    if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) {
      res.status(400).json({ error: 'Please complete your name, valid email, and message.' });
      return;
    }

    const inquiry: ContactInquiry = {
      id: `INQ-${crypto.randomInt(1000, 9999)}`,
      name,
      email,
      phone,
      topic,
      message,
      createdAt: new Date().toISOString(),
    };
    store.contacts.unshift(inquiry);
    store.contacts = store.contacts.slice(0, 100);
    saveStore();

    res.status(201).json({ inquiry });
  });

  // Special Hotel Events & Push Alerts
  app.get('/api/events', (_req, res) => {
    res.json({ events: store.events });
  });

  // PMS Authentication (env passcode or first-run claim hashed via scrypt)
  app.get('/api/pms/auth/status', (_req, res) => {
    const envPasscode = (process.env.PMS_ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0) {
      res.json({ configured: true, mode: 'env' });
      return;
    }
    if (store.pmsConfig.claimedPasscodeHash && store.pmsConfig.claimedPasscodeSalt) {
      res.json({ configured: true, mode: 'claimed' });
      return;
    }
    res.json({ configured: false, mode: 'unclaimed' });
  });

  app.post('/api/pms/auth/claim', (req, res) => {
    const envPasscode = (process.env.PMS_ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0 || store.pmsConfig.claimedPasscodeHash) {
      res.status(409).json({ error: 'PMS staff passcode has already been configured.' });
      return;
    }
    const passcode = cleanString(req.body?.passcode, 64);
    if (passcode.length < 6) {
      res.status(400).json({ error: 'Choose a staff passcode of at least 6 characters.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    store.pmsConfig.claimedPasscodeSalt = salt;
    store.pmsConfig.claimedPasscodeHash = hashPasscode(passcode, salt);
    saveStore();

    const staffToken = crypto.randomBytes(24).toString('hex');
    pmsStaffTokens.set(staffToken, { createdAt: Date.now() });
    res.status(201).json({ token: staffToken });
  });

  app.post('/api/pms/auth/login', (req, res) => {
    const passcode = cleanString(req.body?.passcode, 64);
    const envPasscode = (process.env.PMS_ADMIN_PASSCODE || '').trim();

    let valid = false;
    if (envPasscode.length > 0) {
      valid = timingSafeCompare(passcode, envPasscode);
    } else if (store.pmsConfig.claimedPasscodeHash && store.pmsConfig.claimedPasscodeSalt) {
      const candidate = hashPasscode(passcode, store.pmsConfig.claimedPasscodeSalt);
      valid = timingSafeCompare(candidate, store.pmsConfig.claimedPasscodeHash);
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect PMS staff passcode.' });
      return;
    }

    const staffToken = crypto.randomBytes(24).toString('hex');
    pmsStaffTokens.set(staffToken, { createdAt: Date.now() });
    res.json({ token: staffToken });
  });

  // Protected PMS Management & Sync Endpoints
  app.get('/api/pms/overview', requirePmsStaff, (_req, res) => {
    syncPhysicalRoomOccupancy();
    res.json({
      hotel: HOTEL_INFO.name,
      rooms: store.rooms,
      reservations: store.reservations,
      contactsCount: store.contacts.length,
      pmsConfig: {
        providerName: store.pmsConfig.providerName,
        webhookUrl: store.pmsConfig.webhookUrl,
        lastSyncedAt: store.pmsConfig.lastSyncedAt,
      },
      pmsLogs: store.pmsLogs.slice(0, 20),
    });
  });

  app.post('/api/pms/config', requirePmsStaff, (req, res) => {
    const providerName = cleanString(req.body?.providerName, 80) || 'Zioelite Direct PMS Bridge';
    const webhookUrl = cleanString(req.body?.webhookUrl, 300);

    if (webhookUrl && !isSafeWebhookUrl(webhookUrl)) {
      res.status(400).json({
        error: 'Webhook URL must be a valid public http(s) endpoint (private or local addresses are blocked).',
      });
      return;
    }

    store.pmsConfig.providerName = providerName;
    store.pmsConfig.webhookUrl = webhookUrl;
    store.pmsLogs.unshift({
      id: crypto.randomUUID(),
      direction: 'manual',
      summary: `Updated PMS integration profile (${providerName}).`,
      timestamp: new Date().toISOString(),
      success: true,
    });
    saveStore();

    res.json({
      pmsConfig: {
        providerName: store.pmsConfig.providerName,
        webhookUrl: store.pmsConfig.webhookUrl,
        lastSyncedAt: store.pmsConfig.lastSyncedAt,
      },
    });
  });

  app.post('/api/pms/sync', requirePmsStaff, async (_req, res) => {
    const now = new Date().toISOString();
    let outboundNote = 'Local 12-room ledger reconciled.';
    let success = true;

    if (store.pmsConfig.webhookUrl) {
      const ok = await dispatchOutboundPmsWebhook('pms.full_sync', {
        roomsCount: store.rooms.length,
        activeReservations: store.reservations.filter((r) => r.status !== 'cancelled').length,
      });
      success = ok;
      outboundNote = ok
        ? `Synced ${store.reservations.length} reservations with ${store.pmsConfig.providerName}.`
        : `Local ledger synced; external webhook at ${store.pmsConfig.providerName} did not respond.`;
    }

    store.pmsConfig.lastSyncedAt = now;
    store.pmsLogs.unshift({
      id: crypto.randomUUID(),
      direction: store.pmsConfig.webhookUrl ? 'outbound' : 'manual',
      summary: outboundNote,
      timestamp: now,
      success,
    });
    store.pmsLogs = store.pmsLogs.slice(0, 40);
    saveStore();

    broadcastSseEvent('pms_sync', {
      title: 'PMS Synchronized',
      message: outboundNote,
      lastSyncedAt: now,
    });

    res.json({
      lastSyncedAt: now,
      summary: outboundNote,
      success,
      pmsLogs: store.pmsLogs.slice(0, 20),
    });
  });

  app.patch('/api/pms/reservations/:id/status', requirePmsStaff, (req, res) => {
    const allowed: ReservationStatus[] = [
      'confirmed',
      'room_assigned',
      'checked_in',
      'checked_out',
      'cancelled',
    ];
    const allowedPayments: PaymentStatus[] = ['pending_verification', 'paid', 'pay_on_arrival'];
    const nextStatus = cleanString(req.body?.status, 24) as ReservationStatus;
    const nextPaymentStatus = cleanString(req.body?.paymentStatus, 24) as PaymentStatus;
    const assignedRoomNumber = cleanString(req.body?.assignedRoomNumber, 10);

    if (nextStatus && !allowed.includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid reservation status.' });
      return;
    }
    if (nextPaymentStatus && !allowedPayments.includes(nextPaymentStatus)) {
      res.status(400).json({ error: 'Invalid payment status.' });
      return;
    }

    const target = store.reservations.find((r) => r.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Reservation not found.' });
      return;
    }

    if (nextStatus) target.status = nextStatus;
    if (nextPaymentStatus) target.paymentStatus = nextPaymentStatus;
    if (assignedRoomNumber && store.rooms.some((rm) => rm.roomNumber === assignedRoomNumber)) {
      target.assignedRoomNumber = assignedRoomNumber;
    }
    target.updatedAt = new Date().toISOString();
    syncPhysicalRoomOccupancy();

    const statusLabels: Record<ReservationStatus, string> = {
      confirmed: 'Confirmed',
      room_assigned: 'Room Ready & Assigned',
      checked_in: 'Checked In',
      checked_out: 'Checked Out',
      cancelled: 'Cancelled',
    };

    const paymentLabels: Record<PaymentStatus, string> = {
      paid: 'Payment Verified (Paid)',
      pending_verification: 'Awaiting Transfer Verification',
      pay_on_arrival: 'Card Payment at Desk',
    };

    const summaryNote = nextPaymentStatus
      ? `PMS updated ${target.confirmationCode} payment → ${paymentLabels[nextPaymentStatus]}.`
      : `PMS updated ${target.confirmationCode} → ${statusLabels[target.status]} (Room ${target.assignedRoomNumber}).`;

    store.pmsLogs.unshift({
      id: crypto.randomUUID(),
      direction: 'manual',
      summary: summaryNote,
      timestamp: target.updatedAt,
      success: true,
    });
    saveStore();

    broadcastSseEvent('reservation_update', {
      confirmationCode: target.confirmationCode,
      roomNumber: target.assignedRoomNumber,
      roomClassName: target.roomClassName,
      status: target.status,
      paymentStatus: target.paymentStatus,
      title: nextPaymentStatus === 'paid' ? 'Payment Verified' : `Booking ${statusLabels[target.status]}`,
      message:
        nextPaymentStatus === 'paid'
          ? `Payment for reservation ${target.confirmationCode} has been verified by Zioelite Front Desk.`
          : `Reservation ${target.confirmationCode} is now "${statusLabels[target.status]}" for Room ${target.assignedRoomNumber}.`,
    });

    res.json({ reservation: target, rooms: store.rooms });
  });

  app.patch('/api/pms/rooms/:roomNumber', requirePmsStaff, (req, res) => {
    const allowed: PhysicalRoomStatus[] = ['available', 'occupied', 'housekeeping', 'maintenance'];
    const status = cleanString(req.body?.status, 24) as PhysicalRoomStatus;
    if (!allowed.includes(status)) {
      res.status(400).json({ error: 'Invalid room status.' });
      return;
    }
    const room = store.rooms.find((r) => r.roomNumber === req.params.roomNumber);
    if (!room) {
      res.status(404).json({ error: 'Room not found.' });
      return;
    }
    room.status = status;
    store.pmsLogs.unshift({
      id: crypto.randomUUID(),
      direction: 'manual',
      summary: `Room ${room.roomNumber} marked as ${status}.`,
      timestamp: new Date().toISOString(),
      success: true,
    });
    saveStore();
    res.json({ room, rooms: store.rooms });
  });

  // Broadcast Special Event Push Notification (staff)
  app.post('/api/events/broadcast', requirePmsStaff, (req, res) => {
    const title = cleanString(req.body?.title, 100);
    const venue = cleanString(req.body?.venue, 32) as 'Bush Bar' | 'VIP Bar' | 'Restaurant';
    const schedule = cleanString(req.body?.schedule, 80) || 'Tonight · Special Edition';
    const description = cleanString(req.body?.description, 260);

    if (!title || !description) {
      res.status(400).json({ error: 'Event title and description are required.' });
      return;
    }

    const safeVenue: 'Bush Bar' | 'VIP Bar' | 'Restaurant' =
      venue === 'VIP Bar' || venue === 'Restaurant' || venue === 'Bush Bar' ? venue : 'Bush Bar';

    const eventItem: HotelSpecialEvent = {
      id: `evt-${Date.now()}`,
      title,
      schedule,
      venue: safeVenue,
      description,
      highlight: 'Live announcement from Zioelite Concierge',
    };

    store.events.unshift(eventItem);
    store.events = store.events.slice(0, 12);
    saveStore();

    broadcastSseEvent('special_event', {
      event: eventItem,
      title: `Special Event · ${safeVenue}`,
      message: `${title} — ${description}`,
    });

    res.status(201).json({ event: eventItem });
  });

  // Export PMS Calendar (.ics) & CSV
  app.get('/api/pms/export.ics', requirePmsStaff, (_req, res) => {
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Zioelite Luxury Hotel//PMS Sync//EN',
      'CALSCALE:GREGORIAN',
      'X-WR-CALNAME:Zioelite Luxury Hotel Reservations',
    ];
    for (const r of store.reservations.filter((item) => item.status !== 'cancelled')) {
      lines.push('BEGIN:VEVENT');
      lines.push(`UID:${r.confirmationCode}@zioeliteluxuryhotel.uyo`);
      lines.push(`DTSTART;VALUE=DATE:${formatIcsDate(r.checkIn)}`);
      lines.push(`DTEND;VALUE=DATE:${formatIcsDate(r.checkOut)}`);
      lines.push(`SUMMARY:${r.roomClassName} (Room ${r.assignedRoomNumber}) - ${r.guestName}`);
      lines.push(`DESCRIPTION:Code ${r.confirmationCode} | Guests: ${r.guestsCount} | Total: NGN ${r.totalAmount} | Status: ${r.status}`);
      lines.push('END:VEVENT');
    }
    lines.push('END:VCALENDAR');

    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="zioelite-pms-reservations.ics"');
    res.send(lines.join('\r\n'));
  });

  app.get('/api/pms/export.csv', requirePmsStaff, (_req, res) => {
    const header = [
      'ConfirmationCode',
      'GuestName',
      'GuestEmail',
      'GuestPhone',
      'RoomClass',
      'RoomNumber',
      'CheckIn',
      'CheckOut',
      'Nights',
      'Guests',
      'TotalNGN',
      'PaymentMethod',
      'PaymentStatus',
      'PaymentReference',
      'Status',
      'CreatedAt',
    ].join(',');

    const rows = store.reservations.map((r) =>
      [
        r.confirmationCode,
        r.guestName,
        r.guestEmail,
        r.guestPhone,
        r.roomClassName,
        r.assignedRoomNumber,
        r.checkIn,
        r.checkOut,
        r.nights,
        r.guestsCount,
        r.totalAmount,
        r.paymentMethod || 'transfer',
        r.paymentStatus || 'pending_verification',
        r.paymentReference || '',
        r.status,
        r.createdAt,
      ]
        .map(escapeCsvCell)
        .join(',')
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="zioelite-pms-reservations.csv"');
    res.send([header, ...rows].join('\n'));
  });

  // Inbound External PMS Webhook (authenticated via X-PMS-Webhook-Secret)
  app.post('/api/pms/webhook', (req, res) => {
    const configuredSecret = (process.env.PMS_WEBHOOK_SECRET || '').trim();
    if (!configuredSecret) {
      res.status(503).json({ error: 'Inbound PMS webhook secret is not configured in server secrets.' });
      return;
    }
    const provided = cleanString(req.headers['x-pms-webhook-secret'], 128);
    if (!provided || !timingSafeCompare(provided, configuredSecret)) {
      res.status(401).json({ error: 'Invalid PMS webhook signature.' });
      return;
    }

    const confirmationCode = cleanString(req.body?.confirmationCode, 40);
    const status = cleanString(req.body?.status, 24) as ReservationStatus;
    const roomNumber = cleanString(req.body?.roomNumber, 10);

    const target = store.reservations.find((r) => r.confirmationCode === confirmationCode);
    if (!target) {
      res.status(404).json({ error: 'Matching reservation not found.' });
      return;
    }

    const allowed: ReservationStatus[] = ['confirmed', 'room_assigned', 'checked_in', 'checked_out', 'cancelled'];
    if (allowed.includes(status)) target.status = status;
    if (roomNumber && store.rooms.some((r) => r.roomNumber === roomNumber)) {
      target.assignedRoomNumber = roomNumber;
    }
    target.updatedAt = new Date().toISOString();
    syncPhysicalRoomOccupancy();

    store.pmsLogs.unshift({
      id: crypto.randomUUID(),
      direction: 'inbound',
      summary: `External PMS webhook updated ${target.confirmationCode} → ${target.status}.`,
      timestamp: target.updatedAt,
      success: true,
    });
    saveStore();

    broadcastSseEvent('reservation_update', {
      confirmationCode: target.confirmationCode,
      roomNumber: target.assignedRoomNumber,
      roomClassName: target.roomClassName,
      status: target.status,
      title: 'Front Desk Update',
      message: `PMS updated reservation ${target.confirmationCode} to ${target.status.replace('_', ' ')}.`,
    });

    res.json({ ok: true, reservation: target });
  });

  // Mount Vite middleware in development or static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Zioelite Luxury Hotel server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
