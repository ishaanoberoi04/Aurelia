import { useEffect, useState } from 'react';
import { Check, Sparkles, UtensilsCrossed } from 'lucide-react';
import { DINING_ZONES, formatCurrency } from '../data/floors.js';
import { fetchRestaurantSlots, submitRestaurantReservation } from '../services/api.js';

export default function RestaurantDrawer({ floorMeta, onClose }) {
  const [date, setDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [zone, setZone] = useState('window');
  const [slots, setSlots] = useState([]);
  const [selectedTime, setSelectedTime] = useState('');
  const [partySize, setPartySize] = useState(2);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [occasion, setOccasion] = useState('Anniversary');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    let active = true;
    fetchRestaurantSlots(date, zone).then((data) => {
      if (!active) return;
      setSlots(data.slots || []);
      const firstOpen = (data.slots || []).find((s) => s.available);
      setSelectedTime((prev) =>
        (data.slots || []).some((s) => s.time === prev && s.available) ? prev : firstOpen?.time || ''
      );
    });
    return () => {
      active = false;
    };
  }, [date, zone]);

  const activeZone = DINING_ZONES.find((z) => z.id === zone) || DINING_ZONES[0];
  const perGuest = 240 + activeZone.surcharge;
  const estTotal = perGuest * partySize;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!selectedTime) {
      setError('Please choose an available seating slot.');
      return;
    }
    if (!guestName.trim() || !guestEmail.trim()) {
      setError('Guest name and email are required.');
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
        occasion,
      });
      setConfirmation(res.reservation);
    } catch (err) {
      setError(err.message || 'Unable to book dining slot.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <aside className="booking-drawer" aria-label="Noir Atelier restaurant reservation drawer">
      <div className="drawer-header">
        <div>
          <div className="drawer-floor-tag">Ground Floor · Signature Dining</div>
          <h2 className="drawer-title gold-text">Noir Atelier</h2>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
            Eleven-Course Nocturnal Tasting Menu
          </div>
        </div>
        <div className="drawer-price-wrap">
          <div className="drawer-price tabular">{formatCurrency(perGuest)}</div>
          <div className="drawer-price-unit">Per Guest</div>
        </div>
      </div>

      <p style={{ fontSize: 12.5, lineHeight: 1.65, color: 'var(--text-secondary)' }}>
        {floorMeta.tagline}
      </p>

      <div className="perk-list">
        {floorMeta.perks.map((perk) => (
          <div key={perk} className="perk-item">
            <Sparkles size={11} />
            <span>{perk}</span>
          </div>
        ))}
      </div>

      {confirmation ? (
        <div className="confirmation-card">
          <div className="confirmation-icon">
            <Check size={20} />
          </div>
          <div className="drawer-floor-tag">Table Reserved</div>
          <h3 className="drawer-title gold-text" style={{ fontSize: 21 }}>
            Noir Atelier · {confirmation.time}
          </h3>
          <div className="confirmation-code">{confirmation.code}</div>
          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            {confirmation.date} · {confirmation.zoneName} · Party of {confirmation.partySize}
            <br />
            Tasting Total: <strong style={{ color: 'var(--gold-200)' }}>{formatCurrency(confirmation.tastingTotal)}</strong>
          </p>
          <button type="button" className="btn-gold" style={{ width: '100%', marginTop: 18 }} onClick={onClose}>
            Return to Tower Podium
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="field-row">
            <div>
              <label className="field-label">Dining Date</label>
              <input type="date" className="lux-input" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <label className="field-label">Party Size</label>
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

          <div className="field-label">Seating Atmosphere</div>
          <div className="zone-grid" style={{ marginTop: 6, marginBottom: 14 }}>
            {DINING_ZONES.map((z) => (
              <button
                key={z.id}
                type="button"
                className={`zone-card ${zone === z.id ? 'active' : ''}`}
                onClick={() => setZone(z.id)}
              >
                <div className="zone-card-title">
                  <span>{z.name}</span>
                  <span>{z.surcharge ? `+${formatCurrency(z.surcharge)}` : 'Incl.'}</span>
                </div>
                <div className="zone-card-desc">{z.description}</div>
              </button>
            ))}
          </div>

          <div className="field-label">Available Evening Slots</div>
          <div className="slot-grid" style={{ marginTop: 6, marginBottom: 16 }}>
            {slots.map((s) => (
              <button
                key={s.time}
                type="button"
                className={`slot-pill ${selectedTime === s.time ? 'active' : ''}`}
                disabled={!s.available}
                onClick={() => setSelectedTime(s.time)}
              >
                {s.time}
                <span>{s.available ? `${s.remaining} left` : 'Full'}</span>
              </button>
            ))}
          </div>

          <div className="field-row">
            <div>
              <label className="field-label">Guest Name</label>
              <input
                type="text"
                className="lux-input"
                placeholder="Priya Kapoor"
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
                placeholder="you@domain.com"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <label className="field-label">Occasion</label>
            <select className="lux-select" value={occasion} onChange={(e) => setOccasion(e.target.value)}>
              <option>Evening Dining</option>
              <option>Anniversary</option>
              <option>Birthday Celebration</option>
              <option>Private Proposal</option>
              <option>Executive Hosting</option>
            </select>
          </div>

          <div className="summary-box">
            <div className="summary-row total" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none' }}>
              <span>Tasting Menu Est.</span>
              <span className="tabular">{formatCurrency(estTotal)}</span>
            </div>
          </div>

          {error && <div className="error-banner">{error}</div>}

          <button type="submit" className="btn-gold" style={{ width: '100%' }} disabled={submitting}>
            <UtensilsCrossed size={14} />
            {submitting ? 'Reserving Table…' : 'Confirm Table Slot'}
          </button>
        </form>
      )}
    </aside>
  );
}
