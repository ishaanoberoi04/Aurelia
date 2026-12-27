import { useEffect, useLayoutEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { ArrowUpRight, Move3d, X } from 'lucide-react'
import { formatCurrency } from '../../data/floors'
import { LAYOUTS, kindOf } from '../../scenes/layouts'
import { set, useStore } from '../../store'
import useOrbitSurface from '../../hooks/useOrbitSurface'
import TimeSlider from '../TimeSlider/TimeSlider'
import LoadingScreen from '../LoadingScreen/LoadingScreen'
import './SuiteView.css'

/** Controls over the opened suite. The 3D scene itself stays in the page's single canvas behind this dialog. */
export default function SuiteView({ suite, close, book }) {
  const kind = kindOf(suite.floor), names = LAYOUTS[kind].rooms.map(r => r.name)
  const dialog = useRef(null), surface = useRef(null), rooms = useRef(null), room = useStore(s => s.room), ready = useStore(s => s.suiteReady === kind), failed = useStore(s => s.failed)
  useOrbitSurface(surface)
  useLayoutEffect(() => {
    const d = dialog.current, overflow = document.body.style.overflow; d.showModal(); document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = overflow; d.close() }
  }, [])
  useEffect(() => { set({ view: 'suite', floor: suite.floor, room: 0, hours: 17 + 55 / 60, failed: false }); return () => set({ view: 'journey', room: 0 }) }, [suite.floor])
  useEffect(() => { rooms.current?.children[room]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }) }, [room]) // the bar scrolls sideways on phones
  const rise = i => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay: .35 + i * .12, duration: .7, ease: [.2, .72, .25, 1] } })
  return <dialog ref={dialog} className="suite-view" aria-label={suite.name} onCancel={e => { e.preventDefault(); close() }}>
    <div ref={surface} className="suite-surface" role="img" aria-label={`${names[room]} of the ${suite.tier}. Drag or use the arrow keys to look around.`}/>
    <button className="round exit" aria-label="Return to tower" onClick={close}><X/></button>
    <LoadingScreen show={!ready && !failed} label={`Opening the ${kind}`}/>
    {failed && <p className="suite-failed" role="alert">The {kind} could not be loaded. <button onClick={() => { set({ view: 'journey' }); set({ failed: false, view: 'suite' }) }}>Try again</button></p>}
    <motion.small key={room ? 'in' : 'out'} className="suite-hint" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0] }} transition={{ duration: 5.5, times: [0, .12, .8, 1], delay: 1.6 }}><Move3d size={15}/>{room ? 'Drag to look around' : 'Drag to orbit, scroll to zoom'}</motion.small>
    <motion.div className="suite-controls" {...rise(0)}>
      <nav ref={rooms} className="viewpoints" aria-label="Rooms">{names.map((name, i) => <button key={name} aria-pressed={i === room} disabled={!ready} onClick={() => set({ room: i })}>{name}</button>)}</nav>
      <TimeSlider/>
    </motion.div>
    <motion.div className="base" {...rise(1)}>
      <div><small>Floor {suite.label} · {suite.sqft} sq ft</small><h2>{suite.tier}</h2><p>{formatCurrency(suite.price)} per night</p></div>
      <button className="cta" onClick={book}>Book now <ArrowUpRight size={16}/></button>
    </motion.div>
  </dialog>
}
