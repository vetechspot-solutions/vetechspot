import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { HOTEL_INFO, HOTEL_PHOTOS, type GuestSessionInfo } from '../data/hotelData';
import { HotelImage } from './HotelImage';

interface LogoSplashProps {
  session: GuestSessionInfo | null;
  onComplete: () => void;
}

const SPLASH_DURATION_MS = 7000;

export const LogoSplash: React.FC<LogoSplashProps> = ({ session, onComplete }) => {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const interval = window.setInterval(() => {
      const next = Math.min(SPLASH_DURATION_MS, performance.now() - start);
      setElapsedMs(next);
      if (next >= SPLASH_DURATION_MS) {
        window.clearInterval(interval);
        onComplete();
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [onComplete]);

  const progressPct = Math.min(100, (elapsedMs / SPLASH_DURATION_MS) * 100);
  const secondsLeft = Math.max(0, Math.ceil((SPLASH_DURATION_MS - elapsedMs) / 1000));

  const statusText =
    elapsedMs < 2400
      ? 'Welcome to Uyo’s Distinguished Boutique Residence'
      : elapsedMs < 4800
        ? 'Preparing your suites, dining & concierge services'
        : session
          ? `Signed in automatically as ${session.guestCode}`
          : 'Activating automatic guest session';

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#050506] px-6 py-8 text-[#F5F2EB] overflow-hidden"
      role="dialog"
      aria-label="Zioelite Luxury Hotel Welcome Animation"
    >
      {/* Subtle radial gold warmth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.14)_0%,rgba(5,5,6,0)_62%)]"
      />

      {/* Top row: location note + skip control */}
      <div className="relative z-10 flex w-full max-w-5xl items-center justify-between text-xs text-[#B6AEA0]">
        <span>Redemption Estate, Nsukara · Uyo</span>
        <button
          type="button"
          onClick={onComplete}
          className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-[#D8B15B] hover:text-[#F6E27A] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D8B15B]"
        >
          Enter Hotel Now
        </button>
      </div>

      {/* Center: 7-second choreographed Zioelite Logo */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-2xl">
        <div className="relative overflow-hidden rounded-xl animate-logo-seven">
          <HotelImage
            src={HOTEL_PHOTOS.logo}
            alt="Zioelite Luxury Hotel — Stay Luxury, Feel at Home"
            loading="eager"
            className="w-72 sm:w-96 md:w-[440px] h-auto object-contain select-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[#F6E27A]/25 to-transparent animate-gold-sheen"
          />
        </div>

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.6 }}
          className="mt-6 text-sm sm:text-base text-[#D8CFC0] tracking-wide"
        >
          {statusText}
        </motion.p>
      </div>

      {/* Bottom: 7-second smooth progress bar + address */}
      <div className="relative z-10 w-full max-w-md flex flex-col items-center gap-3">
        <div className="w-full h-[2px] bg-white/10 overflow-hidden rounded-full">
          <div
            className="h-full bg-gradient-to-r from-[#9A7220] via-[#D8B15B] to-[#F6E27A] transition-transform duration-100 origin-left"
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>
        <div className="flex w-full items-center justify-between text-xs text-[#9C9486] font-mono tabular-nums">
          <span>{HOTEL_INFO.totalRooms} Luxury Rooms · Uyo</span>
          <span>Launching in {secondsLeft}s</span>
        </div>
      </div>
    </motion.div>
  );
};
