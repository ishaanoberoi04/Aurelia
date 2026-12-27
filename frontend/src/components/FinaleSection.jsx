import { ArrowRight, Sparkles } from 'lucide-react';
import { formatCurrency } from '../data/floors.js';

const FEATURED_TIERS = [
  { floor: 3, label: 'Atelier King', span: 'Floors 01–05' },
  { floor: 12, label: 'Horizon Corner', span: 'Floors 11–15' },
  { floor: 24, label: 'Skyline Terrace', span: 'Floors 21–25' },
  { floor: 35, label: 'Sovereign Spa', span: 'Floors 31–35' },
  { floor: 42, label: 'Cloud Signature', span: 'Floors 41–45' },
  { floor: 50, label: 'Crown Penthouse', span: 'Floors 46–50' },
];

export default function FinaleSection({ floors, onOpenFloor, onJumpToDining }) {
  return (
    <section id="finale" className="finale-section">
      <div className="finale-card">
        <div className="eyebrow">The Ascent Complete · Evening Availability</div>
        <h2 className="section-heading gold-text">
          Book Your Room
          <br />
          Tonight
        </h2>
        <p className="section-editorial">
          Every elevation reveals a quieter skyline, deeper soaking stone, and a richer horizon.
        </p>
        <p style={{ fontSize: 13.5, lineHeight: 1.75, color: 'var(--text-secondary)' }}>
          Select any residence tier below to step back inside its live top-view 3D cutaway — inspect
          the entrance doorway, king suite, bouclé lounge, grey matte tile spa bath with illuminated
          jacuzzi, and private city balcony before locking in your stay.
        </p>

        <div className="tier-quick-grid">
          {FEATURED_TIERS.map((t) => {
            const meta = floors[t.floor];
            return (
              <button
                key={t.floor}
                type="button"
                className="tier-chip"
                onClick={() => onOpenFloor(t.floor)}
              >
                <div className="tier-chip-top">
                  <span className="tier-chip-name">{t.label}</span>
                  <span className="tier-chip-price">{formatCurrency(meta.price)}</span>
                </div>
                <div className="tier-chip-sub">
                  {t.span} · Preview Floor {t.floor}
                </div>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <button type="button" className="btn-gold" onClick={() => onOpenFloor(50)}>
            <Sparkles size={14} />
            Reserve Penthouse F50
          </button>
          <button type="button" className="btn-ghost" onClick={onJumpToDining}>
            Explore Dining Slots
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Right side reserved for the 3D 50-floor building */}
      <div aria-hidden="true" />
    </section>
  );
}
