import { CatmullRomCurve3, Vector3 } from 'three'
import { FLOORS, FRONT, ROOF, SLIDE, SUITE, floorY } from './dimensions'

const v = (x, y, z) => new Vector3(x, y, z)
// Suite rooms in plan metres (x across the façade, d back from the glass), eye height 1.5 m; `eye` is how far vision opens up in that spot.
const at = (x, d, y = 1.5) => v(x, y, -d)
export const ROOMS = [
  { name: 'Overview' },
  { name: 'Living', from: at(2.05, 5.35, 1.62), to: at(5.3, 1.4, .72), fov: 68, eye: 1.15, zone: 'living' },
  { name: 'Dining', from: at(6.55, 7.35, 1.55), to: at(2.6, 5.2, .95), fov: 62, eye: 1.25, zone: 'living' },
  { name: 'Kitchen', from: at(1.25, 6.75, 1.55), to: at(5.0, 9.3, 1.0), fov: 62, eye: 1.9, zone: 'living' },
  { name: 'Bedroom', from: at(12.35, 5.05), to: at(8.3, 1.5, .72), fov: 66, zone: 'bedroom' },
  { name: 'Bathroom', from: at(8.35, 6.5, 1.55), to: at(11.7, 8.7, .85), fov: 68, zone: 'bath' },
  { name: 'Balcony', from: at(8.6, -.55, 1.55), to: at(3.2, -2.6, 1.1), fov: 62, eye: .8, zone: 'balcony' },
]
const DOOR = [at(6.7, 4.98), at(8.2, 4.98)], PORTAL = [at(10.4, 5.2), at(10.4, 6.5)], GLASS = [at(2.8, 1.0), at(2.8, -.9)]
/** A walkable route between two rooms, through real doorways. */
export function route(a, b) {
  const out = [], leave = { living: [], bedroom: [DOOR[1], DOOR[0]], bath: [PORTAL[1], PORTAL[0], DOOR[1], DOOR[0]], balcony: [GLASS[1], GLASS[0]] }
  const A = leave[a.zone], B = leave[b.zone]
  if (a.zone === b.zone) return curve([a.from, b.from])
  if (a.zone === 'bedroom' && b.zone === 'bath') out.push(...PORTAL); else if (a.zone === 'bath' && b.zone === 'bedroom') out.push(PORTAL[1], PORTAL[0]); else out.push(...A, ...[...B].reverse())
  return curve([a.from, ...out, b.from])
}
const curve = p => new CatmullRomCurve3(p.map(q => q.clone()), false, 'centripetal')

export const cutawayTarget = floor => v(SUITE.x + SUITE.width / 2, floorY(floor) + .2, FRONT + SLIDE - 4.6)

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
