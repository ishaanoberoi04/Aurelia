// The three guest layouts. Plain data in plan metres, shared by the interface and the 3D scene: x across the façade, d back from the glass, y up.
// Matches pipeline/room.py, suite.py and penthouse.py.
const at = (x, d, y = 1.5) => [x, y, -d]
// zone: the space's inner box (x0, x1, front d, back d) and where its reflections are captured from
const zone = (x0, x1, d0, d1, p) => ({ lo: [x0, 0, -d1], hi: [x1, 2.75, -d0], probe: at(...(p || [(x0 + x1) / 2, (d0 + d1) / 2]), 1.35) })

/** Rooms on floors 1-10, suites on 11-45, the penthouse on 46-50. */
export const kindOf = floor => floor >= 46 ? 'penthouse' : floor > 10 ? 'suite' : 'room'

// rooms: camera position, target, field of view; eye = how far vision opens up in that spot. gates: doorways as [zone, zone, point on one side, point on the other].
export const LAYOUTS = {
  room: {
    x: 14, width: 7.35, orbit: 26,
    zones: { main: zone(.1, 7.25, 0, 6.2, [3.7, 3]), hall: zone(.1, 2.75, 0, 10.4, [1.75, 8]), bath: zone(2.87, 7.25, 6.32, 10.4) },
    gates: [['main', 'hall', at(1.75, 5.8), at(1.75, 7)], ['hall', 'bath', at(2.1, 7.42), at(3.5, 7.42)], ['main', 'balcony', at(2.8, 1), at(2.8, -.9)]],
    rooms: [
      { name: 'Overview' },
      { name: 'Bedroom', from: at(6.4, 5.4, 1.55), to: at(1.2, 1.7, .7), fov: 66, eye: 1.15, zone: 'main' },
      { name: 'Lounge', from: at(2.1, 5.75, 1.6), to: at(6.1, 1.2, .72), fov: 64, eye: 1.15, zone: 'main' },
      { name: 'Bathroom', from: at(3.25, 6.75, 1.55), to: at(6.3, 9.0, .85), fov: 68, eye: 1.5, zone: 'bath' },
      { name: 'Wardrobe', from: at(2.2, 5.9, 1.55), to: at(.95, 10.2, 1.1), fov: 62, eye: 1.6, zone: 'hall' },
      { name: 'Balcony', from: at(6.5, -.55, 1.55), to: at(1.6, -2.4, 1.05), fov: 62, eye: .8, zone: 'balcony' },
    ],
  },
  suite: {
    x: 14, width: 13, orbit: 30,
    zones: { living: zone(.1, 7.3, 0, 10.4, [4.4, 4.9]), bedroom: zone(7.45, 12.95, 0, 5.8), bath: zone(7.45, 12.95, 5.8, 10.4) },
    gates: [['living', 'bedroom', at(6.7, 4.98), at(8.2, 4.98)], ['bedroom', 'bath', at(10.4, 5.2), at(10.4, 6.5)], ['living', 'balcony', at(2.8, 1), at(2.8, -.9)]],
    rooms: [
      { name: 'Overview' },
      { name: 'Living', from: at(2.05, 5.35, 1.62), to: at(5.3, 1.4, .72), fov: 68, eye: 1.15, zone: 'living' },
      { name: 'Dining', from: at(6.55, 7.35, 1.55), to: at(2.6, 5.2, .95), fov: 62, eye: 1.25, zone: 'living' },
      { name: 'Kitchen', from: at(1.25, 6.75, 1.55), to: at(5.0, 9.3, 1.0), fov: 62, eye: 1.9, zone: 'living' },
      { name: 'Bedroom', from: at(12.35, 5.05), to: at(8.3, 1.5, .72), fov: 66, zone: 'bedroom' },
      { name: 'Bathroom', from: at(8.35, 6.5, 1.55), to: at(11.7, 8.7, .85), fov: 68, zone: 'bath' },
      { name: 'Balcony', from: at(8.6, -.55, 1.55), to: at(3.2, -2.6, 1.1), fov: 62, eye: .8, zone: 'balcony' },
    ],
  },
  penthouse: {
    x: 5.8, width: 21.2, orbit: 38,
    zones: { salon: zone(4.85, 14.3, 0, 10.4, [9.6, 5]), bedroom: zone(14.45, 21.1, 0, 5.9), dressing: zone(14.45, 17.2, 6.05, 10.4, [15.9, 7]), bath: zone(17.32, 21.1, 6.05, 10.4), guest: zone(.1, 4.7, 0, 6), guestbath: zone(.1, 4.7, 6.15, 10.4) },
    gates: [['salon', 'guest', at(5.5, 5.18), at(4, 5.18)], ['salon', 'bedroom', at(13.5, 5.1), at(15.2, 5.1)], ['bedroom', 'dressing', at(15.85, 5.3), at(15.85, 6.7)], ['dressing', 'bath', at(16.75, 7.1), at(17.95, 7.45)], ['salon', 'terrace', at(7.7, .9), at(7.7, -.9)]],
    rooms: [
      { name: 'Overview' },
      { name: 'Salon', from: at(7.5, 4.9, 1.6), to: at(12.4, 1.4, .8), fov: 66, eye: 1.15, zone: 'salon' },
      { name: 'Dining', from: at(13.3, 5.05, 1.6), to: at(7.4, 7.6, .9), fov: 64, eye: 1.3, zone: 'salon' },
      { name: 'Kitchen', from: at(7.2, 7.35, 1.55), to: at(11.6, 9.5, 1.0), fov: 62, eye: 1.8, zone: 'salon' },
      { name: 'Library', from: at(8.7, 7.4, 1.5), to: at(5.2, 8.6, 1.05), fov: 62, eye: 1.6, zone: 'salon' },
      { name: 'Bedroom', from: at(19.6, 5.2, 1.55), to: at(15.6, 1.8, .7), fov: 68, eye: 1.1, zone: 'bedroom' },
      { name: 'Dressing', from: at(15.95, 6.35, 1.6), to: at(15.9, 10, .95), fov: 66, eye: 1.7, zone: 'dressing' },
      { name: 'Bathroom', from: at(17.7, 6.45, 1.55), to: at(20.1, 8.8, .6), fov: 70, zone: 'bath' },
      { name: 'Guest room', from: at(4.2, 5.55, 1.55), to: at(1, 1.6, .7), fov: 66, eye: 1.2, zone: 'guest' },
      { name: 'Terrace', from: at(9.3, -.85, 1.65), to: at(16.2, -1.55, .5), fov: 62, eye: .8, zone: 'terrace' },
    ],
  },
}
