import { CatmullRomCurve3, Vector3 } from 'three'
import { FLOORS, FRONT, ROOF, SLIDE, floorY } from './dimensions'
import { LAYOUTS, kindOf } from './layouts'

const v = (x, y, z) => new Vector3(x, y, z)
const vec = p => p && v(...p)
/** Viewpoints of each layout, as vectors local to it. */
export const ROOMS = Object.fromEntries(Object.entries(LAYOUTS).map(([kind, l]) => [kind, l.rooms.map(r => ({ ...r, from: vec(r.from), to: vec(r.to) }))]))
/** A walkable route between two rooms, through the real doorways: breadth-first over the zones they join. */
export function route(kind, a, b) {
  const seen = new Map([[a.zone, []]]), queue = [a.zone]
  while (queue.length && !seen.has(b.zone)) {
    const z = queue.shift()
    for (const [p, q, m, n] of LAYOUTS[kind].gates) for (const [from, to, near, far] of [[p, q, m, n], [q, p, n, m]]) if (from === z && !seen.has(to)) { seen.set(to, [...seen.get(z), vec(near), vec(far)]); queue.push(to) }
  }
  return curve([a.from, ...(seen.get(b.zone) || []), b.from])
}
const curve = p => new CatmullRomCurve3(p.map(q => q.clone()), false, 'centripetal')

export const cutawayTarget = floor => { const l = LAYOUTS[kindOf(floor)]; return v(l.x + l.width / 2, floorY(floor) + .2, FRONT + SLIDE - 4.6) }

const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
// Key poses along the scroll journey: position, look-at, field of view and sideways lens shift.
const POSE = {
  hero: { p: v(118, 20, 262), l: v(0, 84, 0), f: 39, s: .165 },
  centre: { p: v(98, 18, 248), l: v(0, 84, 0), f: 39, s: 0 },
  entry: { p: v(0, 5.2, 62), l: v(0, 6.4, 0), f: 44, s: 0 },
  first: { p: v(6, 9, 52), l: v(15, 9.5, 12), f: 42, s: 0 },
  roof: { p: v(44, ROOF + 27, 92), l: v(-3, ROOF + 1, 0), f: 44, s: 0 },
}
const floorPose = (n, o) => { const y = floorY(n); o.p.set(35, y + 4.2, 54); o.l.set(15.5, y + 1.35, 17); o.f = 38; o.s = 0; return o }
const blend = (a, b, t, o) => { o.p.lerpVectors(a.p, b.p, t); o.l.lerpVectors(a.l, b.l, t); o.f = a.f + (b.f - a.f) * t; o.s = a.s + (b.s - a.s) * t; return o }
const tmp = { p: v(), l: v(), f: 0, s: 0 }, wide = { p: v(), l: v(), f: 0, s: 0 }
/** Scroll time -> camera. t uses the same units as the page's existing choreography. */
export function journey(t, aspect, o) {
  if (t < 1) blend(POSE.hero, POSE.centre, ease(t), o)
  else if (t < 4) { const k = ease((t - 1) / 1.46); blend(POSE.centre, POSE.entry, k, o); o.p.x *= 1 - .25 * Math.sin(k * Math.PI) }
  else if (t < 5) blend(POSE.first, floorPose(1, tmp), ease(t - 4), o)
  else if (t < 20.87) floorPose(1 + Math.min(1, (t - 5) / (.32 * 49)) * 49, o)
  else if (t < 22.28) blend(floorPose(FLOORS, tmp), POSE.roof, ease((t - 20.87) / .85), o)
  else { blend(POSE.centre, POSE.hero, ease((t - 23.38) / 1.02), wide); blend(POSE.roof, wide, ease((t - 22.28) / 1.15), o) }
  if (aspect < 1) { const wideShot = o.p.distanceTo(o.l); o.s *= wideShot > 120 ? .25 : 1; o.f = Math.min(66, o.f * (wideShot > 120 ? 1.06 : 1.3)) }
  return o
}
export const isFloorView = t => t > 4.75 && t < 21.0
export const isCovered = t => (t > 2.42 && t < 4.02) || (t > 21.76 && t < 22.3)
