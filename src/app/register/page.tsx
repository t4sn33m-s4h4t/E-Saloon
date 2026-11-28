'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { DHAKA_AREAS, Salon, Service } from '../../lib/data';
import { saveSalon } from '../../lib/store';

const SERVICE_PRESETS = [
  { name: 'Haircut', priceBdt: 300, durationMin: 30 },
  { name: 'Beard Trim', priceBdt: 150, durationMin: 15 },
  { name: 'Clean Shave', priceBdt: 120, durationMin: 15 },
  { name: 'Facial', priceBdt: 800, durationMin: 45 },
  { name: 'Hair Colour', priceBdt: 1500, durationMin: 60 },
  { name: 'Head Massage', priceBdt: 400, durationMin: 20 },
];

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 40) || `salon-${Date.now()}`;
}

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState<string>(DHAKA_AREAS[0]);
  const [address, setAddress] = useState('');
  const [hours, setHours] = useState('10:00 AM – 10:00 PM');
  const [barbers, setBarbers] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [services, setServices] = useState<Service[]>(
    SERVICE_PRESETS.map((s, i) => ({ ...s, id: `svc-${i}` })),
  );
  const [error, setError] = useState('');

  function updateService(i: number, patch: Partial<Service>) {
    setServices((list) => list.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  }

  function removeService(i: number) {
    setServices((list) => list.filter((_, j) => j !== i));
  }

  function addService() {
    setServices((list) => [...list, { id: `svc-${Date.now()}`, name: 'New Service', priceBdt: 200, durationMin: 20 }]);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) return setError('Please enter the salon name.');
    if (ownerName.trim().length < 2) return setError('Please enter the owner name.');
    if (phone.replace(/[^0-9]/g, '').length < 10) return setError('Please enter a valid phone number (at least 10 digits).');
    if (address.trim().length < 5) return setError('Please enter the salon address.');
    if (!/^\d{4}$/.test(pin)) return setError('Set a 4-digit PIN — you will use it to open your salon dashboard.');
    if (pin !== pin2) return setError('The two PINs do not match.');
    if (services.length === 0) return setError('Add at least one service with a price.');

    const id = `${slugify(name)}-${Date.now().toString().slice(-4)}`;
    const barberList = barbers.split(',').map((b) => b.trim()).filter(Boolean);
    const photos = photoUrl.trim()
      ? [photoUrl.trim(), `https://picsum.photos/seed/${id}-2/800/500`, `https://picsum.photos/seed/${id}-3/800/500`]
      : [`https://picsum.photos/seed/${id}-1/800/500`, `https://picsum.photos/seed/${id}-2/800/500`, `https://picsum.photos/seed/${id}-3/800/500`];

    const salon: Salon = {
      id,
      name: name.trim(),
      ownerName: ownerName.trim(),
      phone: phone.trim(),
      area,
      address: address.trim(),
      openingHours: hours.trim() || '10:00 AM – 10:00 PM',
      rating: 5.0,
      reviews: 0,
      photos,
      barbers: barberList.length ? barberList : ['Any available'],
      services: services.map((s) => ({ ...s, name: s.name.trim() || 'Service' })),
      pin,
      paused: false,
      registeredByOwner: true,
      createdAt: Date.now(),
    };
    saveSalon(salon);
    router.push(`/salon/${id}`);
  }

  return (
    <>
      <h1>Register your salon</h1>
      <p className="lede">
        Join E-Saloon for free. Customers in your area will find you, take serials online and walk in
        on time. You manage the queue from your dashboard with the 4-digit PIN you set here.
        Customers pay offline at your counter — no commission, no online payment.
      </p>
      <div className="notice">
        <b>Your PIN matters.</b> Anyone with the PIN can manage your queue, so pick one only you know
        and do not share it. (This is a simple v1 lock — see the README.)
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <form onSubmit={submit}>
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Salon details</h2>
          <div className="field"><label htmlFor="sname">Salon name</label><input id="sname" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Gentlemen's Den" /></div>
          <div className="field"><label htmlFor="oname">Owner name</label><input id="oname" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="Your name" /></div>
          <div className="field"><label htmlFor="phone">Phone number</label><input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" inputMode="tel" /></div>
          <div className="field"><label htmlFor="area">Area (Dhaka)</label>
            <select id="area" value={area} onChange={(e) => setArea(e.target.value)}>
              {DHAKA_AREAS.map((a) => (<option key={a} value={a}>{a}</option>))}
            </select>
          </div>
          <div className="field"><label htmlFor="address">Full address</label><input id="address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House, Road, Area" /></div>
          <div className="field"><label htmlFor="hours">Opening hours</label><input id="hours" value={hours} onChange={(e) => setHours(e.target.value)} /></div>
          <div className="field"><label htmlFor="barbers">Barbers (comma separated)</label><input id="barbers" value={barbers} onChange={(e) => setBarbers(e.target.value)} placeholder="Arif, Shakib, Rony" /></div>
          <div className="field"><label htmlFor="photo">Photo URL (optional — we add placeholders if you leave it blank)</label><input id="photo" value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} placeholder="https://…/your-salon-photo.jpg" /></div>
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0 }}>Services &amp; pricelist (BDT)</h2>
          <p className="meta">Set your own price and time for each service. Customers pay offline at the salon.</p>
          {services.map((s, i) => (
            <div className="row" key={s.id} style={{ marginBottom: 10 }}>
              <input aria-label="Service name" value={s.name} onChange={(e) => updateService(i, { name: e.target.value })} style={{ flex: 2, minWidth: 140 }} />
              <input aria-label="Price in BDT" type="number" min={0} value={s.priceBdt} onChange={(e) => updateService(i, { priceBdt: Number(e.target.value) })} style={{ width: 110 }} />
              <span>৳</span>
              <input aria-label="Duration in minutes" type="number" min={5} step={5} value={s.durationMin} onChange={(e) => updateService(i, { durationMin: Number(e.target.value) })} style={{ width: 90 }} />
              <span>min</span>
              <button type="button" className="ghost" onClick={() => removeService(i)}>Remove</button>
            </div>
          ))}
          <button type="button" className="secondary" onClick={addService}>+ Add a service</button>
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0 }}>Dashboard PIN</h2>
          <div className="field"><label htmlFor="pin">4-digit PIN</label><input id="pin" value={pin} onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))} placeholder="••••" inputMode="numeric" /></div>
          <div className="field"><label htmlFor="pin2">Confirm PIN</label><input id="pin2" value={pin2} onChange={(e) => setPin2(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))} placeholder="••••" inputMode="numeric" /></div>
        </div>

        <button type="submit">Register my salon</button>
      </form>
    </>
  );
}
