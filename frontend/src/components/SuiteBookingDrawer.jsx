import { useEffect, useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import DatePickerCalendar from './DatePickerCalendar.jsx';
import { formatCurrency } from '../data/floors.js';
import { fetchFloorAvailability, submitRoomBooking } from '../services/api.js';

function diffNights(a, b) {
  if (!a || !b) return 0;
  const ms = new Date(`${b}T00:00:00`) - new Date(`${a}T00:00:00`);
  return Math.max(0, Math.round(ms / 86400000));
}

export default function SuiteBookingDrawer({ floorMeta, onClose }) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [bookedDates, setBookedDates] = useState([]);
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState(2);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [specialRequest, setSpecialRequest] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  const monthKey = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;

  useEffect(() => {
    let active = true;
    fetchFloorAvailability(floorMeta.floor, monthKey).then((data) => {
      if (active) setBookedDates(data.bookedDates || []);
    });
    return () => {
      active = false;
    };
  }, [floorMeta.floor, monthKey]);

  function handlePrevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function handleNextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function handleSelectDate(iso) {
    setError('');
    if (!checkIn || (checkIn && checkOut)) {
      setCheckIn(iso);
      setCheckOut('');
      return;
    }
    if (iso <= checkIn) {
      setCheckIn(iso);
      setCheckOut('');
      return;
    }
    // Prevent selecting a range spanning over a booked date
    const bookedSet = new Set(bookedDates);
    const cur = new Date(`${checkIn}T00:00:00`);
    const end = new Date(`${iso}T00:00:00`);
    while (cur < end) {
      const k = cur.toISOString().slice(0, 10);
      if (bookedSet.has(k)) {
        setError('Your selected range crosses an already reserved date. Please pick consecutive open nights.');
        return;
      }
      cur.setDate(cur.getDate() + 1);
    }
    setCheckOut(iso);
  }

  const nights = diffNights(checkIn, checkOut);
  const subtotal = nights * floorMeta.price;
  const taxes = Math.round(subtotal * 0.14);
  const total = subtotal + taxes;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!checkIn || !checkOut || nights < 1) {
      setError('Select check-in and check-out dates on the calendar above.');
      return;
    }
    if (!guestName.trim() || !guestEmail.trim()) {
      setError('Please enter your full name and email address.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await submitRoomBooking({
        floor: floorMeta.floor,
        checkIn,
        checkOut,
        guests,
        guestName,
        guestEmail,
        specialRequest,
      });
      setConfirmation(res.booking);
      // Mark newly reserved dates immediately in local view
      const extra = [];
      const cur = new Date(`${checkIn}T00:00:00`);
      const end = new Date(`${checkOut}T00:00:00`);
      while (cur < end) {
        extra.push(cur.toISOString().slice(0, 10));
        cur.setDate(cur.getDate() + 1);
      }
      setBookedDates((prev) => Array.from(new Set([...prev, ...extra])));
    } catch (err) {
      setError(err.message || 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <aside className="booking-drawer" aria-label="Suite details and booking panel">
      <div className="drawer-header">
        <div>
          <div className="drawer-floor-tag">
            Floor {String(floorMeta.floor).padStart(2, '0')} · {floorMeta.zone}
          </div>
          <h2 className="drawer-title gold-text">{floorMeta.tier}</h2>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
            {floorMeta.sqft.toLocaleString()} sq ft · {floorMeta.elevationFt} ft elevation
          </div>
        </div>

        <div className="drawer-price-wrap">
          <div className="drawer-price tabular">{formatCurrency(floorMeta.price)}</div>
          <div className="drawer-price-unit">Per Night</div>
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
          <div className="drawer-floor-tag">Reservation Confirmed</div>
          <h3 className="drawer-title gold-text" style={{ fontSize: 21 }}>
            Suite {floorMeta.floor} Awaits You
          </h3>
          <div className="confirmation-code">{confirmation.code}</div>
          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            {confirmation.checkIn} → {confirmation.checkOut} ({confirmation.nights} night
            {confirmation.nights > 1 ? 's' : ''}) · {confirmation.guests} guest
            {confirmation.guests > 1 ? 's' : ''}
            <br />
            Total: <strong style={{ color: 'var(--gold-200)' }}>{formatCurrency(confirmation.total)}</strong>
            <br />
            Confirmation dispatched to {confirmation.guestEmail}
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn-gold" onClick={onClose}>
              Return to Floor {floorMeta.floor} on Tower
            </button>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => {
                setConfirmation(null);
                setCheckIn('');
                setCheckOut('');
              }}
            >
              Reserve Additional Dates
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="field-label" style={{ marginBottom: 8 }}>
            Availability &amp; Stay Dates
          </div>
          <DatePickerCalendar
            viewYear={viewYear}
            viewMonth={viewMonth}
            onPrevMonth={handlePrevMonth}
            onNextMonth={handleNextMonth}
            bookedDates={bookedDates}
            checkIn={checkIn}
            checkOut={checkOut}
            onSelectDate={handleSelectDate}
          />

          <div className="field-row">
            <div>
              <label className="field-label">Check-In</label>
              <div className="lux-input" style={{ color: checkIn ? 'var(--gold-100)' : 'var(--text-muted)' }}>
                {checkIn || 'Pick date'}
              </div>
            </div>
            <div>
              <label className="field-label">Check-Out</label>
              <div className="lux-input" style={{ color: checkOut ? 'var(--gold-100)' : 'var(--text-muted)' }}>
                {checkOut || 'Pick date'}
              </div>
            </div>
          </div>

          <div className="field-row">
            <div>
              <label className="field-label">Guests</label>
              <div className="stepper">
                <button type="button" onClick={() => setGuests((g) => Math.max(1, g - 1))}>
                  −
                </button>
                <span className="tabular" style={{ fontSize: 13 }}>
                  {guests} {guests === 1 ? 'Guest' : 'Guests'}
                </span>
                <button type="button" onClick={() => setGuests((g) => Math.min(4, g + 1))}>
                  +
                </button>
              </div>
            </div>
            <div>
              <label className="field-label">Special Request</label>
              <input
                type="text"
                className="lux-input"
                placeholder="Champagne, roses…"
                value={specialRequest}
                onChange={(e) => setSpecialRequest(e.target.value)}
              />
            </div>
          </div>

          <div className="field-row">
            <div>
              <label className="field-label">Full Name</label>
              <input
                type="text"
                className="lux-input"
                placeholder="Aarav Mehta"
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

          <div className="summary-box">
            <div className="summary-row">
              <span>
                {formatCurrency(floorMeta.price)} × {nights || 1} night{(nights || 1) > 1 ? 's' : ''}
              </span>
              <span className="tabular">{formatCurrency(nights ? subtotal : floorMeta.price)}</span>
            </div>
            <div className="summary-row">
              <span>Luxury Hospitality Tax (14%)</span>
              <span className="tabular">
                {formatCurrency(nights ? taxes : Math.round(floorMeta.price * 0.14))}
              </span>
            </div>
            <div className="summary-row total">
              <span>Estimated Total</span>
              <span className="tabular">
                {formatCurrency(nights ? total : Math.round(floorMeta.price * 1.14))}
              </span>
            </div>
          </div>

          {error && <div className="error-banner">{error}</div>}

          <button type="submit" className="btn-gold" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Confirming Suite…' : 'Book Now · Instant Hold'}
          </button>
        </form>
      )}
    </aside>
  );
}
