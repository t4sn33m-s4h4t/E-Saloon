'use client';

import { useMemo, useState } from 'react';
import { DHAKA_AREAS, formatWait } from '../lib/data';
import { approxWaitMin, listSalons, servingNow, waitingCount } from '../lib/store';

export default function HomePage() {
  const [salons] = useState(() => listSalons());
  const [area, setArea] = useState('All areas');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'wait' | 'rating' | 'name'>('wait');

  const filtered = useMemo(() => {
    let list = salons.filter((s) => {
      const areaOk = area === 'All areas' || s.area === area;
      const q = query.trim().toLowerCase();
      const textOk = !q || s.name.toLowerCase().includes(q) || s.address.toLowerCase().includes(q) || s.area.toLowerCase().includes(q);
      return areaOk && textOk;
    });
    list = [...list].sort((a, b) => {
      if (sort === 'wait') return approxWaitMin(a.id) - approxWaitMin(b.id);
      if (sort === 'rating') return b.rating - a.rating;
      return a.name.localeCompare(b.name);
    });
    return list;
  }, [salons, area, query, sort]);

  const totalWaiting = salons.reduce((n, s) => n + waitingCount(s.id), 0);

  return (
    <>
      <section className="hero">
        <h1>Skip the wait at the salon.</h1>
        <p className="lede" style={{ color: '#d1fae5' }}>
          E-Saloon is the salon queue system for Dhaka. Find a salon near you, take a serial from
          home, watch your live timer, and walk in when it is your turn. No more sitting and waiting.
        </p>
        <div className="stats">
          <div><b>{salons.length}</b> salons in Dhaka</div>
          <div><b>{totalWaiting}</b> people waiting now</div>
          <div><b>৳0</b> booking fee · pay offline</div>
        </div>
      </section>

      <section className="steps">
        <div className="step"><b>1 · Pick a salon</b>Search by your area — Dhanmondi, Mirpur, Uttara, Gulshan and more. See the live queue and approx wait before you go.</div>
        <div className="step"><b>2 · Take a serial</b>Choose your service and barber. You get a serial like ES-12 with your approx wait and a live countdown timer.</div>
        <div className="step"><b>3 · Walk in on time</b>Come when your timer says so. Pay offline at the salon — cash, bKash or Nagad at the counter.</div>
      </section>

      <h2>Find a salon in Dhaka</h2>
      <div className="toolbar">
        <select value={area} onChange={(e) => setArea(e.target.value)} aria-label="Filter by area">
          <option>All areas</option>
          {DHAKA_AREAS.map((a) => (<option key={a} value={a}>{a}</option>))}
        </select>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search salon or address…"
          aria-label="Search salons"
          style={{ flex: 1, minWidth: 200 }}
        />
        <select value={sort} onChange={(e) => setSort(e.target.value as 'wait' | 'rating' | 'name')} aria-label="Sort salons">
          <option value="wait">Shortest wait first</option>
          <option value="rating">Highest rated</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>

      {filtered.length === 0 && (
        <p>No salons match that search. Try another area, or <a href="/register">register a salon</a>.</p>
      )}

      <div className="grid">
        {filtered.map((s) => {
          const wait = approxWaitMin(s.id);
          const waiting = waitingCount(s.id);
          const serving = servingNow(s.id);
          return (
            <article className="card salon-card" key={s.id}>
              <img src={s.photos[0]} alt={s.name} loading="lazy" />
              <div className="body">
                <h3>{s.name}</h3>
                <p className="meta">★ {s.rating.toFixed(1)} ({s.reviews} reviews) · {s.area}</p>
                <p className="meta">{s.address}</p>
                <p>
                  {s.paused ? (
                    <span className="badge paused">Queue paused</span>
                  ) : wait === 0 ? (
                    <span className="badge open">No wait — walk in</span>
                  ) : wait <= 20 ? (
                    <span className="badge open">Short wait</span>
                  ) : (
                    <span className="badge busy">Busy</span>
                  )}
                  <span className="badge offline">Pay offline</span>
                </p>
                <p>
                  <b>{waiting} waiting</b> · approx wait <b>{formatWait(wait)}</b>
                  {serving && <> · now serving <b>{serving.code}</b></>}
                </p>
                <p className="meta">
                  From <span className="price">{Math.min(...s.services.map((x) => x.priceBdt)) ? `৳${Math.min(...s.services.map((x) => x.priceBdt))}` : ''}</span> · {s.services.length} services
                </p>
                <div className="row">
                  <a className="btn" href={`/salon/${s.id}`}>Take serial</a>
                  <a className="btn secondary" href={`/salon/${s.id}`}>View pricelist</a>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>Own a salon in Dhaka?</h2>
        <p>Register your salon with its location, services and pricelist, and photos. Customers take
          serials online, you manage the queue from your dashboard with a 4-digit PIN. No commission,
          no online payment — customers pay offline at your counter.</p>
        <a className="btn" href="/register">Register your salon — free</a>
      </section>
    </>
  );
}
