import React from 'react';
import { MapPin } from 'lucide-react';
import { HOTEL_INFO, HOTEL_PHOTOS } from '../data/hotelData';
import { HotelImage } from './HotelImage';

export const AboutZioeliteSection: React.FC = () => {
  return (
    <section
      id="about"
      aria-labelledby="about-zioelite-heading"
      className="border-b border-[#E5E0D5] dark:border-[#242320] bg-[#FAF9F6] dark:bg-[#0B0B0C] py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
        {/* Upper Story Split: Editorial Welcome + Residence Photography */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <p className="text-sm font-medium text-[#8C6621] dark:text-[#D8B15B]">
                About Zioelite
              </p>
              <h2
                id="about-zioelite-heading"
                className="mt-2 font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#141311] dark:text-[#F5F2EB]"
              >
                Zioelite Luxury Hotel
              </h2>
              <p className="mt-2 font-serif text-xl sm:text-2xl italic text-[#8C6621] dark:text-[#E5C270]">
                Stay Luxury, Feel at Home.
              </p>

              <div className="mt-6 space-y-4 text-sm sm:text-base leading-relaxed text-[#47433C] dark:text-[#C8C1B5]">
                <p>
                  Welcome to <strong className="font-semibold text-[#141311] dark:text-[#F5F2EB]">Zioelite Luxury Hotel</strong>, where comfort meets elegance and every stay is designed to feel like home. Located at Uwem Edet Close, Redemption Estate, Nsukara, Uyo, Akwa Ibom State, Nigeria, we offer a welcoming hospitality experience for business travellers, families, couples and leisure guests seeking comfort, relaxation and quality service.
                </p>
                <p>
                  At Zioelite Luxury Hotel, we believe that hospitality goes beyond providing accommodation. It is about creating memorable experiences through a peaceful environment, comfortable rooms, attentive service and facilities designed to make every guest feel valued.
                </p>
                <p>
                  Our hotel offers carefully designed accommodation options to suit different preferences and budgets, ensuring that every guest enjoys a pleasant and relaxing stay. Whether you are visiting Uyo for business, vacation or a special occasion, we are committed to making your experience exceptional.
                </p>
              </div>
            </div>

            <div className="mt-8 flex items-start gap-3 border-t border-[#E5E0D5] dark:border-[#242320] pt-5 text-xs sm:text-sm text-[#5C574F] dark:text-[#B3ACA0]">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0 text-[#8C6621] dark:text-[#D8B15B]"
                aria-hidden="true"
              />
              <div>
                <span className="font-semibold text-[#141311] dark:text-[#F5F2EB]">Visit Us: </span>
                <span>5, Uwem Edet Close, Redemption Estate, Nsukara, Uyo, Akwa Ibom State, Nigeria.</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative h-full min-h-[320px] overflow-hidden rounded-lg border border-[#E5E0D5] dark:border-[#262522] bg-[#141416]">
              <HotelImage
                src={HOTEL_PHOTOS.exterior}
                alt={`${HOTEL_INFO.name} residence at Redemption Estate, Nsukara, Uyo`}
                fallbackLabel={HOTEL_INFO.name}
                className="h-full w-full object-cover object-center lg:h-full"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/35 to-transparent"
              />
              <div className="absolute inset-x-5 bottom-5 text-white">
                <p className="font-serif text-lg font-semibold leading-snug">
                  Zioelite Luxury Hotel
                </p>
                <p className="mt-0.5 text-xs text-[#E5DEC9]">
                  Redemption Estate, Nsukara · Uyo, Akwa Ibom State
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Lower Three-Column Editorial Narrative */}
        <div className="mt-16 grid grid-cols-1 gap-10 border-t border-[#E5E0D5] dark:border-[#242320] pt-12 lg:grid-cols-3">
          {/* 01. Our Accommodation */}
          <div>
            <p className="font-mono text-xs text-[#8C6621] dark:text-[#D8B15B]">01.</p>
            <h3 className="mt-1.5 font-serif text-2xl font-semibold text-[#141311] dark:text-[#F5F2EB]">
              Our Accommodation
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#5C574F] dark:text-[#B3ACA0]">
              We offer three room categories designed to provide comfort, privacy and relaxation:
            </p>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#47433C] dark:text-[#C8C1B5]">
              <li className="border-t border-[#ECE7DD] dark:border-[#22211E] pt-3">
                <span className="font-semibold text-[#141311] dark:text-[#F5F2EB]">
                  Executive Room –{' '}
                  <span className="font-mono tabular-nums text-[#8C6621] dark:text-[#E5C270]">
                    ₦35,000
                  </span>{' '}
                  per night:
                </span>{' '}
                An elevated accommodation experience for guests who appreciate added comfort and elegance.
              </li>
              <li className="border-t border-[#ECE7DD] dark:border-[#22211E] pt-3">
                <span className="font-semibold text-[#141311] dark:text-[#F5F2EB]">
                  Standard Room –{' '}
                  <span className="font-mono tabular-nums text-[#8C6621] dark:text-[#E5C270]">
                    ₦30,000
                  </span>{' '}
                  per night:
                </span>{' '}
                A comfortable and welcoming option for a relaxing and enjoyable stay.
              </li>
              <li className="border-t border-[#ECE7DD] dark:border-[#22211E] pt-3">
                <span className="font-semibold text-[#141311] dark:text-[#F5F2EB]">
                  Deluxe Room –{' '}
                  <span className="font-mono tabular-nums text-[#8C6621] dark:text-[#E5C270]">
                    ₦25,000
                  </span>{' '}
                  per night:
                </span>{' '}
                An affordable accommodation option designed to deliver convenience and comfort.
              </li>
            </ul>
          </div>

          {/* 02. More Than Just Accommodation */}
          <div>
            <p className="font-mono text-xs text-[#8C6621] dark:text-[#D8B15B]">02.</p>
            <h3 className="mt-1.5 font-serif text-2xl font-semibold text-[#141311] dark:text-[#F5F2EB]">
              More Than Just Accommodation
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#5C574F] dark:text-[#B3ACA0]">
              Zioelite Luxury Hotel offers more than a place to sleep. Guests can enjoy our hospitality and entertainment facilities, including:
            </p>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#47433C] dark:text-[#C8C1B5]">
              <li className="border-t border-[#ECE7DD] dark:border-[#22211E] pt-3">
                <span className="font-semibold text-[#141311] dark:text-[#F5F2EB]">Restaurant:</span>{' '}
                Enjoy delicious meals and a welcoming dining experience.
              </li>
              <li className="border-t border-[#ECE7DD] dark:border-[#22211E] pt-3">
                <span className="font-semibold text-[#141311] dark:text-[#F5F2EB]">VIP Bar:</span>{' '}
                An exclusive setting for relaxation, socialising and refreshments.
              </li>
              <li className="border-t border-[#ECE7DD] dark:border-[#22211E] pt-3">
                <span className="font-semibold text-[#141311] dark:text-[#F5F2EB]">Bush Bar:</span>{' '}
                A relaxed outdoor atmosphere for unwinding and enjoying memorable moments.
              </li>
            </ul>
          </div>

          {/* 03. Our Commitment */}
          <div className="flex flex-col justify-between">
            <div>
              <p className="font-mono text-xs text-[#8C6621] dark:text-[#D8B15B]">03.</p>
              <h3 className="mt-1.5 font-serif text-2xl font-semibold text-[#141311] dark:text-[#F5F2EB]">
                Our Commitment
              </h3>
              <div className="mt-3 space-y-3.5 text-sm leading-relaxed text-[#47433C] dark:text-[#C8C1B5]">
                <p>
                  Our commitment is to deliver quality hospitality through excellent guest service, a clean and comfortable environment, convenience and attention to detail. We continuously strive to make every visit enjoyable and every guest experience worthwhile.
                </p>
                <p>
                  Whether you are staying for a night or an extended visit, Zioelite Luxury Hotel is your destination for comfort, relaxation and warm hospitality in Uyo.
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-[#ECE7DD] dark:border-[#22211E] pt-4">
              <p className="font-serif text-lg font-semibold text-[#141311] dark:text-[#F5F2EB]">
                Zioelite Luxury Hotel –{' '}
                <span className="italic text-[#8C6621] dark:text-[#E5C270]">
                  Stay Luxury, Feel at Home.
                </span>
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#6B655C] dark:text-[#A39C90]">
                Visit Us: 5, Uwem Edet Close, Redemption Estate, Nsukara, Uyo, Akwa Ibom State, Nigeria.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
