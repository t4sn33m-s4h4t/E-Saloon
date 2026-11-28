'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { formatBDT, formatWait, QueueEntry, Salon } from '../../../lib/data';
import {
  approxWaitMin,
  getSalon,
  listQueue,
  servingNow,
  takeSerial,
  waitingCount,
} from '../../../lib/store';

function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return '00:00';
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export default function SalonPage() {
  const params = useParams();
  const id = String(params.id);
  const [salon, setSalon] = useState<Salon | undefined>(() => getSalon(id));
  const [queue, setQueue] = useState<QueueEntry[]>(() => listQueue(id));
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [barber, setBarber] = useState('Any available');
  const [mySerial, setMySerial] = useState<QueueEntry | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const now = useNow(1000);

  useEffect(() => {
    setSalon(getSalon(id));
    if (serviceId === '' && getSalon(id)?.services[0]) {
      setServiceId(getSalon(id)!.services[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Refresh the queue every 15 seconds so the live board stays fresh.
  useEffect(() => {
    const refresh = () => {
      setSalon(getSalon(id));
      setQueue(listQueue(id));
    };
    refresh();
    const t = setInterval(refresh, 15000);
    return () => clearInterval(t);
  }, [id]);

  const wait = useMemo(() => approxWaitMin(id), [queue, id]);
  const waiting = queue.filter((e) => e.status === 'waiting').length;
  const serving = servingNow(id);
  const selectedService = salon?.services.find((s) => s.id === serviceId);

  const liveEntry = mySerial ? queue.find((e) => e.id === mySerial.id) ?? mySerial : null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!salon) return;
    if (salon.paused) {
      setError('This salon has paused its queue for now. Please try again later.');
      return;
    }
    if (name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (phone.replace(/[^0-9]/g, '').length < 10) {
      setError('Please enter a valid phone number (at least 10 digits).');
      return;
    }
    try {
      const entry = takeSerial({ salonId: salon.id, customerName: name, phone, serviceId, barber });
      setMySerial(entry);
      setQueue(listQueue(id));
      setNotice('Serial taken! Save your code — you can check it anytime from “My Serial”.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not take a serial. Try again.');
    }
  }

  if (!salon) {
    return (
      <>
        <h1>Salon not found</h1>
        <p>This salon does not exist (yet). <a href="/">Browse all salons</a> or <a href="/register">register one</a>.</p>
      </>
    );
  }

  const position = liveEntry
    ? queue.filter((e) => (e.status === 'waiting' || e.status === 'serving') && e.createdAt <= liveEntry.createdAt).length
    : 0;

  return (
    <>
      <p><a href="/">← All salons</a></p>
      <h1>{salon.name}</h1>
      <p className="meta">★ {salon.rating.toFixed(1)} ({salon.reviews} reviews) · {salon.area} · {salon.address}</p>
      <p className="meta">Hours: {salon.openingHours} · Call: {salon.phone}</p>
      <p>
        {salon.paused ? (
          <span className="badge paused">Queue paused by the salon</span>
        ) : wait === 0 ? (
          <span className="badge open">No wait — walk in</span>
        ) : (
          <span className="badge busy">Approx wait {formatWait(wait)}</span>
        )}
        <span className="badge offline">Pay offline at the salon</span>
      </p>

      <div className="gallery">
        {salon.photos.map((p, i) => (
          <img key={i} src={p} alt={`${salon.name} photo ${i + 1}`} loading="lazy" />
        ))}
      </div>

      <h2>Live queue</h2>
      <div className="card">
        <p>
          Now serving: <b>{serving ? `${serving.code} — ${serving.customerName} (${serving.serviceName})` : '—'}</b>
          {' · '}<b>{waiting} waiting</b> · approx wait <b>{formatWait(wait)}</b>
        </p>
        <div className="progress"><div style={{ width: `${Math.min(100, Math.max(4, (waiting / Math.max(1, waiting + 3)) * 100))}%` }} /></div>
        {queue.filter((e) => e.status === 'waiting' || e.status === 'serving').length === 0 && (
          <p>No one in the queue right now — take a serial and come straight in.</p>
        )}
        {queue
          .filter((e) => e.status === 'waiting' || e.status === 'serving')
          .sort((a, b) => a.createdAt - b.createdAt)
          .map((e) => (
            <div className="queue-item" key={e.id}>
              <div>
                <b>{e.code}</b> — {e.customerName} · {e.serviceName} ({e.durationMin} min) · {e.barber}
              </div>
              <span className={`status-pill status-${e.status}`}>{e.status === 'serving' ? 'Being served' : 'Waiting'}</span>
            </div>
          ))}
        <p className="meta">Queue refreshes automatically. Last updated {new Date(now).toLocaleTimeString()}.</p>
      </div>

      {liveEntry ? (
        <section className="card" style={{ border: '2px solid var(--teal)' }}>
          <h2 style={{ marginTop: 0 }}>Your serial</h2>
          {notice && <p className="success">{notice}</p>}
          <div className="serial-big">{liveEntry.code}</div>
          <p style={{ textAlign: 'center' }}>
            {liveEntry.customerName} · {liveEntry.serviceName} · {formatBDT(liveEntry.priceBdt)} · {liveEntry.barber}
          </p>
          {liveEntry.status === 'waiting' && (
            <>
              <div className="timer-big">{formatCountdown(liveEntry.estimatedTurnAt - now)}</div>
              <p className="timer-label">until your estimated turn · position #{position} in the queue</p>
              <p className="timer-label">Come to the salon when the timer is near zero — the salon will call your serial.</p>
            </>
          )}
          {liveEntry.status === 'serving' && (
            <p className="success" style={{ textAlign: 'center', fontSize: 18 }}>It&apos;s your turn now — please come in!</p>
          )}
          {liveEntry.status === 'served' && (
            <p style={{ textAlign: 'center' }}>Done — thank you! Pay offline at the counter ({formatBDT(liveEntry.priceBdt)}).</p>
          )}
          {liveEntry.status === 'no-show' && (
            <p className="error" style={{ textAlign: 'center' }}>Marked as no-show. Take a new serial if you still need the service.</p>
          )}
          <div className="row" style={{ justifyContent: 'center' }}>
            <a className="btn secondary" href="/my-serial">Check this serial later</a>
            <button className="ghost" type="button" onClick={() => { setMySerial(null); setNotice(''); }}>Take another serial</button>
          </div>
        </section>
      ) : (
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Take a serial</h2>
          <p className="meta">No advance payment — you pay offline at the salon when your turn comes.</p>
          {error && <p className="error" role="alert">{error}</p>}
          <form onSubmit={submit}>
            <div className="field">
              <label htmlFor="cname">Your name</label>
              <input id="cname" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Tanvir Hasan" />
            </div>
            <div className="field">
              <label htmlFor="cphone">Phone number</label>
              <input id="cphone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" inputMode="tel" />
            </div>
            <div className="field">
              <label htmlFor="service">Service</label>
              <select id="service" value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
                {salon.services.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} — {formatBDT(s.priceBdt)} · {s.durationMin} min</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="barber">Preferred barber (optional)</label>
              <select id="barber" value={barber} onChange={(e) => setBarber(e.target.value)}>
                <option>Any available</option>
                {salon.barbers.map((b) => (<option key={b} value={b}>{b}</option>))}
              </select>
            </div>
            {selectedService && (
              <p>Your approx wait right now: <b>{formatWait(wait)}</b> · {selectedService.name} takes {selectedService.durationMin} min · {formatBDT(selectedService.priceBdt)} (pay offline)</p>
            )}
            <button type="submit" disabled={salon.paused}>Take serial — {selectedService ? formatBDT(selectedService.priceBdt) : ''}</button>
          </form>
        </section>
      )}

      <h2>Pricelist</h2>
      <div className="card">
        <table className="pricelist">
          <thead><tr><th>Service</th><th>Time</th><th>Price</th></tr></thead>
          <tbody>
            {salon.services.map((s) => (
              <tr key={s.id}><td>{s.name}</td><td>{s.durationMin} min</td><td className="price">{formatBDT(s.priceBdt)}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="meta">Prices are set by the salon. Pay offline at the salon — cash, bKash or Nagad at the counter.</p>
      </div>

      <h2>Barbers</h2>
      <p>{salon.barbers.join(' · ')}</p>
      <p className="meta">Salon owner: {salon.ownerName} · {salon.phone}</p>
    </>
  );
}
