# E-Saloon — Skip the wait at the salon | Dhaka

**Live: https://e-saloon.vercel.app/**

Salon queue system for Dhaka, Bangladesh.

Going to the salon usually means sitting and waiting a long time. With E-Saloon,
customers find a salon near them, take a serial from home, see their approx wait
time and a live countdown timer, and walk in when it is their turn. Salons register
themselves with location, services, pricelist and photos, and manage the queue from
a PIN-protected dashboard. **Pay offline at the salon** — cash, bKash or Nagad at
the counter. No online payment, no commission.

## Screenshot

![E-Saloon homepage](screenshot.png)

## Features

- **Homepage** — hero, how it works, search/filter salons by Dhaka area
  (Dhanmondi, Mirpur, Uttara, Gulshan, Banani, Mohammadpur, Bashundhara,
  Motijheel, Old Dhaka, Badda), sort by shortest wait / rating / name.
  Each salon card shows photo, rating, area, open/closed status, people
  waiting, approx wait, and who is being served now.
- **Salon page** — photos, services & pricelist (BDT), location, opening
  hours, live queue board, and a **Take serial** form (name, phone,
  service, preferred barber). You get a serial like `ES-12` with your
  approx wait and a **live countdown timer** to your turn.
- **My Serial** — check your place in the queue by serial code (ES-12)
  or phone number, with the live timer.
- **Salon registration** — salon name, owner, phone, area/address, hours,
  barbers, photo URL, and services with price + duration. The owner sets a
  **4-digit PIN** to manage the queue later.
- **Salon dashboard (PIN-protected)** — today's queue, **Call next**,
  mark served / no-show, pause/resume the queue, edit services and prices,
  and today's takings (pay offline).
- **Seeded with 5 realistic Dhaka salons** so the site looks alive on first load.

## Pages

| Page | What it does |
|---|---|
| `/` | Homepage — find a salon, live wait times |
| `/salon/[id]` | Salon detail, live queue, take a serial + timer |
| `/my-serial` | Check your serial by code or phone |
| `/register` | Register a salon |
| `/dashboard` | Salon dashboard (PIN) — manage the queue |

## Run locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

Build / production check:

```bash
npm run build
npm start
```

Requires Node 18+.

## Deploy on Vercel (recommended)

1. Push this folder to GitHub.
2. In [Vercel](https://vercel.com) → **Add New → Project** → import that repo.
3. Framework preset: **Next.js**. Leave the build command as `npm run build`.
4. Deploy. Vercel gives you a live `*.vercel.app` link with SSL.
5. Optional: add your own domain in Vercel → Project → Settings → Domains.

No environment variables are needed for the standalone version.

## Data — how queues are stored

**Standalone version (default):** salons and queues live in the browser via
`localStorage`, through the store in `src/lib/store.ts`. That means:

- It works with no database and no server.
- Serials taken on one device/browser are **not** visible on another
  device — a salon owner on their phone will not see a customer's serial
  taken on the customer's phone until a shared database is added (below).

## Adding a Postgres database (when you are ready)

1. Create a free Postgres database on **Supabase** or **Neon**.
2. In Vercel → Project → Settings → Environment Variables, set:
   ```
   DATABASE_URL=postgresql://user:password@host:5432/esaloon
   ```
3. Replace the `localStorage` store in `src/lib/store.ts` with API routes
   backed by Postgres tables (`salons`, `queue_entries`), keeping the same
   types in `src/lib/data.ts`. The pages stay the same — only the storage
   layer changes.
4. Redeploy on Vercel and test: take a serial on one phone, check the
   dashboard on another.

## Honest limits

- **localStorage only** in this build (see above) — per-browser data until a shared database is added.
- **The 4-digit PIN is a simple v1 lock**, not bank-grade security. It keeps
  casual visitors out of a salon's dashboard, but the PIN is stored in plain
  text in the browser. Do not reuse a banking or email PIN here. For a real
  launch, put the dashboard behind proper accounts (e.g. phone OTP).
- **Photos are URLs / placeholders** (picsum seeds). Replace them with real
  salon photos when a salon registers.
- **Wait times are estimates** from service durations, not GPS or live
  chair tracking. A barber running late makes the timer run late too.
- Prices are set by each salon and may change — the salon's own pricelist
  on the day is what counts.

## Tech

Next.js 14 (App Router) + React 18 + TypeScript. No UI framework,
no external fonts — plain CSS in `src/app/globals.css`, so it builds
fast and works offline once loaded.
