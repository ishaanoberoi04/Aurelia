// Shared with pipeline/tower.py and pipeline/suite.py. Metres, y up, front of the hotel faces +z.
export const FLOORS = 50, FLOOR_HEIGHT = 3.3, BASE = 7.5, FRONT = 18, HALF = 27
export const DEPTH = 10.5, HEIGHT = 2.75 // of every guest layout
export const SHADOW_LAYER = 3, REFLECT_LAYER = 4 // seen by the sun only; seen in the river
export const RIVER = -4.2
export const floorY = n => BASE + (n - 1) * FLOOR_HEIGHT
export const ROOF = floorY(FLOORS + 1)
export const SLIDE = 17.5 // how far an opened suite travels out of the façade
export const moduleOf = n => { const k = (n - 1) % 5, tier = Math.floor((n - 1) / 5); return `floor_${k}${tier === 9 ? 2 : tier % 2}` }
