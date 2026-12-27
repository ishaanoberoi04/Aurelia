import { Color, Vector3 } from 'three'
import { sunPosition } from './sun'

// Light and sky by solar altitude (degrees). Values between rows are interpolated.
const ROWS = [
  //  alt  sun   sun colour  zenith     horizon    towards sun  sky   exposure lamps
  [ -9,   0,    '#ff5a20', '#052236', '#2c4a60', '#6d5358',  .75,  1.25, 1    ],
  [ -4.7, 0,    '#ff5a20', '#08466a', '#3f7d99', '#ff8f62',  .84,  1.15, 1    ],
  [ -1.5, 0,    '#ff5a20', '#1f6590', '#8fa4ac', '#ffa474', 1.05,  1.05, .85  ],
  [  .5,  .5,   '#ff5f24', '#2f6a9e', '#d99d78', '#ff9a50',  .92,   .96, .66  ],
  [  4,   1.7,  '#ff8a45', '#3a74ad', '#e8b27e', '#ffb35e',  .92,   .94, .42  ],
  [ 10,   2.9,  '#ffb070', '#3577b8', '#e4b983', '#ffc06a',  .86,   .90, .16  ],
  [ 20,   3.9,  '#ffd2a0', '#3c7bc0', '#d6d0bd', '#ffe3ae',  .95,   .84, .03  ],
  [ 35,   4.6,  '#ffe8cc', '#3b7ac2', '#c6d9e7', '#fff8ea', 1.05,   .78, 0    ],
  [ 55,   4.9,  '#fff2e0', '#3674c0', '#c0d6e8', '#ffffff', 1.10,   .74, 0    ],
].map(r => r.map(v => typeof v === 'string' ? new Color(v) : v))

export function createAtmosphere() {
  return { hours: -1, sunDir: new Vector3(0, 1, 0), altitude: 0, sun: 0, sunColor: new Color(), zenith: new Color(), horizon: new Color(), glow: new Color(), sky: 1, exposure: 1, lamps: 0, ambient: new Color(), ground: new Color() }
}
const p = {}, up = new Color()
export function setAtmosphere(a, hours) {
  sunPosition(hours, p); a.hours = hours; a.sunDir.set(p.x, p.y, p.z); a.altitude = p.altitude
  let i = 0; while (i < ROWS.length - 2 && p.altitude > ROWS[i + 1][0]) i++
  const A = ROWS[i], B = ROWS[i + 1], t = Math.min(1, Math.max(0, (p.altitude - A[0]) / (B[0] - A[0])))
  const n = k => A[k] + (B[k] - A[k]) * t, c = (k, o) => o.copy(A[k]).lerp(B[k], t)
  a.sun = n(1); c(2, a.sunColor); c(3, a.zenith); c(4, a.horizon); c(5, a.glow); a.sky = n(6); a.exposure = n(7); a.lamps = n(8)
  // Average sky light, and light returned by lawns, paving and water below the horizon.
  a.ambient.copy(a.zenith).multiplyScalar(.55).add(up.copy(a.horizon).multiplyScalar(.45)).multiplyScalar(a.sky)
  a.ground.copy(a.ambient).multiplyScalar(.30).add(up.copy(a.sunColor).multiplyScalar(a.sun * Math.max(0, p.y) * .075))
  a.ground.r *= 1.04; a.ground.b *= .82
  return a
}
