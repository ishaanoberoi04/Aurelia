import { Sun } from 'lucide-react'
import { clock, phase } from '../../utils/sun'
import { set, useStore } from '../../store'
import './TimeSlider.css'

const START = 6, END = 19
export default function TimeSlider() {
  const hours = useStore(s => s.hours), at = (Math.min(END, Math.max(START, hours)) - START) / (END - START)
  return <div className="sunlight" style={{ '--at': at }}>
    <div className="sunlight-time"><output htmlFor="sunlight">{clock(hours)}</output><span>{phase(hours)}</span></div>
    <div className="sunlight-track">
      <i className="sunlight-fill"/><i className="sunlight-sun"><Sun size={15} strokeWidth={2.2}/></i>
      <input id="sunlight" type="range" min={START} max={END} step={1 / 60} value={hours} aria-label="Time of day" aria-valuetext={`${clock(hours)}, ${phase(hours)}`} onChange={e => set({ hours: +e.target.value })}
        onKeyDown={e => { const d = { ArrowRight: .25, ArrowUp: .25, ArrowLeft: -.25, ArrowDown: -.25 }[e.key]; if (d) { e.preventDefault(); set({ hours: Math.min(END, Math.max(START, hours + d)) }) } }}/>
    </div>
    <div className="sunlight-ends" aria-hidden="true"><span>6 AM</span><span>12 PM</span><span>7 PM</span></div>
  </div>
}
