import { useEffect, useState } from 'react';
import { Check, Eye, UtensilsCrossed } from 'lucide-react';
import { DINING_ZONES, formatCurrency } from '../data/floors.js';
import { fetchRestaurantSlots, submitRestaurantReservation } from '../services/api.js';

export default function RestaurantSection({ onTourRestaurant }) {
  const [date, setDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [zone, setZone] = useState('window');
  const [slots, setSlots] = useState([]);
  const [selectedTime, setSelectedTime] = useState('');
  const [partySize, setPartySize] = useState(2);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    let active = true;
    fetchRestaurantSlots(date, zone).then((data) => {
      if (!active) return;
      setSlots(data.slots || []);
      const open = (data.slots || []).find((s) => s.available);
      setSelectedTime((prev) =>
        (data.slots || []).some((s) => s.time === prev && s.available) ? prev : open?.time || ''
      );
    });
    return () => {
      active = false;
    };
  }, [date, zone]);

  const activeZone = DINING_ZONES.find((z) => z.id === zone) || DINING_ZONES[0];
  const perGuest = 240 + activeZone.surcharge;

  async function handleReserve(e) {
    e.preventDefault();
    setError('');
    if (!selectedTime) {
      setError('Please pick a dining time slot.');
      return;
    }
    if (!guestName.trim() || !guestEmail.trim()) {
      setError('Please fill in your name and email.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await submitRestaurantReservation({
        date,
        time: selectedTime,
        zone,
        partySize,
        guestName,
        guestEmail,
      });
      setConfirmation(res.reservation);
    } catch (err) {
      setError(err.message || 'Could not confirm reservation.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="dining" className="restaurant-section">
      <div className="finale-card">
        <div className="eyebrow">Ground Floor Podium · Culinary Theater</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
          <div>
            <h2 className="section-heading gold-text" style={{ marginBottom: 8 }}>
              Noir Atelier
            </h2>
            <p className="section-editorial" style={{ marginBottom: 14 }}>
              Book your evening dining slot beneath the golden chandelier.
            </p>
          </div>
          <button type="button" className="btn-ghost btn-sm" onClick={onTourRestaurant}>
            <Eye size={13} />
            3D Restaurant Cutaway
          </button>
        </div>

        {confirmation ? (
          <div className="confirmation-card" style={{ marginTop: 18 }}>
            <div className="confirmation-icon">
              <Check size={20} />
            </div>
            <div className="drawer-floor-tag">Evening Table Confirmed</div>
            <h3 className="drawer-title gold-text" style={{ fontSize: 22 }}>
              {confirmation.zoneName} · {confirmation.time}
            </h3>
            <div className="confirmation-code">{confirmation.code}</div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              {confirmation.date} · Party of {confirmation.partySize} ·{' '}
              <strong style={{ color: 'var(--gold-200)' }}>{formatCurrency(confirmation.tastingTotal)}</strong>
              <br />
              Awaiting {confirmation.guestName} at our marble arrival podium.
            </p>
            <button
              type="button"
              className="btn-ghost btn-sm"
              style={{ marginTop: 16 }}
              onClick={() => setConfirmation(null)}
            >
              Book Another Table
            </button>
          </div>
        ) : (
          <form onSubmit={handleReserve} style={{ marginTop: 12 }}>
            <div className="zone-grid">
              {DINING_ZONES.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  className={`zone-card ${zone === z.id ? 'active' : ''}`}
                  onClick={() => setZone(z.id)}
                >
                  <div className="zone-card-title">
                    <span>{z.name}</span>
                    <span className="tabular">{z.surcharge ? `+${formatCurrency(z.surcharge)}` : 'Incl.'}</span>
                  </div>
                  <div className="zone-card-desc">{z.description}</div>
                </button>
              ))}
            </div>

            <div className="field-row">
              <div>
                <label className="field-label">Evening Date</label>
                <input type="date" className="lux-input" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div>
                <label className="field-label">Guests</label>
                <div className="stepper">
                  <button type="button" onClick={() => setPartySize((p) => Math.max(1, p - 1))}>
                    −
                  </button>
                  <span className="tabular" style={{ fontSize: 13 }}>
                    {partySize} {partySize === 1 ? 'Guest' : 'Guests'}
                  </span>
                  <button type="button" onClick={() => setPartySize((p) => Math.min(8, p + 1))}>
                    +
                  </button>
                </div>
              </div>
            </div>

            <label className="field-label">Select Time Slot</label>
            <div className="slot-grid">
              {slots.map((s) => (
                <button
                  key={s.time}
                  type="button"
                  className={`slot-pill ${selectedTime === s.time ? 'active' : ''}`}
                  disabled={!s.available}
                  onClick={() => setSelectedTime(s.time)}
                >
                  {s.time}
                  <span>{s.available ? `${s.remaining} open` : 'Full'}</span>
                </button>
              ))}
            </div>

            <div className="field-row">
              <div>
                <label className="field-label">Guest Name</label>
                <input
                  type="text"
                  className="lux-input"
                  placeholder="Rohan Malhotra"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="field-label">Email</label>
                <input
                  type="email"
                  className="lux-input"
                  placeholder="guest@domain.com"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            {error && <div className="error-banner">{error}</div>}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginTop: 18 }}>
              <div>
                <div style={{ fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  Tasting Estimate ({formatCurrency(perGuest)}/guest)
                </div>
                <div className="tabular gold-text" style={{ fontFamily: 'var(--font-display)', fontSize: 24 }}>
                  {formatCurrency(perGuest * partySize)}
                </div>
              </div>

              <button type="submit" className="btn-gold" disabled={submitting}>
                <UtensilsCrossed size={14} />
                {submitting ? 'Confirming…' : 'Reserve Dining Slot'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Right side reserved for the 3D tower */}
      <div aria-hidden="true" />
    </section>
  );
}
