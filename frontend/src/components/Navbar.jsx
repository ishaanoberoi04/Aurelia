export default function Navbar({ hidden, onJumpTo, onOpenFloor }) {
  return (
    <header className={`top-nav ${hidden ? 'dimmed' : ''}`}>
      <button type="button" className="brand-mark" onClick={() => onJumpTo('hero')}>
        <div className="brand-crest">
          <span>A</span>
        </div>
        <span className="brand-name gold-text">The Aurelia</span>
      </button>

      <nav className="nav-links" aria-label="Primary navigation">
        <button type="button" className="nav-link" onClick={() => onJumpTo('ascent')}>
          The 50 Floors
        </button>
        <button type="button" className="nav-link" onClick={() => onOpenFloor(0)}>
          Noir Atelier
        </button>
        <button type="button" className="nav-link" onClick={() => onJumpTo('finale')}>
          Suites & Rates
        </button>
        <button type="button" className="nav-link" onClick={() => onJumpTo('dining')}>
          Dining Slots
        </button>
      </nav>

      <div className="nav-actions">
        <button type="button" className="btn-ghost btn-sm" onClick={() => onJumpTo('dining')}>
          Reserve Table
        </button>
        <button type="button" className="btn-gold btn-sm" onClick={() => onJumpTo('finale')}>
          Book Tonight
        </button>
      </div>
    </header>
  );
}
