import { useEffect } from 'react'
import { stage } from '../scenes/stage'
/** Drag, wheel, pinch and arrow keys over the open suite. */
export default function useOrbitSurface(ref) {
  useEffect(() => {
    const el = ref.current, touches = new Map(); let gap = 0
    const spread = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y) }
    const down = e => { if (e.button) return; el.setPointerCapture(e.pointerId); touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); gap = touches.size === 2 ? spread() : 0 }
    const move = e => {
      const p = touches.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY
      if (touches.size === 2) { const g = spread(); if (gap) stage.director?.zoom(gap / g); gap = g } else stage.director?.drag(dx, dy)
    }
    const up = e => { touches.delete(e.pointerId); gap = 0 }
    const wheel = e => { e.preventDefault(); stage.director?.zoom(Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * .0011)) }
    const key = e => { const k = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 45], ArrowDown: [0, -45] }[e.key]; if (!k || e.target.matches('input,select')) return; e.preventDefault(); stage.director?.drag(...k) }
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', wheel, { passive: false }); window.addEventListener('keydown', key)
    return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('wheel', wheel); window.removeEventListener('keydown', key) }
  }, [ref])
}
