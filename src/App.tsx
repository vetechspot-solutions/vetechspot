import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  Bell,
  Menu,
  Moon,
  Server,
  Sun,
  UserCheck,
  WifiOff,
  X,
} from 'lucide-react';
import {
  HOTEL_INFO,
  HOTEL_PHOTOS,
  INITIAL_SPECIAL_EVENTS,
  OFFICIAL_BANK_ACCOUNT,
  ROOM_CLASSES,
  type GuestSessionInfo,
  type HotelSpecialEvent,
  type PaymentMethod,
  type ReservationRecord,
  type RoomClassId,
} from './data/hotelData';
import { LogoSplash } from './components/LogoSplash';
import { HeroBannerSlider } from './components/HeroBannerSlider';
import { AboutZioeliteSection } from './components/AboutZioeliteSection';
import {
  RoomsAndAmenitiesSection,
  type ClassAvailability,
} from './components/RoomsAndAmenitiesSection';
import { FacilitiesAndGallerySection } from './components/FacilitiesAndGallerySection';
import { ReservationEngineSection } from './components/ReservationEngineSection';
import { TestimonialsAndContactSection } from './components/TestimonialsAndContactSection';
import { WhatsAppChatWidget } from './components/WhatsAppChatWidget';
import { PmsSyncModal } from './components/PmsSyncModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { HotelImage } from './components/HotelImage';
import { useOnlineStatus } from './hooks/useOnlineStatus';

interface ToastNotification {
  id: string;
  title: string;
  message: string;
  time: string;
}

interface OfflineBookingDraft {
  localId: string;
  confirmationCode: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  roomClass: RoomClassId;
  checkIn: string;
  checkOut: string;
  guestsCount: number;
  paymentMethod: PaymentMethod;
  paymentReference: string;
  specialRequests: string;
  createdAt: string;
}

const OFFLINE_BOOKINGS_KEY = 'zioelite_offline_bookings';
const CACHED_EVENTS_KEY = 'zioelite_cached_events';
const THEME_STORAGE_KEY = 'zioelite_theme';

function isoOffsetDate(daysFromNow: number): string {
  const d = new Date(Date.now() + daysFromNow * 86400000);
  return d.toISOString().slice(0, 10);
}

export default function App() {
  const isOnline = useOnlineStatus();

  // 7-second animated logo intro
  const [showSplash, setShowSplash] = useState(true);

  // Dual-Theme Dark / Light Mode (default dark for luxury & battery efficiency)
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light') return false;
    return true;
  });

  // Mobile nav menu
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Automatic Guest Session (Bearer token strictly in React memory)
  const [guestToken, setGuestToken] = useState<string | null>(null);
  const [guestSession, setGuestSession] = useState<GuestSessionInfo | null>(null);

  // Booking Dates & Room Selection
  const [checkIn, setCheckIn] = useState<string>(() => isoOffsetDate(0));
  const [checkOut, setCheckOut] = useState<string>(() => isoOffsetDate(2));
  const [selectedRoomClass, setSelectedRoomClass] = useState<RoomClassId>('executive');
  const [guestsCount, setGuestsCount] = useState<number>(2);

  // Live 12-Room Availability
  const [availabilityMap, setAvailabilityMap] = useState<Record<RoomClassId, ClassAvailability>>({
    executive: { roomClass: 'executive', availableCount: 4, totalRooms: 4 },
    standard: { roomClass: 'standard', availableCount: 4, totalRooms: 4 },
    deluxe: { roomClass: 'deluxe', availableCount: 4, totalRooms: 4 },
  });

  // Reservations & Booking state
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [lastConfirmed, setLastConfirmed] = useState<ReservationRecord | null>(null);

  // Special Events & Real-Time Notifications
  const [events, setEvents] = useState<HotelSpecialEvent[]>(() => {
    try {
      const cached = localStorage.getItem(CACHED_EVENTS_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as HotelSpecialEvent[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_SPECIAL_EVENTS;
  });
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [notificationsLog, setNotificationsLog] = useState<ToastNotification[]>([]);
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [subscribedEvents, setSubscribedEvents] = useState(false);
  const [pushPermission, setPushPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  // PMS Sync Modal
  const [pmsModalOpen, setPmsModalOpen] = useState(false);

  const guestTokenRef = useRef<string | null>(null);
  guestTokenRef.current = guestToken;

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem(THEME_STORAGE_KEY, 'light');
    }
  }, [isDark]);

  const pushAlert = useCallback(
    (title: string, message: string, fireNativePush = true) => {
      const item: ToastNotification = {
        id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        message,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setToasts((prev) => [item, ...prev].slice(0, 3));
      setNotificationsLog((prev) => [item, ...prev].slice(0, 25));
      setUnreadCount((c) => c + 1);

      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== item.id));
      }, 6500);

      if (
        fireNativePush &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(`${HOTEL_INFO.name} — ${title}`, {
            body: message,
            icon: '/pwa-192x192.png',
          });
        } catch {
          // Some embedded frames restrict Notification constructor
        }
      }
    },
    []
  );

  // Automatic Guest Login during the 7-second Logo Splash
  const initAutomaticLogin = useCallback(async () => {
    if (!navigator.onLine) {
      setGuestSession({
        sessionId: 'offline-session',
        guestCode: 'ZLH-OFFLINE',
        displayName: 'Zioelite Guest',
        email: '',
        phone: '',
        signedInAt: new Date().toISOString(),
        autoLoggedIn: true,
      });
      return;
    }

    try {
      const res = await fetch('/api/session/auto', { method: 'POST' });
      if (!res.ok) return;
      const data = await res.json();
      setGuestToken(data.token);
      setGuestSession(data.session);
    } catch {
      setGuestSession({
        sessionId: 'offline-session',
        guestCode: 'ZLH-OFFLINE',
        displayName: 'Zioelite Guest',
        email: '',
        phone: '',
        signedInAt: new Date().toISOString(),
        autoLoggedIn: true,
      });
    }
  }, []);

  useEffect(() => {
    initAutomaticLogin();
  }, [initAutomaticLogin]);

  // Fetch Availability & Events
  const fetchAvailability = useCallback(async () => {
    if (!navigator.onLine || checkOut <= checkIn) return;
    try {
      const res = await fetch(
        `/api/hotel/availability?checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(checkOut)}`
      );
      if (!res.ok) return;
      const data = await res.json();
      const map: Record<RoomClassId, ClassAvailability> = {
        executive: { roomClass: 'executive', availableCount: 4, totalRooms: 4 },
        standard: { roomClass: 'standard', availableCount: 4, totalRooms: 4 },
        deluxe: { roomClass: 'deluxe', availableCount: 4, totalRooms: 4 },
      };
      for (const item of data.availability || []) {
        map[item.roomClass as RoomClassId] = {
          roomClass: item.roomClass,
          availableCount: item.availableCount,
          totalRooms: item.totalRooms,
        };
      }
      setAvailabilityMap(map);
    } catch {
      // Keep cached/default availability while offline
    }
  }, [checkIn, checkOut]);

  const fetchReservations = useCallback(async () => {
    const token = guestTokenRef.current;
    if (!token || !navigator.onLine) return;
    try {
      const res = await fetch('/api/reservations', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      setReservations((prev) => {
        const queuedOffline = prev.filter((r) => r.offlineQueued);
        return [...queuedOffline, ...(data.reservations || [])];
      });
    } catch {
      // keep local state
    }
  }, []);

  const fetchEvents = useCallback(async () => {
    if (!navigator.onLine) return;
    try {
      const res = await fetch('/api/events');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.events) && data.events.length > 0) {
        setEvents(data.events);
        localStorage.setItem(CACHED_EVENTS_KEY, JSON.stringify(data.events));
      }
    } catch {
      // fallback cached events
    }
  }, []);

  useEffect(() => {
    fetchAvailability();
  }, [fetchAvailability]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  useEffect(() => {
    if (guestToken) {
      fetchReservations();
    }
  }, [guestToken, fetchReservations]);

  // Flush any offline-queued bookings & contacts automatically when connectivity returns
  useEffect(() => {
    if (!isOnline) return;

    const flushOfflineQueues = async () => {
      let token = guestTokenRef.current;
      if (!token) {
        try {
          const autoRes = await fetch('/api/session/auto', { method: 'POST' });
          if (autoRes.ok) {
            const data = await autoRes.json();
            token = data.token;
            setGuestToken(data.token);
            setGuestSession(data.session);
          }
        } catch {
          return;
        }
      }
      if (!token) return;

      const rawBookings = localStorage.getItem(OFFLINE_BOOKINGS_KEY);
      if (rawBookings) {
        try {
          const drafts = JSON.parse(rawBookings) as OfflineBookingDraft[];
          if (drafts.length > 0) {
            const remaining: OfflineBookingDraft[] = [];
            for (const draft of drafts) {
              const res = await fetch('/api/reservations', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(draft),
              });
              if (!res.ok) {
                remaining.push(draft);
              }
            }
            localStorage.setItem(OFFLINE_BOOKINGS_KEY, JSON.stringify(remaining));
            setReservations((prev) => prev.filter((r) => !r.offlineQueued));
            await fetchReservations();
            await fetchAvailability();
            pushAlert(
              'Offline Bookings Synced',
              'Connection restored — your queued reservation has been synced with Zioelite Front Desk PMS.'
            );
          }
        } catch {
          // ignore malformed queue
        }
      }

      const rawContacts = localStorage.getItem('zioelite_offline_contacts');
      if (rawContacts) {
        try {
          const drafts = JSON.parse(rawContacts) as Array<Record<string, string>>;
          if (drafts.length > 0) {
            for (const item of drafts) {
              await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(item),
              });
            }
            localStorage.removeItem('zioelite_offline_contacts');
          }
        } catch {
          // ignore
        }
      }
    };

    flushOfflineQueues();
  }, [isOnline, fetchAvailability, fetchReservations, pushAlert]);

  // Real-Time Server-Sent Events subscription
  useEffect(() => {
    if (!isOnline || typeof EventSource === 'undefined') return;

    const source = new EventSource('/api/events/stream');

    const handleReservationUpdate = (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        pushAlert(data.title || 'Reservation Update', data.message || 'Booking status changed.');
        fetchReservations();
        fetchAvailability();
      } catch {
        // ignore
      }
    };

    const handleSpecialEvent = (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        if (data.event) {
          setEvents((prev) => {
            const next = [data.event, ...prev.filter((item) => item.id !== data.event.id)];
            localStorage.setItem(CACHED_EVENTS_KEY, JSON.stringify(next));
            return next;
          });
        }
        pushAlert(data.title || 'Special Event at Zioelite', data.message || 'New hotel event announced.');
      } catch {
        // ignore
      }
    };

    const handlePmsSync = (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        pushAlert(data.title || 'PMS Synchronized', data.message || 'Hotel inventory refreshed.', false);
        fetchAvailability();
      } catch {
        // ignore
      }
    };

    source.addEventListener('reservation_update', handleReservationUpdate);
    source.addEventListener('special_event', handleSpecialEvent);
    source.addEventListener('pms_sync', handlePmsSync);

    return () => {
      source.close();
    };
  }, [isOnline, fetchAvailability, fetchReservations, pushAlert]);

  const handleEnableNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setSubscribedEvents(true);
      pushAlert('In-App Alerts Active', 'Real-time event and reservation updates are active inside Zioelite.');
      return;
    }

    const permission = await Notification.requestPermission();
    setPushPermission(permission);
    if (permission === 'granted') {
      setSubscribedEvents(true);
      pushAlert(
        'Push Notifications Active',
        'You will receive real-time alerts for Zioelite reservation updates and special Bush Bar & VIP Bar events.'
      );
    } else {
      setSubscribedEvents(true);
      pushAlert(
        'In-App Alerts Enabled',
        'Browser notifications are paused, so live reservation and event alerts will appear right inside the app.',
        false
      );
    }
  };

  const handleSendTestEventAlert = (evt: HotelSpecialEvent) => {
    pushAlert(`${evt.venue} · ${evt.title}`, `${evt.schedule} — ${evt.highlight}`);
  };

  const handleSubmitBooking = async (payload: {
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    paymentMethod: PaymentMethod;
    paymentReference: string;
    specialRequests: string;
  }) => {
    setBookingError(null);
    const spec = ROOM_CLASSES.find((c) => c.id === selectedRoomClass) || ROOM_CLASSES[0];
    const nights = Math.max(
      1,
      Math.round(
        (new Date(`${checkOut}T12:00:00Z`).getTime() - new Date(`${checkIn}T12:00:00Z`).getTime()) /
          86400000
      )
    );

    if (!isOnline || !guestToken) {
      const code = `ZLH-OFF-${Math.floor(1000 + Math.random() * 9000)}`;
      const draft: OfflineBookingDraft = {
        localId: `off-${Date.now()}`,
        confirmationCode: code,
        guestName: payload.guestName,
        guestEmail: payload.guestEmail,
        guestPhone: payload.guestPhone,
        roomClass: selectedRoomClass,
        checkIn,
        checkOut,
        guestsCount,
        paymentMethod: payload.paymentMethod,
        paymentReference: payload.paymentReference,
        specialRequests: payload.specialRequests,
        createdAt: new Date().toISOString(),
      };
      const existing = JSON.parse(localStorage.getItem(OFFLINE_BOOKINGS_KEY) || '[]') as OfflineBookingDraft[];
      localStorage.setItem(OFFLINE_BOOKINGS_KEY, JSON.stringify([draft, ...existing]));

      const localRecord: ReservationRecord = {
        id: draft.localId,
        confirmationCode: code,
        guestSessionId: guestSession?.sessionId || 'offline',
        guestName: payload.guestName,
        guestEmail: payload.guestEmail,
        guestPhone: payload.guestPhone,
        roomClass: spec.id,
        roomClassName: spec.name,
        assignedRoomNumber: 'Pending Sync',
        checkIn,
        checkOut,
        nights,
        guestsCount,
        nightlyRate: spec.pricePerNight,
        totalAmount: spec.pricePerNight * nights,
        paymentMethod: payload.paymentMethod,
        paymentStatus: payload.paymentMethod === 'card' ? 'pay_on_arrival' : 'pending_verification',
        paymentReference: payload.paymentReference || undefined,
        specialRequests: payload.specialRequests,
        status: 'confirmed',
        pmsSyncStatus: 'pending',
        createdAt: draft.createdAt,
        updatedAt: draft.createdAt,
        offlineQueued: true,
      };
      setReservations((prev) => [localRecord, ...prev]);
      setLastConfirmed(localRecord);
      pushAlert('Offline Booking Saved', `Saved ${code} locally. Will sync with PMS once reconnected.`);
      return;
    }

    setBookingSubmitting(true);
    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${guestToken}`,
        },
        body: JSON.stringify({
          ...payload,
          roomClass: selectedRoomClass,
          checkIn,
          checkOut,
          guestsCount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBookingError(data.error || 'Could not complete reservation.');
      } else {
        setLastConfirmed(data.reservation);
        if (data.session) setGuestSession(data.session);
        await fetchReservations();
        await fetchAvailability();
      }
    } catch {
      setBookingError('Connection interrupted while booking. Please retry or use WhatsApp concierge.');
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleCancelReservation = async (id: string) => {
    if (!guestToken) return;
    try {
      const res = await fetch(`/api/reservations/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${guestToken}`,
        },
        body: JSON.stringify({ action: 'cancel' }),
      });
      if (res.ok) {
        await fetchReservations();
        await fetchAvailability();
      }
    } catch {
      // ignore
    }
  };

  const scrollToBooking = (roomClass?: RoomClassId) => {
    if (roomClass) setSelectedRoomClass(roomClass);
    document.getElementById('reserve')?.scrollIntoView({ behavior: 'smooth' });
  };

  const totalAvailable = useMemo(
    () =>
      Object.values(availabilityMap).reduce((sum, item) => sum + item.availableCount, 0),
    [availabilityMap]
  );

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#141311] dark:bg-[#0B0B0C] dark:text-[#F5F2EB] transition-colors duration-200">
      {/* 7-Second Animated Logo Splash before Page Launch */}
      <AnimatePresence>
        {showSplash && (
          <LogoSplash
            session={guestSession}
            onComplete={() => setShowSplash(false)}
          />
        )}
      </AnimatePresence>

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#E5E0D5]/90 dark:border-[#22211E] bg-[#FAF9F6]/95 dark:bg-[#0B0B0C]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-6 sm:px-8 lg:px-12">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#home"
            className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-[#141311] dark:text-[#F5F2EB] whitespace-nowrap shrink-0"
          >
            Zioelite Luxury Hotel
          </a>

          {/* Zone 2: 5 Concise Single-Line Navigation Links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4F4A42] dark:text-[#C5BEB2]"
          >
            <a href="#about" className="hover:text-[#8C6621] dark:hover:text-[#E5C270] transition-colors whitespace-nowrap shrink-0">
              About
            </a>
            <a href="#suites" className="hover:text-[#8C6621] dark:hover:text-[#E5C270] transition-colors whitespace-nowrap shrink-0">
              Suites
            </a>
            <a href="#dining" className="hover:text-[#8C6621] dark:hover:text-[#E5C270] transition-colors whitespace-nowrap shrink-0">
              Dining &amp; Bars
            </a>
            <a href="#reviews" className="hover:text-[#8C6621] dark:hover:text-[#E5C270] transition-colors whitespace-nowrap shrink-0">
              Reviews
            </a>
            <a href="#contact" className="hover:text-[#8C6621] dark:hover:text-[#E5C270] transition-colors whitespace-nowrap shrink-0">
              Contact
            </a>
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => scrollToBooking()}
              className="hidden sm:inline-flex min-h-[40px] items-center rounded-md bg-[#141311] dark:bg-[#C89B3C] px-5 py-2 text-xs font-semibold text-white dark:text-[#0B0B0C] hover:bg-[#2B2925] dark:hover:bg-[#D8B15B] transition-colors whitespace-nowrap shrink-0"
            >
              Book a Stay
            </button>

            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex h-11 w-11 items-center justify-center rounded-md border border-[#E5E0D5] dark:border-[#2A2925] text-[#141311] dark:text-[#F5F2EB] md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile Navigation"
            className="border-t border-[#E5E0D5] dark:border-[#242320] bg-[#FAF9F6] dark:bg-[#0E0E10] px-6 py-4 md:hidden"
          >
            <div className="flex flex-col gap-2 text-sm font-medium">
              {[
                ['#about', 'About Zioelite'],
                ['#suites', 'Suites & Rates'],
                ['#amenities', 'Guest Amenities'],
                ['#dining', 'VIP Bar, Restaurant & Bush Bar'],
                ['#events', 'Special Events'],
                ['#reviews', 'Guest Reviews'],
                ['#contact', 'Contact & Address'],
              ].map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2.5 text-[#141311] dark:text-[#F5F2EB] hover:text-[#8C6621] dark:hover:text-[#E5C270]"
                >
                  {label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  scrollToBooking();
                }}
                className="mt-2 w-full min-h-[44px] rounded-md bg-[#C89B3C] py-2.5 text-sm font-semibold text-[#0B0B0C]"
              >
                Book a Stay
              </button>
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* Sliding Pictures Hero Banner + Integrated Quick Booking Strip */}
        <HeroBannerSlider
          checkIn={checkIn}
          checkOut={checkOut}
          selectedRoomClass={selectedRoomClass}
          guestsCount={guestsCount}
          onChangeCheckIn={(nextIn) => {
            setCheckIn(nextIn);
            if (checkOut <= nextIn) {
              const nextDay = new Date(new Date(`${nextIn}T12:00:00Z`).getTime() + 86400000);
              setCheckOut(nextDay.toISOString().slice(0, 10));
            }
          }}
          onChangeCheckOut={setCheckOut}
          onChangeRoomClass={setSelectedRoomClass}
          onChangeGuests={setGuestsCount}
          onSearchAvailability={() => scrollToBooking()}
          totalAvailable={totalAvailable}
        />

        {/* In-Page Hospitality Utility Toolbar (Guest Session, Dark/Light Mode, Real-Time Alerts, PMS Sync, PWA Install) */}
        <div className="border-b border-[#E5E0D5] dark:border-[#242320] bg-[#F6F4EE] dark:bg-[#0F0F11]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-3 sm:px-8 lg:px-12">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4F4A42] dark:text-[#BDB6A9]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#141311] dark:text-[#F5F2EB]">
                <UserCheck className="h-3.5 w-3.5 text-[#8C6621] dark:text-[#D8B15B]" aria-hidden="true" />
                {guestSession
                  ? `Signed in automatically · ${guestSession.guestCode}`
                  : 'Activating guest pass...'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{HOTEL_INFO.tagline}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsDark((d) => !d)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-white dark:bg-[#19191C] px-3 py-1.5 text-xs font-medium text-[#141311] dark:text-[#F5F2EB] hover:border-[#A67C2E] transition-colors whitespace-nowrap shrink-0"
              >
                {isDark ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-[#E5C270]" aria-hidden="true" />
                    Light Mode
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-[#8C6621]" aria-hidden="true" />
                    Dark Mode
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setNotifDrawerOpen(true);
                  setUnreadCount(0);
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-white dark:bg-[#19191C] px-3 py-1.5 text-xs font-medium text-[#141311] dark:text-[#F5F2EB] hover:border-[#A67C2E] transition-colors whitespace-nowrap shrink-0"
              >
                <Bell className="h-3.5 w-3.5 text-[#8C6621] dark:text-[#E5C270]" aria-hidden="true" />
                Updates {unreadCount > 0 ? `(${unreadCount})` : ''}
              </button>

              <button
                type="button"
                onClick={() => setPmsModalOpen(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-white dark:bg-[#19191C] px-3 py-1.5 text-xs font-medium text-[#141311] dark:text-[#F5F2EB] hover:border-[#A67C2E] transition-colors whitespace-nowrap shrink-0"
              >
                <Server className="h-3.5 w-3.5 text-[#8C6621] dark:text-[#E5C270]" aria-hidden="true" />
                PMS Sync
              </button>

              <PWAInstallButton />
            </div>
          </div>
        </div>

        {/* About Zioelite Luxury Hotel */}
        <AboutZioeliteSection />

        {/* Rooms (Executive 35k, Standard 30k, Deluxe 25k) & 10 Guest-Room Amenities */}
        <RoomsAndAmenitiesSection
          availabilityMap={availabilityMap}
          selectedRoomClass={selectedRoomClass}
          onSelectRoomForBooking={(roomClass) => scrollToBooking(roomClass)}
        />

        {/* VIP Bar, Restaurant, Bush Bar & Property Gallery */}
        <FacilitiesAndGallerySection />

        {/* Integrated Booking Engine & Guest Pass Reservations */}
        <ReservationEngineSection
          checkIn={checkIn}
          checkOut={checkOut}
          selectedRoomClass={selectedRoomClass}
          guestsCount={guestsCount}
          onChangeCheckIn={setCheckIn}
          onChangeCheckOut={setCheckOut}
          onChangeRoomClass={setSelectedRoomClass}
          onChangeGuests={setGuestsCount}
          availabilityMap={availabilityMap}
          session={guestSession}
          reservations={reservations}
          isOnline={isOnline}
          submitting={bookingSubmitting}
          errorMessage={bookingError}
          lastConfirmed={lastConfirmed}
          onSubmitBooking={handleSubmitBooking}
          onCancelReservation={handleCancelReservation}
        />

        {/* Special Events Push Opt-In, Guest Testimonials & Direct Contact Form */}
        <TestimonialsAndContactSection
          events={events}
          pushPermission={pushPermission}
          subscribedEvents={subscribedEvents}
          onEnableNotifications={handleEnableNotifications}
          onSendTestEventAlert={handleSendTestEventAlert}
          isOnline={isOnline}
        />
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E5E0D5] dark:border-[#242320] bg-[#FAF9F6] dark:bg-[#09090A] py-14">
        <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12 items-start">
            <div className="md:col-span-5">
              <div className="flex items-center gap-4">
                <div className="h-14 w-20 overflow-hidden rounded-md border border-[#E5E0D5] dark:border-[#2A2926] bg-[#050506] shrink-0">
                  <HotelImage
                    src={HOTEL_PHOTOS.logo}
                    alt="Zioelite Luxury Hotel emblem"
                    className="h-full w-full object-contain p-1"
                  />
                </div>
                <div>
                  <p className="font-serif text-xl font-semibold text-[#141311] dark:text-[#F5F2EB]">
                    {HOTEL_INFO.name}
                  </p>
                  <p className="text-xs italic text-[#8C6621] dark:text-[#E5C270]">
                    {HOTEL_INFO.tagline}
                  </p>
                </div>
              </div>
              <p className="mt-4 max-w-md text-xs leading-relaxed text-[#5C574F] dark:text-[#A39C90]">
                {HOTEL_INFO.address}
              </p>
            </div>

            <div className="md:col-span-4 space-y-2 text-xs text-[#5C574F] dark:text-[#A39C90]">
              <p className="font-semibold text-[#141311] dark:text-[#F5F2EB]">Direct Lines &amp; Official Account</p>
              <p className="font-mono tabular-nums">
                Front Desk:{' '}
                <a href={HOTEL_INFO.phonePrimaryHref} className="hover:underline">
                  {HOTEL_INFO.phonePrimary}
                </a>
              </p>
              <p className="font-mono tabular-nums">
                WhatsApp:{' '}
                <a
                  href={`https://wa.me/${HOTEL_INFO.whatsappDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  {HOTEL_INFO.phoneWhatsApp}
                </a>
              </p>
              <p className="pt-2 text-[#141311] dark:text-[#F5F2EB] font-medium">
                {OFFICIAL_BANK_ACCOUNT.accountName}
              </p>
              <p className="font-mono tabular-nums">
                {OFFICIAL_BANK_ACCOUNT.accountNumber} · {OFFICIAL_BANK_ACCOUNT.bankName}
              </p>
              <p>Accepted: Bank Transfer &amp; Debit / Credit Card</p>
            </div>

            <div className="md:col-span-3 flex flex-col items-start gap-2.5 text-xs">
              <p className="font-semibold text-[#141311] dark:text-[#F5F2EB]">Hotel Services</p>
              <button
                type="button"
                onClick={() => setPmsModalOpen(true)}
                className="text-[#5C574F] dark:text-[#A39C90] hover:text-[#8C6621] dark:hover:text-[#E5C270]"
              >
                Open PMS Sync Hub
              </button>
              <button
                type="button"
                onClick={() => setShowSplash(true)}
                className="text-[#5C574F] dark:text-[#A39C90] hover:text-[#8C6621] dark:hover:text-[#E5C270]"
              >
                Replay 7-Second Brand Intro
              </button>
              <a
                href="#reserve"
                className="text-[#5C574F] dark:text-[#A39C90] hover:text-[#8C6621] dark:hover:text-[#E5C270]"
              >
                Book Executive · Standard · Deluxe
              </a>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E0D5] dark:border-[#1E1D1A] pt-6 text-xs text-[#736D63] dark:text-[#8C8579]">
            <span>© {new Date().getFullYear()} {HOTEL_INFO.name}, Uyo. All rights reserved.</span>
            <span>12 Luxury Rooms · VIP Bar · Restaurant · Bush Bar</span>
          </div>
        </div>
      </footer>

      {/* Offline Connectivity Banner */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-5 left-5 z-40 flex items-center gap-2 rounded-md border border-amber-500/40 bg-[#1B160C] px-4 py-2.5 text-xs font-medium text-amber-200 shadow-lg"
        >
          <WifiOff className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          <span>Offline Mode — Browsing cached rooms; new bookings auto-sync when online.</span>
        </div>
      )}

      {/* Real-Time Notifications Toast Stack */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed top-20 right-5 z-40 flex w-80 max-w-[calc(100vw-2.5rem)] flex-col gap-2.5"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto rounded-lg border border-[#E2DDD2] dark:border-[#2F2D28] bg-white dark:bg-[#161618] p-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#8C6621] dark:text-[#E5C270]">
                  {toast.title} · {toast.time}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#3A3732] dark:text-[#D5CEC2]">
                  {toast.message}
                </p>
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                className="text-[#7A746A] hover:text-[#141311] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Real-Time Notifications Inbox Drawer */}
      {notifDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Real-Time Hotel Notifications"
          className="fixed inset-0 z-50 flex justify-end bg-black/60"
          onClick={() => setNotifDrawerOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-sm flex-col border-l border-[#E5E0D5] dark:border-[#262522] bg-white dark:bg-[#131315]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5E0D5] dark:border-[#242320] px-5 py-4">
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#141311] dark:text-[#F5F2EB]">
                  Live Updates &amp; Event Alerts
                </h3>
                <p className="text-xs text-[#6B655C] dark:text-[#A39C90]">
                  Real-time reservation status &amp; Zioelite events
                </p>
              </div>
              <button
                type="button"
                aria-label="Close notifications"
                onClick={() => setNotifDrawerOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-md text-[#5C574F] dark:text-[#B3ACA0] hover:bg-[#F3F1EC] dark:hover:bg-[#1E1E22]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="border-b border-[#ECE7DD] dark:border-[#242320] px-5 py-3">
              <button
                type="button"
                onClick={handleEnableNotifications}
                className="w-full min-h-[40px] rounded-md bg-[#141311] dark:bg-[#C89B3C] px-4 py-2 text-xs font-semibold text-white dark:text-[#0B0B0C]"
              >
                {subscribedEvents ? 'Browser & In-App Push Enabled' : 'Enable Browser Push Notifications'}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {notificationsLog.length === 0 ? (
                <p className="py-10 text-center text-xs text-[#6B655C] dark:text-[#9D968A]">
                  Real-time reservation updates and special event alerts will appear here automatically.
                </p>
              ) : (
                notificationsLog.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-md border border-[#E5E0D5] dark:border-[#262522] bg-[#FAF9F6] dark:bg-[#0D0D0F] p-3.5 text-xs"
                  >
                    <p className="font-semibold text-[#8C6621] dark:text-[#E5C270]">
                      {item.title} · {item.time}
                    </p>
                    <p className="mt-1 leading-relaxed text-[#4F4A42] dark:text-[#C5BEB2]">
                      {item.message}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* PMS Sync Hub Modal */}
      <PmsSyncModal
        open={pmsModalOpen}
        onClose={() => setPmsModalOpen(false)}
        onDataChanged={() => {
          fetchAvailability();
          fetchReservations();
          fetchEvents();
        }}
      />

      {/* Live WhatsApp Concierge Widget */}
      <WhatsAppChatWidget />
    </div>
  );
}
