import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import {
  formatNaira,
  GUEST_ROOM_AMENITIES,
  ROOM_CLASSES,
  type RoomClassId,
} from '../data/hotelData';
import { HotelImage } from './HotelImage';

export interface ClassAvailability {
  roomClass: RoomClassId;
  availableCount: number;
  totalRooms: number;
}

interface RoomsAndAmenitiesSectionProps {
  availabilityMap: Record<RoomClassId, ClassAvailability>;
  selectedRoomClass: RoomClassId;
  onSelectRoomForBooking: (roomClass: RoomClassId) => void;
}

export const RoomsAndAmenitiesSection: React.FC<RoomsAndAmenitiesSectionProps> = ({
  availabilityMap,
  selectedRoomClass,
  onSelectRoomForBooking,
}) => {
  return (
    <section
      id="suites"
      className="mx-auto max-w-7xl px-6 py-20 sm:px-8 lg:px-12 lg:py-24"
    >
      {/* Section Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-[#E5E0D5] dark:border-[#242320] pb-8">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[#8C6621] dark:text-[#D8B15B]">
            Twelve Rooms · Three Signature Categories
          </p>
          <h2 className="mt-2 font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#141311] dark:text-[#F5F2EB]">
            Accommodations Tailored for Restful Stays in Uyo
          </h2>
        </div>
        <p className="max-w-md text-sm sm:text-base leading-relaxed text-[#5C574F] dark:text-[#B3ACA0]">
          Every room in our 12-room residence is backed by uninterrupted power, quiet Redemption Estate surroundings, and direct front-desk concierge care.
        </p>
      </div>

      {/* Room Classes Editorial Cards */}
      <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-3">
        {ROOM_CLASSES.map((room, index) => {
          const avail = availabilityMap[room.id];
          const openCount = avail ? avail.availableCount : room.roomCount;
          const isSelected = selectedRoomClass === room.id;

          return (
            <article
              key={room.id}
              className={`group flex flex-col overflow-hidden rounded-lg border transition-colors ${
                isSelected
                  ? 'border-[#A67C2E] dark:border-[#D8B15B] bg-white dark:bg-[#151517]'
                  : 'border-[#E5E0D5] dark:border-[#242320] bg-white dark:bg-[#131315]'
              }`}
            >
              {/* High-res User Photo */}
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#181715]">
                <HotelImage
                  src={room.image}
                  alt={`${room.name} at Zioelite Luxury Hotel`}
                  fallbackLabel={room.name}
                  className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${room.imagePosition || 'object-center'}`}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 to-transparent"
                />
                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-[#F5F2EB]">
                  <span className="font-mono tabular-nums">
                    0{index + 1}. {room.wing}
                  </span>
                  <span className="font-mono tabular-nums">
                    {openCount} of {room.roomCount} open
                  </span>
                </div>
              </div>

              {/* Room Body */}
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-serif text-2xl font-semibold text-[#141311] dark:text-[#F5F2EB]">
                    {room.name}
                  </h3>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-lg font-semibold tabular-nums text-[#8C6621] dark:text-[#E5C270]">
                      {formatNaira(room.pricePerNight)}
                    </span>
                    <span className="block text-xs text-[#6B655C] dark:text-[#9D968A]">
                      per night
                    </span>
                  </div>
                </div>

                {/* Clean Unboxed Metadata */}
                <p className="mt-2 text-xs text-[#6B655C] dark:text-[#A39C90]">
                  {room.bedType} · {room.sizeLabel} · Up to {room.maxGuests} guests
                </p>

                <p className="mt-4 text-sm leading-relaxed text-[#47433C] dark:text-[#C5BEB2]">
                  {room.summary}
                </p>

                <ul className="mt-5 space-y-2 border-t border-[#ECE7DD] dark:border-[#242320] pt-4 text-xs text-[#4F4A42] dark:text-[#B8B1A5]">
                  {room.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8C6621] dark:text-[#D8B15B]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 pt-2">
                  <button
                    type="button"
                    disabled={openCount === 0}
                    onClick={() => onSelectRoomForBooking(room.id)}
                    className={`flex w-full min-h-[44px] items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                      openCount === 0
                        ? 'cursor-not-allowed bg-[#E5E0D5] text-[#7D776C] dark:bg-[#232220] dark:text-[#787268]'
                        : isSelected
                          ? 'bg-[#C89B3C] text-[#0B0B0C] hover:bg-[#D8B15B]'
                          : 'bg-[#141311] text-white hover:bg-[#2B2925] dark:bg-[#F5F2EB] dark:text-[#0B0B0C] dark:hover:bg-[#E5DEC9]'
                    }`}
                  >
                    <span>
                      {openCount === 0 ? 'Sold Out for Selected Dates' : `Select ${room.name}`}
                    </span>
                    {openCount > 0 && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Dedicated Guest-Room Amenities Grid (All 10 Requested Items) */}
      <div
        id="amenities"
        className="mt-20 border-t border-[#E5E0D5] dark:border-[#242320] pt-16"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-[#8C6621] dark:text-[#D8B15B]">
              Standard in Every Suite
            </p>
            <h3 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-[#141311] dark:text-[#F5F2EB]">
              Ten Essential Guest-Room Amenities
            </h3>
          </div>
          <p className="max-w-md text-sm text-[#5C574F] dark:text-[#A9A295]">
            Whether you choose Deluxe, Standard, or Executive, all ten hospitality essentials are prepared before your arrival.
          </p>
        </div>

        <dl className="mt-10 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">
          {GUEST_ROOM_AMENITIES.map((amenity, idx) => (
            <div
              key={amenity.id}
              className="border-t border-[#E5E0D5] dark:border-[#252420] pt-4"
            >
              <dt className="flex items-baseline gap-2.5 text-base font-semibold text-[#141311] dark:text-[#F5F2EB]">
                <span className="font-mono text-xs tabular-nums text-[#8C6621] dark:text-[#D8B15B]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{amenity.label}</span>
              </dt>
              <dd className="mt-2 text-xs leading-relaxed text-[#5C574F] dark:text-[#A9A295]">
                {amenity.detail}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
};
