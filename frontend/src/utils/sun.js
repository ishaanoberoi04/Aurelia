// Solar position for Budapest (47.5 N, 19.05 E) on 5 September, local summer time.
// Mirrors pipeline/sun.py, which positions the sun for the baked bounce light.
const RAD = Math.PI / 180, LAT = 47.5 * RAD, LON = 19.05, DAY = 248, TZ = 2
const FACING = 210 // compass bearing the front of the hotel looks towards

export function sunPosition(hours, out = {}) {
  const g = (2 * Math.PI / 365) * (DAY - 1 + (hours - 12) / 24)
  const dec = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g)
  const eot = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g))
  const h = ((hours * 60 + eot + 4 * LON - 60 * TZ) / 4 - 180) * RAD
  const alt = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(h))
  const azimuth = Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(LAT) - Math.tan(dec) * Math.cos(LAT)) / RAD + 180
  const a = (FACING - azimuth) * RAD
  out.x = Math.sin(a) * Math.cos(alt); out.y = Math.sin(alt); out.z = Math.cos(a) * Math.cos(alt)
  out.altitude = alt / RAD; out.azimuth = azimuth
  return out
}
export function clock(hours) {
  const m = Math.round(hours * 60), h = Math.floor(m / 60)
  return `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}
export const phase = h => h < 6.6 ? 'Dawn' : h < 11.5 ? 'Morning' : h < 13.5 ? 'Midday' : h < 17 ? 'Afternoon' : h < 18.4 ? 'Evening' : 'Sunset'
