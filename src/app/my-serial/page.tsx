'use client';

import { useEffect, useState } from 'react';
import { formatBDT, QueueEntry } from '../../lib/data';
import { findSerial, getSalon } from '../../lib/store';

function formatCountdown(ms: number): string {
  if (ms <= 0) return '00:00';
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function MySerialPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<QueueEntry[] | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  function search(e: React.FormEvent) {
    e.preventDefault();
    setResults(findSerial(query));
  }

  return (
    <>
      <h1>My serial</h1>
      <p className="lede">Check where you are in the queue. Enter your serial code (like ES-12) or your phone number.</p>
      <form onSubmit={search} className="card">
        <div className="field">
          <label htmlFor="q">Serial code or phone</label>
          <input id="q" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ES-12 or 01XXXXXXXXX" />
        </div>
        <button type="submit">Check my serial</button>
      </form>

      {results !== null && results.length === 0 && (
        <p>No serial found for that code or phone. Check the code and try again — or take a new serial from the salon page.</p>
      )}

      {results?.map((e) => {
        const salon = getSalon(e.salonId);
        return (
          <article className="card" key={e.id} style={{ border: '2px solid var(--teal)' }}>
            <div className="serial-big">{e.code}</div>
            <p style={{ textAlign: 'center' }}>
              <b>{salon?.name ?? e.salonId}</b> · {salon?.area ?? ''} · {e.serviceName} · {formatBDT(e.priceBdt)} · {e.barber}
            </p>
            <p style={{ textAlign: 'center' }}>
              <span className={`status-pill status-${e.status}`}>
                {e.status === 'waiting' ? 'Waiting' : e.status === 'serving' ? 'Your turn now!' : e.status === 'served' ? 'Served' : 'No-show'}
              </span>
            </p>
            {e.status === 'waiting' && (
              <>
                <div className="timer-big">{formatCountdown(e.estimatedTurnAt - now)}</div>
                <p className="timer-label">until your estimated turn</p>
              </>
            )}
            {e.status === 'serving' && (
              <p className="success" style={{ textAlign: 'center' }}>It&apos;s your turn — please come in!</p>
            )}
            {e.status === 'served' && <p style={{ textAlign: 'center' }}>Done. Pay offline at the counter ({formatBDT(e.priceBdt)}).</p>}
            {salon && <p style={{ textAlign: 'center' }}><a href={`/salon/${salon.id}`}>Open the salon page</a></p>}
          </article>
        );
      })}
    </>
  );
}
