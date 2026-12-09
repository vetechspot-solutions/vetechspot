import React, { useState } from 'react';
import { X, ZoomIn } from 'lucide-react';
import { HOTEL_FACILITIES, HOTEL_INFO, HOTEL_PHOTOS } from '../data/hotelData';
import { HotelImage } from './HotelImage';

const GALLERY_ITEMS = [
  {
    id: 'g-exterior',
    title: 'Hotel Residence & Bush Bar Pavilion',
    caption: 'Illuminated charcoal-and-gold facade with our thatched Bush Bar pavilion beside it.',
    src: HOTEL_PHOTOS.exterior,
  },
  {
    id: 'g-bedroom',
    title: 'Executive Luxury Suite',
    caption: 'Warm upholstered headboard, crisp striped cotton linen, dark wood desk, and blackout drapes.',
    src: HOTEL_PHOTOS.executiveSuite,
  },
  {
    id: 'g-standard',
    title: 'Standard Room',
    caption: 'Burnt-orange velvet bed, ornate gold-framed full-length mirror, marble floors, and writing desk.',
    src: HOTEL_PHOTOS.standardRoom,
  },
  {
    id: 'g-deluxe',
    title: 'Deluxe Room',
    caption: 'Royal-blue geometric velvet headboard, matching botanical runner, and warm bedside sconces.',
    src: HOTEL_PHOTOS.deluxeRoom,
  },
  {
    id: 'g-bathroom',
    title: 'Marble Ensuite Bathroom',
    caption: 'Backlit LED round mirror, frosted glass walk-in shower, brushed-gold fixture, and fresh towels.',
    src: HOTEL_PHOTOS.bathroom,
  },
  {
    id: 'g-lounge',
    title: 'VIP Bar & Dining Restaurant',
    caption: 'Marble dining tables, brass pendant lights, and cognac leather lounge seating.',
    src: HOTEL_PHOTOS.loungeBar,
  },
  {
    id: 'g-reception',
    title: '24-Hour Front Desk Reception',
    caption: 'Polished black granite reception counter with swift digital PMS check-in.',
    src: HOTEL_PHOTOS.reception,
  },
  {
    id: 'g-staircase',
    title: 'Mahogany Marble Staircase',
    caption: 'Ornate white ironwork and gleaming marble steps leading to the upper suites.',
    src: HOTEL_PHOTOS.staircase,
  },
  {
    id: 'g-power',
    title: '24-Hour Uninterrupted Power',
    caption: 'Dedicated Mikano SP 60 soundproof generator and backup power system for continuous comfort.',
    src: HOTEL_PHOTOS.powerSupply,
  },
];

export const FacilitiesAndGallerySection: React.FC = () => {
  const [lightboxItem, setLightboxItem] = useState<(typeof GALLERY_ITEMS)[number] | null>(null);

  return (
    <section
      id="dining"
      className="border-y border-[#E5E0D5] dark:border-[#242320] bg-[#F3F1EC] dark:bg-[#101012] py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
        {/* Section Heading */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#8C6621] dark:text-[#D8B15B]">
              Culinary &amp; Evening Spaces
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#141311] dark:text-[#F5F2EB]">
              VIP Bar, Restaurant &amp; Open-Air Bush Bar
            </h2>
          </div>
          <p className="max-w-md text-sm sm:text-base leading-relaxed text-[#5C574F] dark:text-[#B3ACA0]">
            Three distinct gathering spaces inside Zioelite Luxury Hotel—designed for unhurried dining, private conversations, and Uyo nights under thatch.
          </p>
        </div>

        {/* Asymmetric Bento Layout (1 marquee span-2 + 2 balanced feature blocks) */}
        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {HOTEL_FACILITIES.map((facility, idx) => {
            const colClass = idx === 0 ? 'lg:col-span-7' : idx === 1 ? 'lg:col-span-5' : 'lg:col-span-12';
            const horizontal = idx === 2;

            return (
              <article
                key={facility.id}
                className={`${colClass} overflow-hidden rounded-lg border border-[#E2DDD2] dark:border-[#262522] bg-white dark:bg-[#151517] ${
                  horizontal ? 'grid grid-cols-1 lg:grid-cols-12 items-stretch' : 'flex flex-col'
                }`}
              >
                <div
                  className={`relative overflow-hidden bg-[#181715] ${
                    horizontal ? 'lg:col-span-7 min-h-[260px] lg:h-full' : 'aspect-[16/10] w-full'
                  }`}
                >
                  <HotelImage
                    src={facility.image}
                    alt={`${facility.name} at ${HOTEL_INFO.name}`}
                    fallbackLabel={facility.name}
                    className={`h-full w-full object-cover ${facility.imageClass}`}
                  />
                </div>

                <div
                  className={`flex flex-col justify-between p-6 sm:p-8 ${
                    horizontal ? 'lg:col-span-5' : 'flex-1'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#6B655C] dark:text-[#A39C90]">
                      <span className="font-mono tabular-nums text-[#8C6621] dark:text-[#D8B15B]">
                        {facility.index}. Hospitality Venue
                      </span>
                      <span>{facility.hours}</span>
                    </div>

                    <h3 className="mt-3 font-serif text-2xl sm:text-3xl font-semibold text-[#141311] dark:text-[#F5F2EB]">
                      {facility.name}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#4F4A42] dark:text-[#C5BEB2]">
                      {facility.summary}
                    </p>
                  </div>

                  <div className="mt-6 border-t border-[#ECE7DD] dark:border-[#262522] pt-4 text-xs text-[#5C574F] dark:text-[#B3ACA0]">
                    {facility.offerings.join(' · ')}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Real Property Photo Strip (Strictly User-Provided Photos) */}
        <div className="mt-16">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#141311] dark:text-[#F5F2EB]">
              Inside Zioelite Luxury Hotel
            </h3>
            <span className="text-xs text-[#6B655C] dark:text-[#9D968A]">
              Select any photograph to inspect full resolution
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {GALLERY_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxItem(item)}
                className="group relative aspect-[4/3] overflow-hidden rounded-md border border-[#E2DDD2] dark:border-[#262522] bg-[#181715] text-left focus-visible:outline-2 focus-visible:outline-[#C89B3C]"
              >
                <HotelImage
                  src={item.src}
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-90 group-hover:opacity-100 transition-opacity" />
                <div className="absolute inset-x-2.5 bottom-2.5 flex items-end justify-between gap-2">
                  <span className="text-xs font-medium text-white line-clamp-1">
                    {item.title}
                  </span>
                  <ZoomIn className="h-3.5 w-3.5 shrink-0 text-[#E5C270]" aria-hidden="true" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Lightbox Modal */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 sm:p-8"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-lg border border-white/15 bg-[#121214]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 text-white">
              <div>
                <h4 className="font-serif text-xl font-semibold">{lightboxItem.title}</h4>
                <p className="text-xs text-[#C5BEB2]">{lightboxItem.caption}</p>
              </div>
              <button
                type="button"
                aria-label="Close photograph"
                onClick={() => setLightboxItem(null)}
                className="flex h-10 w-10 items-center justify-center rounded-md text-[#D8CFC0] hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-hidden bg-black">
              <HotelImage
                src={lightboxItem.src}
                alt={lightboxItem.title}
                loading="eager"
                className="mx-auto max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
