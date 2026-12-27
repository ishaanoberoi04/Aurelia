// Shared with pipeline/tower.py and pipeline/suite.py. Metres, y up, front of the hotel faces +z.
export const FLOORS = 50, FLOOR_HEIGHT = 3.3, BASE = 7.5, FRONT = 18, HALF = 27
export const SUITE = { x: 14, z: FRONT, width: 13, depth: 10.5, height: 2.75 }
export const SHADOW_LAYER = 3
export const ROOM_NAMES = ['Overview', 'Living', 'Dining', 'Kitchen', 'Bedroom', 'Bathroom', 'Balcony']
export const RIVER = -4.2
export const floorY = n => BASE + (n - 1) * FLOOR_HEIGHT
export const ROOF = floorY(FLOORS + 1)
export const SLIDE = 17.5 // how far an opened suite travels out of the façade
export const moduleOf = n => { const k = (n - 1) % 5, tier = Math.floor((n - 1) / 5); return `floor_${k}${tier % 2}` }
