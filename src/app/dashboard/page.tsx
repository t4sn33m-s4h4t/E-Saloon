'use client';

import { useState } from 'react';
import { formatBDT, Salon, Service } from '../../lib/data';
import { callNext, getSalon, listQueue, listSalons, saveSalon, updateEntry } from '../../lib/store';

export default function DashboardPage() {
  const [salons] = useState(() => listSalons());
  const [salonId, setSalonId] = useState('');
  const [pin, setPin] = useState('');
  const [salon, setSalon] = useState<Salon | null>(null);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);

  const queue = salon ? listQueue(salon.id) : [];
  const waiting = queue.filter((e) => e.status === 'waiting').sort((a, b) => a.createdAt - b.createdAt);
  const serving = queue.find((e) => e.status === 'serving');
  const done = queue.filter((e) => e.status === 'served' || e.status === 'no-show').sort((a, b) => (b.servedAt ?? b.createdAt) - (a.servedAt ?? a.createdAt));

  function unlock(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const s = getSalon(salonId);
    if (!s) return setError('Pick your salon first.');
    if (s.pin !== pin) return setError('Wrong PIN. Use the 4-digit PIN you set when you registered.');
    setSalon(s);
  }

  function refresh() {
    if (salon) setSalon(getSalon(salon.id) ?? null);
    setTick((t) => t + 1);
  }

  function doCallNext() {
    if (!salon) return;
    callNext(salon.id);
    refresh();
  }

  function togglePause() {
    if (!salon) return;
    const next = { ...salon, paused: !salon.paused };
    saveSalon(next);
    setSalon(next);
  }

  function updateService(i: number, patch: Partial<Service>) {
    if (!salon) return;
    const services = salon.services.map((s, j) => (j === i ? { ...s, ...patch } : s));
    const next = { ...salon, services };
    saveSalon(next);
    setSalon(next);
  }

  if (!salon) {
    return (
      <>
        <h1>Salon dashboard</h1>
        <p className="lede">Manage your queue — call the next customer, mark served or no-show, pause the queue, edit your pricelist. Enter your salon and its 4-digit PIN.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <form onSubmit={unlock} className="card">
          <div className="field">
            <label htmlFor="salon">Your salon</label>
            <select id="salon" value={salonId} onChange={(e) => setSalonId(e.target.value)}>
              <option value="">— Choose your salon —</option>
              {salons.map((s) => (<option key={s.id} value={s.id}>{s.name} — {s.area}</option>))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="pin">4-digit PIN</label>
            <input id="pin" value={pin} onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))} placeholder="••••" inputMode="numeric" />
          </div>
          <button type="submit">Open dashboard</button>
        </form>
        <p className="meta">Don&apos;t have a salon yet? <a href="/register">Register it here</a>. (Demo salons use PIN 0000.)</p>
      </>
    );
  }

  return (
    <>
      <h1>{salon.name} — Dashboard</h1>
      <p className="meta">{salon.area} · {salon.address} · {salon.phone}</p>
      <div className="row" key={tick}>
        <button type="button" onClick={doCallNext} disabled={waiting.length === 0 || salon.paused}>
          Call next customer {waiting.length > 0 ? `(${waiting[0].code})` : ''}
        </button>
        <button type="button" className="secondary" onClick={togglePause}>
          {salon.paused ? 'Resume queue' : 'Pause queue'}
        </button>
        <button type="button" className="ghost" onClick={refresh}>Refresh</button>
        <button type="button" className="ghost" onClick={() => { setSalon(null); setPin(''); }}>Sign out</button>
      </div>
      {salon.paused && <div className="notice"><b>Queue is paused.</b> Customers see that the queue is paused and cannot take a new serial until you resume it.</div>}

      <h2>Now serving</h2>
      <div className="card">
        {serving ? (
          <div className="queue-item">
            <div><b>{serving.code}</b> — {serving.customerName} · {serving.serviceName} ({serving.durationMin} min) · {serving.barber} · {serving.phone}</div>
            <div className="row">
              <button type="button" className="secondary" onClick={() => { updateEntry(serving.id, { status: 'served', servedAt: Date.now() }); refresh(); }}>Mark served</button>
              <button type="button" className="danger" onClick={() => { updateEntry(serving.id, { status: 'no-show', servedAt: Date.now() }); refresh(); }}>No-show</button>
            </div>
          </div>
        ) : (
          <p>No one is being served right now. Call the next customer when you are ready.</p>
        )}
      </div>

      <h2>Waiting ({waiting.length})</h2>
      <div className="card">
        {waiting.length === 0 && <p>No one waiting.</p>}
        {waiting.map((e) => (
          <div className="queue-item" key={e.id}>
            <div><b>{e.code}</b> — {e.customerName} · {e.serviceName} · {formatBDT(e.priceBdt)} · {e.barber} · {e.phone}</div>
            <div className="row">
              <button type="button" className="ghost" onClick={() => { updateEntry(e.id, { status: 'serving' }); refresh(); }}>Start now</button>
              <button type="button" className="danger" onClick={() => { updateEntry(e.id, { status: 'no-show', servedAt: Date.now() }); refresh(); }}>No-show</button>
            </div>
          </div>
        ))}
      </div>

      <h2>Done today ({done.length})</h2>
      <div className="card">
        {done.length === 0 && <p>Nothing finished yet today.</p>}
        {done.map((e) => (
          <div className="queue-item" key={e.id}>
            <div><b>{e.code}</b> — {e.customerName} · {e.serviceName} · {formatBDT(e.priceBdt)}</div>
            <span className={`status-pill status-${e.status}`}>{e.status}</span>
          </div>
        ))}
        <p className="meta">
          Today&apos;s takings (served, pay offline): <b>{formatBDT(done.filter((e) => e.status === 'served').reduce((n, e) => n + e.priceBdt, 0))}</b>
        </p>
      </div>

      <h2>Edit pricelist</h2>
      <div className="card">
        <p className="meta">Changes apply immediately to your salon page. Customers pay offline at the salon.</p>
        {salon.services.map((s, i) => (
          <div className="row" key={s.id} style={{ marginBottom: 10 }}>
            <input aria-label="Service name" value={s.name} onChange={(e) => updateService(i, { name: e.target.value })} style={{ flex: 2, minWidth: 140 }} />
            <input aria-label="Price in BDT" type="number" min={0} value={s.priceBdt} onChange={(e) => updateService(i, { priceBdt: Number(e.target.value) })} style={{ width: 110 }} />
            <span>৳</span>
            <input aria-label="Duration in minutes" type="number" min={5} step={5} value={s.durationMin} onChange={(e) => updateService(i, { durationMin: Number(e.target.value) })} style={{ width: 90 }} />
            <span>min</span>
          </div>
        ))}
      </div>
    </>
  );
}
