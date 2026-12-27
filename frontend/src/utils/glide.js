import { reducedMotion } from './quality'
/** Page travel with a soft start and landing, timed by distance. Any wheel, touch or key press hands control straight back to the visitor. */
let run = 0
export const gliding = () => run !== 0
export function stopGlide() { cancelAnimationFrame(run); run = 0 }
export function glide(top, unit = innerHeight) {
  stopGlide(); const from = scrollY, way = Math.min(top, document.documentElement.scrollHeight - innerHeight) - from
  if (reducedMotion.matches || Math.abs(way) < 2) return scrollTo({ top, behavior: 'instant' })
  const time = Math.min(3200, 650 + 520 * Math.sqrt(Math.abs(way) / unit)); let start = 0
  const step = now => { start ||= now; const x = Math.min(1, (now - start) / time), k = x * x * x * (x * (6 * x - 15) + 10); scrollTo({ top: from + way * k, behavior: 'instant' }); run = x < 1 ? requestAnimationFrame(step) : 0 }
  run = requestAnimationFrame(step)
}
if (typeof addEventListener !== 'undefined') for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, stopGlide, { passive: true, capture: true })
