// E-Saloon — localStorage store (standalone version).
//
// HONEST LIMIT: orders/queues live in the visitor's own browser only.
// A salon owner on their phone will NOT see a customer's serial taken
// on another phone until a shared database is added. To add one:
//   1. Create a free Postgres database (Supabase or Neon).
//   2. Set DATABASE_URL in Vercel.
//   3. Replace this store with API routes backed by Postgres
//      (salons, queue_entries tables), keeping the same types in
//      src/lib/data.ts. The pages stay the same — only this file changes.
import { QueueEntry, Salon, SEED_SALONS, seedQueues, seedSalons } from './data';

const SALONS_KEY = 'esaloon:salons:v1';
const QUEUE_KEY = 'esaloon:queue:v1';
const SEQ_KEY = 'esaloon:seq:v1';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function read<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full / private mode — the app keeps working in memory only
  }
}

export function ensureSeeded(): void {
  if (!isBrowser()) return;
  if (!window.localStorage.getItem(SALONS_KEY)) {
    const now = Date.now();
    write(SALONS_KEY, seedSalons(now));
    write(QUEUE_KEY, seedQueues(now));
    write(SEQ_KEY, { 'gentlemens-den': 13, 'royal-touch': 22, 'urban-clippers': 31, 'style-studio': 42, 'classic-cuts': 50 });
  }
}

export function listSalons(): Salon[] {
  if (!isBrowser()) return SEED_SALONS;
  ensureSeeded();
  const stored = read<Salon[]>(SALONS_KEY, []);
  return stored.length > 0 ? stored : SEED_SALONS;
}

export function getSalon(id: string): Salon | undefined {
  return listSalons().find((s) => s.id === id);
}

export function saveSalon(salon: Salon): void {
  const all = listSalons();
  const i = all.findIndex((s) => s.id === salon.id);
  if (i >= 0) all[i] = salon;
  else all.push(salon);
  write(SALONS_KEY, all);
}

export function listQueue(salonId: string): QueueEntry[] {
  ensureSeeded();
  return read<QueueEntry[]>(QUEUE_KEY, []).filter((q) => q.salonId === salonId);
}

export function listAllQueue(): QueueEntry[] {
  ensureSeeded();
  return read<QueueEntry[]>(QUEUE_KEY, []);
}

function saveQueue(all: QueueEntry[]): void {
  write(QUEUE_KEY, all);
}

/** Approx wait (minutes) for a new customer at this salon right now. */
export function approxWaitMin(salonId: string): number {
  const q = listQueue(salonId).filter((e) => e.status === 'waiting' || e.status === 'serving');
  let total = 0;
  for (const e of q) {
    if (e.status === 'serving') {
      const elapsed = Math.max(0, Math.floor((Date.now() - e.createdAt) / 60000));
      total += Math.max(0, e.durationMin - elapsed);
    } else {
      total += e.durationMin;
    }
  }
  return total;
}

export function waitingCount(salonId: string): number {
  return listQueue(salonId).filter((e) => e.status === 'waiting').length;
}

export function servingNow(salonId: string): QueueEntry | undefined {
  return listQueue(salonId).find((e) => e.status === 'serving');
}

export function takeSerial(input: {
  salonId: string;
  customerName: string;
  phone: string;
  serviceId: string;
  barber: string;
}): QueueEntry {
  const salon = getSalon(input.salonId);
  if (!salon) throw new Error('Salon not found');
  const service = salon.services.find((s) => s.id === input.serviceId) ?? salon.services[0];
  const seq = read<Record<string, number>>(SEQ_KEY, {});
  const next = (seq[input.salonId] ?? 50) + 1;
  seq[input.salonId] = next;
  write(SEQ_KEY, seq);

  const wait = approxWaitMin(input.salonId);
  const entry: QueueEntry = {
    id: `${input.salonId}-${Date.now()}`,
    code: `ES-${next}`,
    salonId: input.salonId,
    customerName: input.customerName.trim(),
    phone: input.phone.trim(),
    serviceId: service.id,
    serviceName: service.name,
    durationMin: service.durationMin,
    priceBdt: service.priceBdt,
    barber: input.barber || 'Any available',
    status: 'waiting',
    createdAt: Date.now(),
    estimatedTurnAt: Date.now() + wait * 60000,
  };
  const all = listAllQueue();
  all.push(entry);
  saveQueue(all);
  return entry;
}

export function updateEntry(id: string, patch: Partial<QueueEntry>): void {
  const all = listAllQueue().map((e) => (e.id === id ? { ...e, ...patch } : e));
  saveQueue(all);
}

/** Move the first waiting customer to "serving". Returns the entry or undefined. */
export function callNext(salonId: string): QueueEntry | undefined {
  const q = listQueue(salonId);
  const next = q.filter((e) => e.status === 'waiting').sort((a, b) => a.createdAt - b.createdAt)[0];
  if (!next) return undefined;
  updateEntry(next.id, { status: 'serving' });
  return { ...next, status: 'serving' };
}

export function findSerial(codeOrPhone: string): QueueEntry[] {
  const needle = codeOrPhone.trim().toLowerCase();
  if (!needle) return [];
  return listAllQueue().filter(
    (e) => e.code.toLowerCase() === needle || e.phone.replace(/[^0-9]/g, '').endsWith(needle.replace(/[^0-9]/g, '')) ,
  );
}
