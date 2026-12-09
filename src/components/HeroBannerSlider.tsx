import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { HERO_SLIDES, HOTEL_INFO, ROOM_CLASSES, type RoomClassId } from '../data/hotelData';
import { HotelImage } from './HotelImage';

interface HeroBannerSliderProps {
  checkIn: string;
  checkOut: string;
  selectedRoomClass: RoomClassId;
  guestsCount: number;
  onChangeCheckIn: (v: string) => void;
  onChangeCheckOut: (v: string) => void;
  onChangeRoomClass: (v: RoomClassId) => void;
  onChangeGuests: (v: number) => void;
  onSearchAvailability: () => void;
  totalAvailable: number;
}

export const HeroBannerSlider: React.FC<HeroBannerSliderProps> = ({
  checkIn,
  checkOut,
  selectedRoomClass,
  guestsCount,
  onChangeCheckIn,
  onChangeCheckOut,
  onChangeRoomClass,
  onChangeGuests,
  onSearchAvailability,
  totalAvailable,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setCurrentIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const goTo = (nextIdx: number) => {
    const normalized = (nextIdx + HERO_SLIDES.length) % HERO_SLIDES.length;
    setDirection(normalized >= currentIndex ? 1 : -1);
    setCurrentIndex(normalized);
  };

  const slide = HERO_SLIDES[currentIndex];

  return (
    <section
      id="home"
      aria-label="Zioelite Luxury Hotel Showcase"
      className="relative w-full"
    >
      {/* Full-bleed Sliding Picture Banner */}
      <div
        className="relative h-[74vh] min-h-[540px] max-h-[820px] w-full overflow-hidden bg-[#0B0B0C]"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.div
            key={slide.id}
            custom={direction}
            initial={{ x: direction > 0 ? '100%' : '-100%', opacity: 0.7 }}
            animate={{ x: '0%', opacity: 1 }}
            exit={{ x: direction > 0 ? '-35%' : '35%', opacity: 0.45 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0"
          >
            <HotelImage
              src={slide.image}
              alt={`${slide.title} — ${HOTEL_INFO.name}`}
              loading="eager"
              className={
                slide.imageFit === 'contain'
                  ? 'h-full w-full bg-[#050506] object-contain px-8 pt-8 pb-56 sm:pb-60'
                  : `h-full w-full object-cover ${slide.objectPosition}`
              }
            />
            {/* Measured contrast scrim for guaranteed WCAG AA readability */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#09090A]/90 via-[#09090A]/45 to-[#09090A]/30"
            />
          </motion.div>
        </AnimatePresence>

        {/* Hero Editorial Content */}
        <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-end px-6 pb-16 sm:px-8 lg:px-12 lg:pb-20">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-[#E5C270] tracking-wide">
              {slide.eyebrow}
            </p>
            <h1 className="mt-3 font-serif text-[clamp(2.35rem,4.8vw,4.35rem)] font-semibold leading-[1.06] tracking-tight text-white">
              {slide.title}
            </h1>
            <p className="mt-4 max-w-xl text-base sm:text-lg leading-relaxed text-[#E6E0D6]">
              {slide.subtitle}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onSearchAvailability}
                className="min-h-[46px] rounded-md bg-[#C89B3C] px-7 py-3 text-sm font-semibold text-[#0B0B0C] hover:bg-[#D8B15B] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F6E27A]"
              >
                Reserve Your Suite
              </button>
              <a
                href="#suites"
                className="min-h-[46px] inline-flex items-center rounded-md border border-white/30 bg-black/25 px-6 py-3 text-sm font-medium text-white backdrop-blur-xs hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
              >
                Explore 12 Rooms
              </a>
            </div>
          </div>

          {/* Slide Navigation Controls */}
          <div className="mt-10 flex items-center justify-between gap-4 border-t border-white/15 pt-5">
            <div className="flex items-center gap-2" role="tablist" aria-label="Banner slides">
              {HERO_SLIDES.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === currentIndex}
                  aria-label={`View slide ${idx + 1}: ${item.title}`}
                  onClick={() => goTo(idx)}
                  className="group py-2 px-1 focus-visible:outline-2 focus-visible:outline-[#D8B15B]"
                >
                  <span
                    className={`block h-1 rounded-full transition-all duration-300 ${
                      idx === currentIndex
                        ? 'w-10 bg-[#D8B15B]'
                        : 'w-4 bg-white/35 group-hover:bg-white/65'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-3 text-xs font-mono tabular-nums text-[#D8CFC0]">
                {String(currentIndex + 1).padStart(2, '0')} / {String(HERO_SLIDES.length).padStart(2, '0')}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous photo"
                onClick={() => goTo(currentIndex - 1)}
                className="flex h-11 w-11 items-center justify-center rounded-md border border-white/25 bg-black/35 text-white hover:bg-white/15 transition-colors focus-visible:outline-2 focus-visible:outline-[#D8B15B]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={() => goTo(currentIndex + 1)}
                className="flex h-11 w-11 items-center justify-center rounded-md border border-white/25 bg-black/35 text-white hover:bg-white/15 transition-colors focus-visible:outline-2 focus-visible:outline-[#D8B15B]"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Width Integrated Quick Booking Strip directly below the Hero */}
      <div className="border-b border-[#E5E0D5] dark:border-[#242320] bg-white dark:bg-[#131315]">
        <div className="mx-auto max-w-7xl px-6 py-6 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
            <div>
              <label
                htmlFor="hero-checkin"
                className="flex items-center gap-1.5 text-xs font-medium text-[#5C574F] dark:text-[#A9A295]"
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                Check-in Date
              </label>
              <input
                id="hero-checkin"
                type="date"
                value={checkIn}
                onChange={(e) => onChangeCheckIn(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0C0C0E] px-3 py-2 text-sm font-mono tabular-nums text-[#141311] dark:text-[#F5F2EB] focus:border-[#A67C2E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="hero-checkout"
                className="flex items-center gap-1.5 text-xs font-medium text-[#5C574F] dark:text-[#A9A295]"
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                Check-out Date
              </label>
              <input
                id="hero-checkout"
                type="date"
                value={checkOut}
                min={checkIn}
                onChange={(e) => onChangeCheckOut(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0C0C0E] px-3 py-2 text-sm font-mono tabular-nums text-[#141311] dark:text-[#F5F2EB] focus:border-[#A67C2E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="hero-roomclass"
                className="block text-xs font-medium text-[#5C574F] dark:text-[#A9A295]"
              >
                Room Category
              </label>
              <select
                id="hero-roomclass"
                value={selectedRoomClass}
                onChange={(e) => onChangeRoomClass(e.target.value as RoomClassId)}
                className="mt-1.5 w-full min-h-[44px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0C0C0E] px-3 py-2 text-sm text-[#141311] dark:text-[#F5F2EB] focus:border-[#A67C2E] focus:outline-none"
              >
                {ROOM_CLASSES.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.name} — ₦{room.pricePerNight.toLocaleString('en-NG')}/night
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="hero-guests"
                className="flex items-center gap-1.5 text-xs font-medium text-[#5C574F] dark:text-[#A9A295]"
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                Guests
              </label>
              <select
                id="hero-guests"
                value={guestsCount}
                onChange={(e) => onChangeGuests(Number(e.target.value))}
                className="mt-1.5 w-full min-h-[44px] rounded-md border border-[#DCD6CA] dark:border-[#2E2D29] bg-[#FAF9F6] dark:bg-[#0C0C0E] px-3 py-2 text-sm text-[#141311] dark:text-[#F5F2EB] focus:border-[#A67C2E] focus:outline-none"
              >
                <option value={1}>1 Adult</option>
                <option value={2}>2 Adults</option>
              </select>
            </div>

            <div>
              <button
                type="button"
                onClick={onSearchAvailability}
                className="w-full min-h-[44px] rounded-md bg-[#141311] dark:bg-[#C89B3C] px-5 py-2.5 text-sm font-semibold text-white dark:text-[#0B0B0C] hover:bg-[#2A2824] dark:hover:bg-[#D8B15B] transition-colors whitespace-nowrap"
              >
                Check &amp; Book ({totalAvailable} Open)
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
