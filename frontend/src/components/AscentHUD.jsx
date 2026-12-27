import { Layers, Maximize2, MousePointerClick, Sparkles, UtensilsCrossed } from 'lucide-react';
import { formatCurrency } from '../data/floors.js';

const RAIL_MARKS = [50, 45, 40, 35, 30, 25, 20, 15, 10, 5, 0];

export default function AscentHUD({
  visible,
  activeFloorMeta,
  floors,
  hoveredInfo,
  onJumpToFloor,
  onInspectFloor,
}) {
  if (!activeFloorMeta) return null;

  const isRest = activeFloorMeta.isRestaurant;
  const pct = (activeFloorMeta.floor / 50) * 100;

  // Show exact price delta vs the base floor 5 levels below for clarity
  let tierDeltaText = null;
  if (!isRest && activeFloorMeta.floor >= 6) {
    const prevBandFloor = Math.max(1, Math.floor((activeFloorMeta.floor - 1) / 5) * 5);
    const prevMeta = floors[prevBandFloor];
    if (prevMeta) {
      const diff = activeFloorMeta.price - prevMeta.price;
      if (diff >= 100) {
        tierDeltaText = `+${formatCurrency(diff)} vs F${prevBandFloor}`;
      }
    }
  }

  return (
    <div className={`ascent-hud ${visible ? 'visible' : ''}`}>
      {/* Subtle Top Caption */}
      <div className="ascent-top-caption">
        <span>
          {isRest
            ? 'Ground Podium · Signature Dining Hall'
            : `Live Tower Ascent · ${activeFloorMeta.zone} · Click Tower to Cut Open`}
        </span>
      </div>

      {/* Left Floating Floor & Pricing Showcase */}
      <div className="floor-readout">
        <div className="floor-readout-card">
          <div className="floor-kicker">
            <span>{isRest ? 'Ground Level' : activeFloorMeta.zone}</span>
            <span className="tabular">{isRest ? '00 FT' : `${activeFloorMeta.elevationFt} FT`}</span>
          </div>

          <div className="floor-num-row">
            <div className="floor-big-num gold-text tabular">
              {isRest ? 'G' : String(activeFloorMeta.floor).padStart(2, '0')}
            </div>
            <div className="floor-unit">{isRest ? 'Main Restaurant' : 'of 50 Floors'}</div>
          </div>

          <div className="floor-tier-title">{isRest ? 'Noir Atelier' : activeFloorMeta.tier}</div>
          <p className="floor-desc">{activeFloorMeta.tagline}</p>

          <div className="floor-price-block">
            <div>
              <div className="floor-price-value tabular">{formatCurrency(activeFloorMeta.price)}</div>
              <div className="floor-price-sub">{isRest ? 'Tasting Menu / Guest' : 'Nightly Suite Rate'}</div>
            </div>
            {tierDeltaText ? (
              <div className="floor-step-badge">{tierDeltaText}</div>
            ) : (
              <div className="floor-step-badge">
                {isRest ? <UtensilsCrossed size={11} /> : <Sparkles size={11} />}
                {isRest ? 'Open Now' : 'Entry Tier'}
              </div>
            )}
          </div>

          <div className="floor-specs-mini">
            <span>
              <Maximize2 size={12} /> {activeFloorMeta.sqft.toLocaleString()} sq ft
            </span>
            <span>
              <Layers size={12} /> {isRest ? 'Grand Podium' : 'Top-View Cutaway'}
            </span>
          </div>

          <div className="floor-cta-row">
            <button type="button" className="btn-gold" onClick={() => onInspectFloor(activeFloorMeta.floor)}>
              <MousePointerClick size={14} />
              {isRest ? 'Cut Open Restaurant View' : `Cut Open Floor ${activeFloorMeta.floor} Suite`}
            </button>
            <div className="floor-hint">Or click directly on any illuminated floor of the 3D tower</div>
          </div>
        </div>
      </div>

      {/* Right Vertical Elevation Scrubber Rail */}
      <div className="elevation-rail" aria-label="Floor elevation jump rail">
        <div className="rail-header">Elevation</div>
        <div className="rail-track-wrap">
          <div className="rail-milestones">
            {RAIL_MARKS.map((f) => {
              const meta = floors[f];
              const isActive = Math.abs(activeFloorMeta.floor - f) <= 2;
              return (
                <button
                  key={f}
                  type="button"
                  className={`rail-btn ${isActive ? 'active' : ''}`}
                  onClick={() => onJumpToFloor(f)}
                >
                  <span className="rail-price">{f === 0 ? 'Dine' : formatCurrency(meta.price)}</span>
                  <strong>{f === 0 ? 'G' : `F${String(f).padStart(2, '0')}`}</strong>
                </button>
              );
            })}
          </div>

          <div className="rail-bar">
            <div className="rail-bar-fill" style={{ height: `${pct}%` }} />
            <div className="rail-thumb" style={{ bottom: `${pct}%` }} />
          </div>
        </div>
      </div>

      {/* Live Hover Tooltip when hovering a floor mesh in 3D */}
      {hoveredInfo && floors[hoveredInfo.floor] && (
        <div
          className="floor-hover-pill"
          style={{ left: `${hoveredInfo.x}px`, top: `${hoveredInfo.y}px` }}
        >
          <div className="pill-top">
            {hoveredInfo.floor === 0
              ? 'GROUND · NOIR ATELIER'
              : `FLOOR ${String(hoveredInfo.floor).padStart(2, '0')} · ${formatCurrency(
                  floors[hoveredInfo.floor].price
                )}/NT`}
          </div>
          <div className="pill-sub">Click to cut open top-view interior</div>
        </div>
      )}
    </div>
  );
}
