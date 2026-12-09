export const HOTEL_INFO = {
  name: 'Zioelite Luxury Hotel',
  shortName: 'Zioelite',
  tagline: 'Stay Luxury, Feel at Home.',
  address: 'No. 5, Uwem Edet Close, Redemption Estate, Nsukara, Uyo, Akwa Ibom State, Nigeria',
  city: 'Uyo, Akwa Ibom State',
  phonePrimary: '+234 807 335 8846',
  phonePrimaryHref: 'tel:+2348073358846',
  phoneWhatsApp: '+234 902 030 3989',
  whatsappDigits: '2349020303989',
  totalRooms: 12,
  checkInTime: '2:00 PM',
  checkOutTime: '12:00 PM',
} as const;

export const OFFICIAL_BANK_ACCOUNT = {
  accountName: 'Zioelite Luxury Hotels Ltd',
  accountNumber: '2050021055',
  bankName: 'First Bank of Nigeria',
} as const;

export const HOTEL_PHOTOS = {
  logo: '/assets/aistudio/IMG-20261111-WA0015_41e842bd.jpg',
  exterior: '/assets/aistudio/file_00000000cb188210bda28e3d19079c67_e6a9a6b5.png',
  bedroom: '/assets/aistudio/images_58783a52.jpeg',
  executiveSuite: '/assets/aistudio/file_00000000b9a881f4ad4a3df4b2fb5b1a_f2f0c2fe.png',
  standardRoom: '/assets/aistudio/file_00000000f0788210bb0bb79374186d22_6f902d59.png',
  deluxeRoom: '/assets/aistudio/file_00000000ed3081f491d6f617994c0112_c577f978.png',
  bathroom: '/assets/aistudio/file_00000000e6bc8210aa9ff9abfd425b04_71ea5f90.png',
  powerSupply: '/assets/aistudio/file_0000000057bc8210a20576046673da52_109ae98b.png',
  loungeBar: '/assets/aistudio/images__8__c57714d9.jpeg',
  reception: '/assets/aistudio/file_00000000b53482108c6c45323474982c_5ab26e9b.png',
  staircase: '/assets/aistudio/file_00000000c8648210b7c82dfe0b55c9c2_485009b0.png',
} as const;

export type RoomClassId = 'executive' | 'standard' | 'deluxe';

export interface RoomClassSpec {
  id: RoomClassId;
  name: string;
  pricePerNight: number;
  roomCount: number;
  roomNumbers: string[];
  wing: string;
  maxGuests: number;
  bedType: string;
  sizeLabel: string;
  summary: string;
  highlights: string[];
  image: string;
  imagePosition?: string;
}

export const ROOM_CLASSES: RoomClassSpec[] = [
  {
    id: 'executive',
    name: 'Executive Suite',
    pricePerNight: 35000,
    roomCount: 4,
    roomNumbers: ['201', '202', '203', '204'],
    wing: 'Upper Residence Wing',
    maxGuests: 2,
    bedType: 'King Bed & Lounge Corner',
    sizeLabel: '42 sqm',
    summary:
      'Our premier upper-floor sanctuary featuring warm timber paneling, a plush king bed dressed in crisp cotton linen, leather lounge chair with ottoman, and serene Redemption Estate views.',
    highlights: [
      'Priority VIP Bar lounge seating',
      'Full-length sheer & blackout drapery',
      'Dedicated work desk & high-speed Wi-Fi',
      'Complimentary welcome refreshment',
    ],
    image: HOTEL_PHOTOS.executiveSuite,
    imagePosition: 'object-center',
  },
  {
    id: 'standard',
    name: 'Standard Room',
    pricePerNight: 30000,
    roomCount: 4,
    roomNumbers: ['105', '106', '107', '108'],
    wing: 'Gallery & Atrium Wing',
    maxGuests: 2,
    bedType: 'Queen Luxury Bed',
    sizeLabel: '34 sqm',
    summary:
      'Thoughtfully proportioned for business and leisure travelers in Uyo, offering quiet comfort steps away from the grand marble staircase, front concierge desk, and restaurant lounge.',
    highlights: [
      'Quiet inner-estate acoustic insulation',
      'Direct dial room telephone to concierge',
      'Curated minibar & electronic room safe',
      '24-hour uninterrupted power & AC',
    ],
    image: HOTEL_PHOTOS.standardRoom,
    imagePosition: 'object-center',
  },
  {
    id: 'deluxe',
    name: 'Deluxe Room',
    pricePerNight: 25000,
    roomCount: 4,
    roomNumbers: ['101', '102', '103', '104'],
    wing: 'Courtyard & Reception Wing',
    maxGuests: 2,
    bedType: 'Double Plush Bed',
    sizeLabel: '28 sqm',
    summary:
      'Refined contemporary comfort at exceptional value, with immediate ground-level access to our 24-hour reception, restaurant dining, and open-air thatched Bush Bar pavilion.',
    highlights: [
      'Effortless ground-wing courtyard access',
      'All 10 signature Zioelite guest amenities',
      'Smart television & bedside reading lamps',
      'Fresh daily housekeeping & plush towels',
    ],
    image: HOTEL_PHOTOS.deluxeRoom,
    imagePosition: 'object-center',
  },
];

export interface GuestAmenity {
  id: string;
  label: string;
  detail: string;
}

export const GUEST_ROOM_AMENITIES: GuestAmenity[] = [
  { id: 'bed-linen', label: 'Bed and linen', detail: 'Orthopedic mattress with crisp high-thread-count cotton sheets and plush pillows.' },
  { id: 'air-conditioning', label: 'Air conditioning', detail: 'Whisper-quiet split climate control backed by uninterrupted 24/7 power.' },
  { id: 'wifi', label: 'Wi-Fi', detail: 'Complimentary high-speed wireless internet throughout every room and lounge.' },
  { id: 'television', label: 'Television', detail: 'Wall-mounted HD smart television with satellite entertainment and sports.' },
  { id: 'telephone', label: 'Telephone', detail: 'In-room intercom for instant 24-hour reception, dining, and housekeeping.' },
  { id: 'safe', label: 'Safe', detail: 'Personal electronic security safe sized for travel documents and valuables.' },
  { id: 'minibar', label: 'Minibar', detail: 'Chilled in-room refreshment cabinet stocked with water, soft drinks, and snacks.' },
  { id: 'wardrobe', label: 'Wardrobe', detail: 'Spacious fitted wooden wardrobe with hangers and luggage storage shelf.' },
  { id: 'toiletries', label: 'Toiletries', detail: 'Curated bath gel, conditioning shampoo, gentle soap, and grooming essentials.' },
  { id: 'towels', label: 'Towels', detail: 'Freshly laundered heavyweight bath, hand, and face cotton towels daily.' },
];

export interface FacilityItem {
  id: string;
  index: string;
  name: string;
  hours: string;
  summary: string;
  offerings: string[];
  image: string;
  imageClass: string;
}

export const HOTEL_FACILITIES: FacilityItem[] = [
  {
    id: 'vip-bar',
    index: '01',
    name: 'VIP Bar',
    hours: '12:00 PM – 1:00 AM Daily',
    summary:
      'An intimate timber-slatted lounge illuminated by warm brass pendants, plush cognac leather sofas, and attentive table service tailored for private conversations and executive evenings.',
    offerings: ['Aged spirits & single malts', 'Signature house cocktails', 'Private lounge seating'],
    image: HOTEL_PHOTOS.loungeBar,
    imageClass: 'object-right-top',
  },
  {
    id: 'restaurant',
    index: '02',
    name: 'Restaurant',
    hours: '7:00 AM – 10:30 PM Daily',
    summary:
      'Enjoy authentic Akwa Ibom culinary heritage alongside continental classics in our marble-floored dining room—or request direct room service via your in-room telephone.',
    offerings: ['Afang, Edikang Ikong & Fisherman Soup', 'Continental breakfast & grill plates', 'In-room dining delivery'],
    image: HOTEL_PHOTOS.loungeBar,
    imageClass: 'object-left-bottom',
  },
  {
    id: 'bush-bar',
    index: '03',
    name: 'Bush Bar',
    hours: '4:00 PM – 12:00 AM Daily',
    summary:
      'Set beneath our handcrafted thatched-roof pavilion beside the main residence, the Bush Bar blends Uyo’s warm evening breeze with fresh charcoal grills, chilled drinks, and lively hospitality.',
    offerings: ['Charcoal-grilled fish & spiced suya', 'Chilled local & imported beverages', 'Open-air thatched pavilion'],
    image: HOTEL_PHOTOS.exterior,
    imageClass: 'object-[92%_68%]',
  },
];

export interface HeroSlide {
  id: string;
  image: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  objectPosition: string;
  imageFit?: 'cover' | 'contain';
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'facade',
    image: HOTEL_PHOTOS.exterior,
    eyebrow: 'Redemption Estate, Nsukara · Uyo',
    title: 'Stay Luxury, Feel at Home.',
    subtitle:
      'An intimate 12-room sanctuary in Akwa Ibom State, uniting bold contemporary architecture with warm Nigerian hospitality.',
    objectPosition: 'object-center',
  },
  {
    id: 'executive-suite',
    image: HOTEL_PHOTOS.executiveSuite,
    eyebrow: 'Executive Suite · ₦35,000 / Night',
    title: 'Refined Executive Comfort & Calm.',
    subtitle:
      'Tufted velvet headboard, crisp striped cotton linen, dedicated work desk, smart television, and blackout drapes.',
    objectPosition: 'object-center',
  },
  {
    id: 'suite',
    image: HOTEL_PHOTOS.bedroom,
    eyebrow: 'Executive · Standard · Deluxe',
    title: 'Twelve Curated Suites Crafted for Deep Rest.',
    subtitle:
      'Timber-warmed bedrooms with crisp cotton linen, 24-hour climate control, minibar, smart TV, and private calm.',
    objectPosition: 'object-center',
  },
  {
    id: 'power-supply',
    image: HOTEL_PHOTOS.powerSupply,
    eyebrow: 'Dedicated Mikano SP 60 & Backup Unit',
    title: '24 Hours Uninterrupted Power Supply.',
    subtitle:
      'Enjoy continuous air conditioning, high-speed Wi-Fi, lighting, and seamless comfort around the clock.',
    objectPosition: 'object-center',
  },
  {
    id: 'lounge',
    image: HOTEL_PHOTOS.loungeBar,
    eyebrow: 'VIP Bar · Restaurant · Bush Bar',
    title: 'Fine Dining & Evenings Worth Lingering For.',
    subtitle:
      'From Akwa Ibom signature dishes in our dining lounge to chilled cocktails at the VIP Bar and open-air grills under thatch.',
    objectPosition: 'object-center',
  },
  {
    id: 'reception',
    image: HOTEL_PHOTOS.reception,
    eyebrow: '24-Hour Front Desk & Concierge',
    title: 'Effortless Arrival, Day or Night.',
    subtitle:
      'Seamless reservations synced directly with our front desk, backed by instant WhatsApp concierge on +234 902 030 3989.',
    objectPosition: 'object-center',
  },
  {
    id: 'staircase',
    image: HOTEL_PHOTOS.staircase,
    eyebrow: 'No. 5, Uwem Edet Close, Uyo',
    title: 'Quiet Elegance on Every Floor.',
    subtitle:
      'Polished mahogany marble halls, serene estate surroundings, and personal attention reserved for a 12-room residence.',
    objectPosition: 'object-center',
  },
  {
    id: 'brand-emblem',
    image: HOTEL_PHOTOS.logo,
    eyebrow: 'Zioelite Luxury Hotel · Uyo, Akwa Ibom State',
    title: 'Distinguished Hospitality in Redemption Estate.',
    subtitle:
      'Direct reservations, VIP Bar, Restaurant, open-air Bush Bar, and 24-hour care at No. 5, Uwem Edet Close.',
    objectPosition: 'object-center',
    imageFit: 'contain',
  },
];

export interface GuestTestimonial {
  id: string;
  guestName: string;
  role: string;
  roomClass: string;
  stayDate: string;
  quote: string;
}

export const GUEST_TESTIMONIALS: GuestTestimonial[] = [
  {
    id: 't1',
    guestName: 'Engr. Edidiong Akpan',
    role: 'Energy Consultant, Port Harcourt',
    roomClass: 'Executive Suite',
    stayDate: 'October 2026',
    quote:
      'I stayed three nights for a project in Uyo and felt genuinely cared for. The Executive room air conditioning and Wi-Fi never faltered, the timber interiors feel serene, and check-in took under two minutes.',
  },
  {
    id: 't2',
    guestName: 'Dr. Nneka Okafor',
    role: 'Medical Director, Abuja',
    roomClass: 'Standard Room',
    stayDate: 'September 2026',
    quote:
      'Redemption Estate is remarkably peaceful compared to busier roads. After long clinic conferences, having authentic Fisherman Soup in the restaurant and quiet marble corridors upstairs made all the difference.',
  },
  {
    id: 't3',
    guestName: 'Babatunde Adeyemi',
    role: 'Regional Sales Lead, Lagos',
    roomClass: 'Deluxe Room',
    stayDate: 'November 2026',
    quote:
      'For ₦25,000 a night, the Deluxe room outperforms hotels twice the price. My colleagues and I spent our evenings at the thatched Bush Bar and VIP Bar—spotless service from reception to checkout.',
  },
];

export interface HotelSpecialEvent {
  id: string;
  title: string;
  schedule: string;
  venue: 'Bush Bar' | 'VIP Bar' | 'Restaurant';
  description: string;
  highlight: string;
}

export const INITIAL_SPECIAL_EVENTS: HotelSpecialEvent[] = [
  {
    id: 'evt-bush-grill',
    title: 'Friday Bush Bar Live Grill & Acoustic Evening',
    schedule: 'Every Friday · 6:30 PM – 11:30 PM',
    venue: 'Bush Bar',
    description:
      'Freshly grilled croaker fish, spiced beef suya, chilled palm wine, and mellow acoustic guitars beneath the thatched pavilion.',
    highlight: 'Complimentary welcome drink for in-house guests',
  },
  {
    id: 'evt-akwa-feast',
    title: 'Sunday Akwa Ibom Heritage Table',
    schedule: 'Every Sunday · 1:00 PM – 8:00 PM',
    venue: 'Restaurant',
    description:
      'Chef-prepared Afang, Edikang Ikong, Editan, and fresh Fisherman Soup served with pounded yam and chilled zobo.',
    highlight: 'Reserve a table ahead via WhatsApp or front desk',
  },
  {
    id: 'evt-vip-mixer',
    title: 'Executive VIP Lounge Unwind',
    schedule: 'Thursdays & Saturdays · 7:00 PM – 12:00 AM',
    venue: 'VIP Bar',
    description:
      'Curated single-malt flights, signature citrus cocktails, and smooth jazz in our private timber-lined VIP Bar.',
    highlight: 'Priority lounge seating for Executive Suite guests',
  },
];

export type ReservationStatus =
  | 'confirmed'
  | 'room_assigned'
  | 'checked_in'
  | 'checked_out'
  | 'cancelled';

export type PaymentMethod = 'transfer' | 'card';

export type PaymentStatus = 'pending_verification' | 'paid' | 'pay_on_arrival';

export interface ReservationRecord {
  id: string;
  confirmationCode: string;
  guestSessionId: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  roomClass: RoomClassId;
  roomClassName: string;
  assignedRoomNumber: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guestsCount: number;
  nightlyRate: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference?: string;
  specialRequests: string;
  status: ReservationStatus;
  pmsSyncStatus: 'synced' | 'pending' | 'external_pushed';
  pmsExternalId?: string;
  createdAt: string;
  updatedAt: string;
  offlineQueued?: boolean;
}

export type PhysicalRoomStatus = 'available' | 'occupied' | 'housekeeping' | 'maintenance';

export interface PhysicalRoom {
  roomNumber: string;
  roomClass: RoomClassId;
  wing: string;
  status: PhysicalRoomStatus;
  currentReservationCode?: string;
}

export interface GuestSessionInfo {
  sessionId: string;
  guestCode: string;
  displayName: string;
  email: string;
  phone: string;
  signedInAt: string;
  autoLoggedIn: boolean;
}

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}
