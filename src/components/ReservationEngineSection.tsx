import React, { useEffect, useState } from 'react';
import {
  Building2,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  MessageCircle,
  WifiOff,
} from 'lucide-react';
import {
  formatNaira,
  HOTEL_INFO,
  OFFICIAL_BANK_ACCOUNT,
  ROOM_CLASSES,
  type GuestSessionInfo,
  type PaymentMethod,
  type ReservationRecord,
  type RoomClassId,
} from '../data/hotelData';
import type { ClassAvailability } from './RoomsAndAmenitiesSection';

interface ReservationEngineSectionProps {
  checkIn: string;
  checkOut: string;
  selectedRoomClass: RoomClassId;
  guestsCount: number;
  onChangeCheckIn: (v: string) => void;
  onChangeCheckOut: (v: string) => void;
  onChangeRoomClass: (v: RoomClassId) => void;
  onChangeGuests: (v: number) => void;
  availabilityMap: Record<RoomClassId, ClassAvailability>;
  session: GuestSessionInfo | null;
  reservations: ReservationRecord[];
  isOnline: boolean;
  submitting: boolean;
  errorMessage: string | null;
  lastConfirmed: ReservationRecord | null;
  onSubmitBooking: (payload: {
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    paymentMethod: PaymentMethod;
    paymentReference: string;
    specialRequests: string;
  }) => Promise<void>;
  onCancelReservation: (id: string) => Promise<void>;
}

function calcNights(start: string, end: string): number {
  const a = new Date(`${start}T12:00:00Z`).getTime();
  const b = new Date(`${end}T12:00:00Z`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b) || b <= a) return 1;
  return Math.max(1, Math.round((b - a) / 86400000));
}

const STATUS_DISPLAY: Record<ReservationRecord['status'], string> = {
  confirmed: 'Confirmed · Synced with Front Desk',
  room_assigned: 'Room Ready & Assigned',
  checked_in: 'Checked In',
  checked_out: 'Checked Out',
  cancelled: 'Cancelled',
};

export const ReservationEngineSection: React.FC<ReservationEngineSectionProps> = ({
  checkIn,
  checkOut,
  selectedRoomClass,
  guestsCount,
  onChangeCheckIn,
  onChangeCheckOut,
  onChangeRoomClass,
  onChangeGuests,
  availabilityMap,
  session,
  reservations,
  isOnline,
  submitting,
  errorMessage,
  lastConfirmed,
  onSubmitBooking,
  onCancelReservation,
}) => {
  const [guestName, setGuestName] = useState(
    session && session.displayName !== 'Zioelite Guest' ? session.displayName : ''
  );
  const [guestEmail, setGuestEmail] = useState(session?.email || '');
  const [guestPhone, setGuestPhone] = useState(session?.phone || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('transfer');
  const [paymentReference, setPaymentReference] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleCopyAccountNumber = async () => {
    try {
      await navigator.clipboard.writeText(OFFICIAL_BANK_ACCOUNT.accountNumber);
      setCopiedAccount(true);
      window.setTimeout(() => setCopiedAccount(false), 2000);
    } catch {
      // ignore restricted clipboard
    }
  };

  useEffect(() => {
    if (session) {
      if (session.displayName && session.displayName !== 'Zioelite Guest' && !guestName) {
        setGuestName(session.displayName);
      }
      if (session.email && !guestEmail) setGuestEmail(session.email);
      if (session.phone && !guestPhone) setGuestPhone(session.phone);
    }
  }, [session, guestName, guestEmail, guestPhone]);

  const activeSpec = ROOM_CLASSES.find((c) => c.id === selectedRoomClass) || ROOM_CLASSES[0];
  const nights = calcNights(checkIn, checkOut);
  const totalAmount = activeSpec.pricePerNight * nights;
  const openRooms = availabilityMap[selectedRoomClass]?.availableCount ?? activeSpec.roomCount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (guestName.trim().length < 2) {
      setLocalError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail.trim())) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (guestPhone.trim().length < 7) {
      setLocalError('Please enter a valid phone or WhatsApp number.');
      return;
    }
    if (checkOut <= checkIn) {
      setLocalError('Check-out date must be at least one night after check-in.');
      return;
    }

    await onSubmitBooking({
      guestName: guestName.trim(),
      guestEmail: guestEmail.trim(),
      guestPhone: guestPhone.trim(),
      paymentMethod,
      paymentReference: paymentMethod === 'transfer' ? paymentReference.trim() : '',
      specialRequests: specialRequests.trim(),
    });
    setSpecialRequests('');
    setPaymentReference('');
  };

  return (
    <section
      id="reserve"
      className="mx-auto max-w-7xl px-6 py-20 sm:px-8 lg:px-12 lg:py-24"
    >
      <div className="max-w-2xl">
        <p className="text-sm font-medium text-[#8C6621] dark:text-[#D8B15B]">
          Direct Booking Engine · Real-Time PMS Sync
        </p>
        <h2 className="mt-2 font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#141311] dark:text-[#F5F2EB]">
          Reserve Your Stay at Zioelite
        </h2>
        <p className="mt-3 text-sm sm:text-base text-[#5C574F] dark:text-[#B3ACA0]">
          Book directly with zero intermediary fees. Your reservation is immediately assigned to one of our 12 rooms and synced with our front-desk PMS—even queued automatically if your connection drops.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
        {/* Booking Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-lg border border-[#E5E0D5] dark:border-[#262522] bg-white dark:bg-[#131315] p-6 sm:p-8"
        >
          {/* Room Class Segmented Selector */}
          <div>
            <span className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
              Select Room Category
            </span>
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {ROOM_CLASSES.map((room) => {
                const active = room.id === selectedRoomClass;
                const avail = availabilityMap[room.id]?.availableCount ?? room.roomCount;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => onChangeRoomClass(room.id)}
                    className={`rounded-md border px-4 py-3 text-left transition-colors ${
                      active
                        ? 'border-[#A67C2E] bg-[#FAF6EC] dark:border-[#D8B15B] dark:bg-[#1F1B12]'
                        : 'border-[#E5E0D5] dark:border-[#2A2925] bg-[#FAF9F6] dark:bg-[#0E0E10] hover:border-[#C89B3C]/60'
                    }`}
                  >
                    <span className="block text-sm font-semibold text-[#141311] dark:text-[#F5F2EB]">
                      {room.name}
                    </span>
                    <span className="mt-0.5 block font-mono text-xs tabular-nums text-[#8C6621] dark:text-[#E5C270]">
                      {formatNaira(room.pricePerNight)} / night
                    </span>
                    <span className="mt-1 block text-[11px] text-[#6B655C] dark:text-[#9C9589]">
                      {avail} of {room.roomCount} open
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dates & Guests */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="book-checkin" className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                Check-in ({HOTEL_INFO.checkInTime})
              </label>
              <input
                id="book-checkin"
                type="date"
                required
                value={checkIn}
                onChange={(e) => onChangeCheckIn(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3 py-2 text-sm font-mono tabular-nums text-[#141311] dark:text-[#F5F2EB] focus:border-[#A67C2E] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="book-checkout" className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                Check-out ({HOTEL_INFO.checkOutTime})
              </label>
              <input
                id="book-checkout"
                type="date"
                required
                min={checkIn}
                value={checkOut}
                onChange={(e) => onChangeCheckOut(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3 py-2 text-sm font-mono tabular-nums text-[#141311] dark:text-[#F5F2EB] focus:border-[#A67C2E] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="book-guests" className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                Guests
              </label>
              <select
                id="book-guests"
                value={guestsCount}
                onChange={(e) => onChangeGuests(Number(e.target.value))}
                className="mt-1.5 w-full min-h-[44px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3 py-2 text-sm text-[#141311] dark:text-[#F5F2EB] focus:border-[#A67C2E] focus:outline-none"
              >
                <option value={1}>1 Guest</option>
                <option value={2}>2 Guests</option>
              </select>
            </div>
          </div>

          {/* Guest Details */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="book-name" className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                Full Name
              </label>
              <input
                id="book-name"
                type="text"
                required
                placeholder="e.g. Iniobong Udoh"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3.5 py-2 text-sm text-[#141311] dark:text-[#F5F2EB] placeholder:text-[#8E887E] focus:border-[#A67C2E] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="book-email" className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                Email Address
              </label>
              <input
                id="book-email"
                type="email"
                required
                placeholder="guest@example.com"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3.5 py-2 text-sm text-[#141311] dark:text-[#F5F2EB] placeholder:text-[#8E887E] focus:border-[#A67C2E] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="book-phone" className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                Phone / WhatsApp Number
              </label>
              <input
                id="book-phone"
                type="tel"
                required
                placeholder="+234 800 000 0000"
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3.5 py-2 text-sm text-[#141311] dark:text-[#F5F2EB] placeholder:text-[#8E887E] focus:border-[#A67C2E] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="book-requests" className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                Special Requests (Optional)
              </label>
              <textarea
                id="book-requests"
                rows={2}
                placeholder="Airport transfer from Victor Attah International Airport, late check-in, VIP Bar table..."
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-[#141311] dark:text-[#F5F2EB] placeholder:text-[#8E887E] focus:border-[#A67C2E] focus:outline-none"
              />
            </div>
          </div>

          {/* Payment Method: Bank Transfer or Card */}
          <div className="mt-6 border-t border-[#ECE7DD] dark:border-[#262522] pt-6">
            <span className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
              Payment Method (Bank Transfer or Card)
            </span>
            <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('transfer')}
                className={`flex items-start gap-3 rounded-md border px-4 py-3 text-left transition-colors ${
                  paymentMethod === 'transfer'
                    ? 'border-[#A67C2E] bg-[#FAF6EC] dark:border-[#D8B15B] dark:bg-[#1F1B12]'
                    : 'border-[#E5E0D5] dark:border-[#2A2925] bg-[#FAF9F6] dark:bg-[#0E0E10] hover:border-[#C89B3C]/60'
                }`}
              >
                <Building2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#8C6621] dark:text-[#E5C270]"
                  aria-hidden="true"
                />
                <div>
                  <span className="block text-sm font-semibold text-[#141311] dark:text-[#F5F2EB]">
                    Bank Transfer
                  </span>
                  <span className="mt-0.5 block text-xs text-[#6B655C] dark:text-[#A39C90]">
                    First Bank of Nigeria · Instant desk verification
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('card')}
                className={`flex items-start gap-3 rounded-md border px-4 py-3 text-left transition-colors ${
                  paymentMethod === 'card'
                    ? 'border-[#A67C2E] bg-[#FAF6EC] dark:border-[#D8B15B] dark:bg-[#1F1B12]'
                    : 'border-[#E5E0D5] dark:border-[#2A2925] bg-[#FAF9F6] dark:bg-[#0E0E10] hover:border-[#C89B3C]/60'
                }`}
              >
                <CreditCard
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#8C6621] dark:text-[#E5C270]"
                  aria-hidden="true"
                />
                <div>
                  <span className="block text-sm font-semibold text-[#141311] dark:text-[#F5F2EB]">
                    Debit / Credit Card
                  </span>
                  <span className="mt-0.5 block text-xs text-[#6B655C] dark:text-[#A39C90]">
                    Visa, Mastercard &amp; Verve · Front-desk POS or card link
                  </span>
                </div>
              </button>
            </div>

            {paymentMethod === 'transfer' ? (
              <div className="mt-4 rounded-md border border-[#E5D7B7] dark:border-[#362E1C] bg-[#FAF6EC] dark:bg-[#18150E] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-[#7C5A1A] dark:text-[#E5C270]">
                      Official Hotel Account · {OFFICIAL_BANK_ACCOUNT.bankName}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#141311] dark:text-[#F5F2EB]">
                      {OFFICIAL_BANK_ACCOUNT.accountName}
                    </p>
                    <p className="mt-0.5 font-mono text-lg font-semibold tracking-wider tabular-nums text-[#8C6621] dark:text-[#F0CF7F]">
                      {OFFICIAL_BANK_ACCOUNT.accountNumber}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyAccountNumber}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#D4BD88] dark:border-[#4A3D22] bg-white dark:bg-[#0E0D0B] px-3.5 py-2 text-xs font-semibold text-[#141311] dark:text-[#F5F2EB] hover:border-[#A67C2E] whitespace-nowrap"
                  >
                    {copiedAccount ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy Account No.
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-4">
                  <label
                    htmlFor="book-transfer-ref"
                    className="block text-xs font-medium text-[#5C574F] dark:text-[#B3ACA0]"
                  >
                    Transfer Reference / Sender Name (Optional)
                  </label>
                  <input
                    id="book-transfer-ref"
                    type="text"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="Enter bank session ID or sender name if already transferred"
                    className="mt-1.5 w-full min-h-[42px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-white dark:bg-[#0B0B0C] px-3.5 py-2 text-xs text-[#141311] dark:text-[#F5F2EB] placeholder:text-[#8E887E] focus:border-[#A67C2E] focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-md border border-[#E5E0D5] dark:border-[#2A2925] bg-[#FAF9F6] dark:bg-[#0E0E10] p-4 text-xs leading-relaxed text-[#4F4A42] dark:text-[#C5BEB2]">
                <p className="font-semibold text-[#141311] dark:text-[#F5F2EB]">
                  Card Payment Selected (Visa · Mastercard · Verve)
                </p>
                <p className="mt-1">
                  Your room is held immediately upon confirmation. Complete your card payment safely at our 24-hour front-desk POS terminal on check-in, or request an instant verified card payment link via WhatsApp concierge on{' '}
                  <span className="font-mono tabular-nums">{HOTEL_INFO.phoneWhatsApp}</span>.
                </p>
              </div>
            )}
          </div>

          {/* Pricing Breakdown */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#ECE7DD] dark:border-[#262522] pt-5">
            <div>
              <p className="text-xs text-[#6B655C] dark:text-[#A39C90] font-mono tabular-nums">
                {activeSpec.name} · {formatNaira(activeSpec.pricePerNight)} × {nights}{' '}
                {nights === 1 ? 'night' : 'nights'}
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#141311] dark:text-[#F5F2EB]">
                {formatNaira(totalAmount)}
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting || (isOnline && openRooms === 0)}
              className="min-h-[46px] rounded-md bg-[#C89B3C] px-7 py-3 text-sm font-semibold text-[#0B0B0C] hover:bg-[#D8B15B] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {submitting
                ? 'Confirming Reservation...'
                : !isOnline
                  ? 'Queue Offline Reservation'
                  : 'Confirm Reservation'}
            </button>
          </div>

          {!isOnline && (
            <p className="mt-4 flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
              <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              You are currently offline. Your booking will be saved locally and synced automatically with Zioelite PMS once reconnected.
            </p>
          )}

          {(localError || errorMessage) && (
            <p role="alert" className="mt-4 text-sm font-medium text-red-700 dark:text-red-400">
              {localError || errorMessage}
            </p>
          )}

          {lastConfirmed && (
            <div className="mt-6 rounded-md border border-emerald-700/30 bg-emerald-50 dark:bg-emerald-950/30 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                <div className="flex-1 text-sm">
                  <p className="font-semibold text-emerald-950 dark:text-emerald-200">
                    {lastConfirmed.offlineQueued
                      ? `Offline Booking Queued (${lastConfirmed.confirmationCode})`
                      : `Reservation Confirmed — ${lastConfirmed.confirmationCode}`}
                  </p>
                  <p className="mt-1 text-xs text-emerald-900/90 dark:text-emerald-200/80">
                    {lastConfirmed.roomClassName} (Room {lastConfirmed.assignedRoomNumber}) · {lastConfirmed.checkIn} to {lastConfirmed.checkOut} · Total {formatNaira(lastConfirmed.totalAmount)} ·{' '}
                    {lastConfirmed.paymentMethod === 'card'
                      ? 'Card Payment (POS / Card Link)'
                      : `Bank Transfer (${OFFICIAL_BANK_ACCOUNT.bankName} · ${OFFICIAL_BANK_ACCOUNT.accountNumber})`}
                  </p>
                  <a
                    href={`https://wa.me/${HOTEL_INFO.whatsappDigits}?text=${encodeURIComponent(
                      lastConfirmed.paymentMethod === 'transfer'
                        ? `Hello Zioelite Luxury Hotel, I booked ${lastConfirmed.roomClassName} (${lastConfirmed.confirmationCode}) for ${lastConfirmed.checkIn} to ${lastConfirmed.checkOut} (${formatNaira(lastConfirmed.totalAmount)}). Sending my transfer receipt to ${OFFICIAL_BANK_ACCOUNT.accountName} (${OFFICIAL_BANK_ACCOUNT.accountNumber}, ${OFFICIAL_BANK_ACCOUNT.bankName}).`
                        : `Hello Zioelite Luxury Hotel, I booked ${lastConfirmed.roomClassName} (${lastConfirmed.confirmationCode}) for ${lastConfirmed.checkIn} to ${lastConfirmed.checkOut} (${formatNaira(lastConfirmed.totalAmount)}) with Card payment.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 underline underline-offset-4 dark:text-emerald-300"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    {lastConfirmed.paymentMethod === 'transfer'
                      ? 'Send Transfer Receipt on WhatsApp'
                      : 'Share Confirmation on WhatsApp'}
                  </a>
                </div>
              </div>
            </div>
          )}
        </form>

        {/* Right Column: Auto-Logged-In Guest Pass & Live Reservations */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="rounded-lg border border-[#E5E0D5] dark:border-[#262522] bg-[#F6F4EE] dark:bg-[#131315] p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif text-2xl font-semibold text-[#141311] dark:text-[#F5F2EB]">
                Your Guest Pass
              </h3>
              <span className="font-mono text-xs tabular-nums text-[#8C6621] dark:text-[#D8B15B]">
                {session ? session.guestCode : 'Activating...'}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#5C574F] dark:text-[#A9A295]">
              Signed in automatically after our welcome intro. Reservations made during your visit appear here with real-time updates directly from our front desk PMS.
            </p>

            <div className="mt-5 border-t border-[#E5E0D5] dark:border-[#262522] pt-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#5C574F] dark:text-[#A9A295]">
                <span>Active &amp; Recent Stays</span>
                <span className="font-mono tabular-nums">{reservations.length}</span>
              </div>

              {reservations.length === 0 ? (
                <div className="mt-4 py-6 text-center text-sm text-[#6B655C] dark:text-[#9D968A]">
                  <CalendarCheck className="mx-auto h-6 w-6 opacity-50" aria-hidden="true" />
                  <p className="mt-2">No reservations yet in this guest session.</p>
                  <p className="mt-1 text-xs">Complete the form to reserve your suite instantly.</p>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  {reservations.map((res) => (
                    <div
                      key={res.id}
                      className="rounded-md border border-[#E2DDD2] dark:border-[#2A2925] bg-white dark:bg-[#0E0E10] p-4"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-mono text-xs font-semibold tabular-nums text-[#8C6621] dark:text-[#E5C270]">
                          {res.confirmationCode}
                        </span>
                        <span className="font-mono text-xs tabular-nums text-[#141311] dark:text-[#F5F2EB]">
                          {formatNaira(res.totalAmount)}
                        </span>
                      </div>

                      <p className="mt-1 text-sm font-semibold text-[#141311] dark:text-[#F5F2EB]">
                        {res.roomClassName} · Room {res.assignedRoomNumber}
                      </p>
                      <p className="mt-0.5 font-mono text-xs tabular-nums text-[#5C574F] dark:text-[#A9A295]">
                        {res.checkIn} → {res.checkOut} ({res.nights}n)
                      </p>
                      <p className="mt-1 text-[11px] text-[#6B655C] dark:text-[#A39C90]">
                        {res.paymentMethod === 'card' ? 'Card Payment' : 'Bank Transfer'} ·{' '}
                        {res.paymentStatus === 'paid'
                          ? 'Paid & Verified'
                          : res.paymentMethod === 'card'
                            ? 'Pay by Card at Desk'
                            : 'Awaiting Transfer Verification'}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#ECE7DD] dark:border-[#22211E] pt-2.5 text-xs">
                        <span className="flex items-center gap-1.5 text-[#47433C] dark:text-[#C5BEB2]">
                          <Clock className="h-3.5 w-3.5 text-[#8C6621] dark:text-[#D8B15B]" aria-hidden="true" />
                          {res.offlineQueued
                            ? 'Pending Offline Sync'
                            : STATUS_DISPLAY[res.status]}
                        </span>

                        {res.status !== 'cancelled' && res.status !== 'checked_out' && !res.offlineQueued && (
                          <button
                            type="button"
                            onClick={() => onCancelReservation(res.id)}
                            className="text-xs font-medium text-red-700 hover:underline dark:text-red-400"
                          >
                            Cancel Stay
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Official Payment Account Card */}
          <div className="rounded-lg border border-[#E5D7B7] dark:border-[#352E1E] bg-[#FAF6EC] dark:bg-[#15130E] p-6 text-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#7C5A1A] dark:text-[#E5C270]">
                  Official Corporate Account
                </p>
                <h4 className="mt-1 font-serif text-xl font-semibold text-[#141311] dark:text-[#F5F2EB]">
                  {OFFICIAL_BANK_ACCOUNT.accountName}
                </h4>
              </div>
              <button
                type="button"
                onClick={handleCopyAccountNumber}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#D4BD88] dark:border-[#4A3D22] bg-white dark:bg-[#0D0C0A] px-3 py-1.5 text-xs font-medium text-[#141311] dark:text-[#F5F2EB] hover:border-[#A67C2E] shrink-0"
              >
                {copiedAccount ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy
                  </>
                )}
              </button>
            </div>

            <dl className="mt-4 space-y-2 text-xs text-[#5C574F] dark:text-[#B8B1A5]">
              <div className="flex justify-between gap-4 border-b border-[#E8DEC5] dark:border-[#2B2518] pb-2">
                <dt>Account Number</dt>
                <dd className="font-mono text-sm font-semibold tabular-nums text-[#8C6621] dark:text-[#F0CF7F]">
                  {OFFICIAL_BANK_ACCOUNT.accountNumber}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-[#E8DEC5] dark:border-[#2B2518] pb-2">
                <dt>Bank</dt>
                <dd className="font-medium text-[#141311] dark:text-[#F5F2EB]">
                  {OFFICIAL_BANK_ACCOUNT.bankName}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Accepted Methods</dt>
                <dd className="text-[#141311] dark:text-[#F5F2EB]">
                  Bank Transfer · Card (POS / Link)
                </dd>
              </div>
            </dl>
          </div>

          {/* Direct Telephone & Check-In Policy Card */}
          <div className="rounded-lg border border-[#E5E0D5] dark:border-[#262522] bg-white dark:bg-[#131315] p-6 text-sm">
            <h4 className="font-serif text-xl font-semibold text-[#141311] dark:text-[#F5F2EB]">
              Arrival &amp; Front Desk Concierge
            </h4>
            <dl className="mt-4 space-y-2.5 text-xs text-[#5C574F] dark:text-[#B3ACA0]">
              <div className="flex justify-between gap-4 border-b border-[#ECE7DD] dark:border-[#22211E] pb-2">
                <dt>Check-in / Check-out</dt>
                <dd className="font-mono tabular-nums text-[#141311] dark:text-[#F5F2EB]">
                  {HOTEL_INFO.checkInTime} / {HOTEL_INFO.checkOutTime}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-[#ECE7DD] dark:border-[#22211E] pb-2">
                <dt>Front Desk Direct</dt>
                <dd>
                  <a
                    href={HOTEL_INFO.phonePrimaryHref}
                    className="font-mono tabular-nums text-[#8C6621] dark:text-[#E5C270] hover:underline"
                  >
                    {HOTEL_INFO.phonePrimary}
                  </a>
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>WhatsApp Concierge</dt>
                <dd>
                  <a
                    href={`https://wa.me/${HOTEL_INFO.whatsappDigits}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono tabular-nums text-[#8C6621] dark:text-[#E5C270] hover:underline"
                  >
                    {HOTEL_INFO.phoneWhatsApp}
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </section>
  );
};
