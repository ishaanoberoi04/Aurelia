import { useStore } from '../../store'
import './FloorSelector.css'

/** The tower's lift: drag, click or use the arrow keys to travel to any of the fifty floors. */
export default function FloorSelector({ floor, active, onFloor, onGround }) {
  const hover = useStore(s => s.hover), value = active ? floor : 0
  return <aside className="lift floors" style={{ '--at': value / 50, '--hover': hover / 50 }}>
    <button onClick={() => onFloor(50)} aria-label="Top floor">50</button>
    <div className="floors-track">
      <i className="floors-fill"/>{hover > 0 && hover !== value && <i className="floors-ghost">{hover}</i>}
      <output className="floors-label">{value || 'G'}</output>
      <input type="range" aria-label="Go to floor" aria-valuetext={value ? `Floor ${value}` : 'Ground floor'} min="0" max="50" value={value} onChange={e => +e.target.value ? onFloor(+e.target.value) : onGround()}/>
    </div>
    <button data-here={!value || undefined} onClick={onGround} aria-label="Ground floor">G</button>
  </aside>
}
