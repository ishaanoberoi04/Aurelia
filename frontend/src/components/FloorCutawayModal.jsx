import { X } from 'lucide-react';
import SuiteBookingDrawer from './SuiteBookingDrawer.jsx';
import RestaurantDrawer from './RestaurantDrawer.jsx';

const SUITE_PRESETS = [
  { id: 'top', label: 'Top Cutaway' },
  { id: 'angle', label: '3/4 View' },
  { id: 'spa', label: 'Spa & Jacuzzi' },
  { id: 'balcony', label: 'Balcony Skyline' },
];

const REST_PRESETS = [
  { id: 'top', label: 'Floor Plan' },
  { id: 'angle', label: '3/4 Hall' },
  { id: 'spa', label: 'Golden Bar' },
  { id: 'balcony', label: 'Terrace View' },
];

export default function FloorCutawayModal({
  floorMeta,
  legend,
  cameraPreset,
  onChangePreset,
  onClose,
}) {
  if (!floorMeta) return null;

  const isRest = floorMeta.isRestaurant;
  const presets = isRest ? REST_PRESETS : SUITE_PRESETS;

  return (
    <div className="cutaway-overlay open" role="dialog" aria-modal="true" aria-label="Floor interior cutaway view">
      {/* Left Transparent HUD Floating Over the Interactive 3D Cutaway */}
      <div className="cutaway-left-hud">
        <div className="cutaway-badge-bar">
          <button
            type="button"
            className="close-cutaway-btn"
            onClick={onClose}
            aria-label={`Close cutaway and return to Floor ${floorMeta.floor}`}
            title={`Back to Floor ${floorMeta.floor}`}
          >
            <X size={18} />
          </button>

          <div className="cutaway-title-pill">
            <div className="top">
              {isRest ? 'GROUND · NOIR ATELIER' : `FLOOR ${String(floorMeta.floor).padStart(2, '0')} · ${floorMeta.tier.toUpperCase()}`}
            </div>
            <div className="sub">
              {isRest ? 'Grand Restaurant Cutaway · Close to return to podium' : 'Architectural Top-View Cutaway · Close to return to this exact floor'}
            </div>
          </div>
        </div>

        <div className="cutaway-bottom-bar">
          {legend?.length > 0 && (
            <div className="room-legend">
              {legend.map((item) => (
                <div key={item.label} className="legend-chip">
                  <span className="legend-dot" />
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <div className="camera-preset-bar">
              {presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`preset-btn ${cameraPreset === p.id ? 'active' : ''}`}
                  onClick={() => onChangePreset(p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <span className="drag-hint">Drag to orbit · Scroll to zoom</span>
          </div>
        </div>
      </div>

      {/* Right Side Glassmorphic Booking / Dining Drawer */}
      {isRest ? (
        <RestaurantDrawer key="restaurant" floorMeta={floorMeta} onClose={onClose} />
      ) : (
        <SuiteBookingDrawer key={floorMeta.floor} floorMeta={floorMeta} onClose={onClose} />
      )}
    </div>
  );
}
