import { ArrowDown, Compass } from 'lucide-react';

export default function HeroSection({ onExploreTower, onOpenPenthouse }) {
  return (
    <section id="hero" className="hero-section">
      <div className="hero-content">
        <div className="eyebrow">Private Sanctuary · Manhattan Skyline</div>

        <h1 className="hero-title gold-text">
          The
          <br />
          Aurelia
        </h1>

        <p className="hero-subtitle">
          Fifty floors of obsidian glass, brushed champagne gold, and private stillness above the city lights.
        </p>

        <p className="hero-body">
          Begin at the candlelit colonnades of <strong>Noir Atelier</strong>, our grand ground-floor restaurant,
          and ascend fifty individually curated levels into the clouds. Scroll to glide upward through every floor
          and live nightly rate — then click any level to slice it open in real-time 3D and step inside your suite
          before booking.
        </p>

        <div className="hero-actions">
          <button type="button" className="btn-gold" onClick={onExploreTower}>
            <Compass size={15} />
            Explore All 50 Floors
          </button>
          <button type="button" className="btn-ghost" onClick={onOpenPenthouse}>
            Tour Crown Penthouse · F50
          </button>
        </div>

        <div className="hero-metrics">
          <div>
            <div className="metric-value tabular">50</div>
            <div className="metric-label">Private Floors</div>
          </div>
          <div>
            <div className="metric-value tabular">$650–$5.4K</div>
            <div className="metric-label">Per Night Ascent</div>
          </div>
          <div>
            <div className="metric-value">01</div>
            <div className="metric-label">Grand Restaurant</div>
          </div>
        </div>

        <div className="scroll-cue">
          <span className="scroll-line" />
          <span>Scroll to center the tower &amp; ascend</span>
          <ArrowDown size={13} />
        </div>
      </div>

      {/* Right side reserved for the live 3D 50-floor skyscraper */}
      <div aria-hidden="true" />
    </section>
  );
}
