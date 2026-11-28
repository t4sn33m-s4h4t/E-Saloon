// E-Saloon — types, Dhaka areas and seed salons.

export const DHAKA_AREAS = [
  'Dhanmondi',
  'Mirpur',
  'Uttara',
  'Gulshan',
  'Banani',
  'Mohammadpur',
  'Bashundhara',
  'Motijheel',
  'Old Dhaka',
  'Badda',
] as const;

export interface Service {
  id: string;
  name: string;
  priceBdt: number;
  durationMin: number;
}

export interface Salon {
  id: string;
  name: string;
  ownerName: string;
  phone: string;
  area: string;
  address: string;
  openingHours: string;
  rating: number;
  reviews: number;
  photos: string[];
  barbers: string[];
  services: Service[];
  /** 4-digit PIN the owner sets at registration. Plain text, v1 only — see README. */
  pin: string;
  paused: boolean;
  /** Set by the owner at registration; seeded salons are listed by the demo. */
  registeredByOwner: boolean;
  createdAt: number;
}

export type QueueStatus = 'waiting' | 'serving' | 'served' | 'no-show';

export interface QueueEntry {
  id: string;
  code: string; // e.g. ES-12
  salonId: string;
  customerName: string;
  phone: string;
  serviceId: string;
  serviceName: string;
  durationMin: number;
  priceBdt: number;
  barber: string;
  status: QueueStatus;
  createdAt: number;
  /** Estimated time (epoch ms) this customer's turn starts, set when the serial is taken. */
  estimatedTurnAt: number;
  servedAt?: number;
}

export function formatBDT(n: number): string {
  return `৳${n.toLocaleString('en-IN')}`;
}

export function formatWait(minutes: number): string {
  if (minutes <= 0) return 'Now';
  if (minutes < 60) return `~${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `~${h} hr` : `~${h} hr ${m} min`;
}

function svc(id: string, name: string, priceBdt: number, durationMin: number): Service {
  return { id, name, priceBdt, durationMin };
}

const COMMON_SERVICES: Service[] = [
  svc('haircut', 'Haircut', 300, 30),
  svc('beard', 'Beard Trim', 150, 15),
  svc('shave', 'Clean Shave', 120, 15),
  svc('facial', 'Facial', 800, 45),
  svc('colour', 'Hair Colour', 1500, 60),
  svc('massage', 'Head Massage', 400, 20),
];

function photo(seed: string, w = 800, h = 500): string {
  return `https://picsum.photos/seed/${seed}/${w}/${h}`;
}

export function seedSalons(now: number): Salon[] {
  const mk = (
    id: string,
    name: string,
    ownerName: string,
    phone: string,
    area: string,
    address: string,
    rating: number,
    reviews: number,
    barbers: string[],
    priceScale: number,
    seed: string,
  ): Salon => ({
    id,
    name,
    ownerName,
    phone,
    area,
    address,
    openingHours: '10:00 AM – 10:00 PM (Fri 2:00 PM – 10:00 PM)',
    rating,
    reviews,
    photos: [photo(`${seed}-1`), photo(`${seed}-2`), photo(`${seed}-3`)],
    barbers,
    services: COMMON_SERVICES.map((s) => ({
      ...s,
      priceBdt: Math.round((s.priceBdt * priceScale) / 50) * 50,
    })),
    pin: '0000',
    paused: false,
    registeredByOwner: false,
    createdAt: now,
  });

  return [
    mk('gentlemens-den', "Gentlemen's Den", 'Rahim Uddin', '01711-234567', 'Dhanmondi', 'House 12, Road 5, Dhanmondi', 4.8, 214, ['Arif', 'Shakib', 'Rony'], 1.0, 'den'),
    mk('urban-clippers', 'Urban Clippers', 'Tanvir Hasan', '01822-345678', 'Mirpur', 'Plot 7, Mirpur 10, Section 10', 4.6, 168, ['Mamun', 'Imran'], 0.85, 'urban'),
    mk('style-studio', 'Style Studio', 'Nusrat Jahan', '01933-456789', 'Uttara', 'House 4, Road 11, Sector 4, Uttara', 4.7, 189, ['Sajib', 'Tanvir', 'Hridoy'], 1.1, 'style'),
    mk('royal-touch', 'Royal Touch Salon', 'Kamal Hossain', '01644-567890', 'Gulshan', 'House 21, Road 9, Gulshan-1', 4.9, 301, ['Rifat', 'Sakib', 'Nayeem', 'Jewel'], 1.4, 'royal'),
    mk('classic-cuts', 'Classic Cuts', 'Abdul Karim', '01555-678901', 'Mohammadpur', 'House 8, Block C, Mohammadpur', 4.5, 142, ['Sumon', 'Babul'], 0.8, 'classic'),
  ];
}

/** Static seed salons, usable on the server too (no localStorage needed).
 *  Used as the SSR fallback so salon pages render on first paint; the
 *  browser store seeds the same salons into localStorage on first load. */
export const SEED_SALONS: Salon[] = seedSalons(1700000000000);

/** A few demo queue entries so the site looks alive on first load. */
export function seedQueues(now: number): QueueEntry[] {
  const entries: QueueEntry[] = [];
  const add = (
    salonId: string,
    code: string,
    customerName: string,
    phone: string,
    service: Service,
    barber: string,
    status: QueueStatus,
    createdMinAgo: number,
    estimatedInMin: number,
  ) => {
    entries.push({
      id: `${salonId}-${code}`,
      code,
      salonId,
      customerName,
      phone,
      serviceId: service.id,
      serviceName: service.name,
      durationMin: service.durationMin,
      priceBdt: service.priceBdt,
      barber,
      status,
      createdAt: now - createdMinAgo * 60000,
      estimatedTurnAt: now + estimatedInMin * 60000,
    });
  };

  const haircut = COMMON_SERVICES[0];
  const beard = COMMON_SERVICES[1];
  const facial = COMMON_SERVICES[3];
  const massage = COMMON_SERVICES[5];

  add('gentlemens-den', 'ES-11', 'Sakib', '01700-111111', haircut, 'Arif', 'serving', 22, 8);
  add('gentlemens-den', 'ES-12', 'Mehedi', '01700-222222', beard, 'Arif', 'waiting', 12, 18);
  add('gentlemens-den', 'ES-13', 'Rafi', '01700-333333', haircut, 'Shakib', 'waiting', 5, 38);
  add('royal-touch', 'ES-21', 'Tanvir', '01700-444444', facial, 'Rifat', 'serving', 30, 15);
  add('royal-touch', 'ES-22', 'Hasan', '01700-555555', haircut, 'Sakib', 'waiting', 9, 30);
  add('urban-clippers', 'ES-31', 'Nabil', '01700-666666', massage, 'Mamun', 'waiting', 3, 12);
  add('style-studio', 'ES-41', 'Farhan', '01700-777777', haircut, 'Sajib', 'serving', 18, 12);
  add('style-studio', 'ES-42', 'Ratul', '01700-888888', beard, 'Tanvir', 'waiting', 6, 22);
  return entries;
}
