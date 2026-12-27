// One place decides how much a device is asked to draw.
const params = typeof location === 'undefined' ? new URLSearchParams() : new URLSearchParams(location.search)
export const reducedMotion = typeof matchMedia === 'undefined' ? { matches: false } : matchMedia('(prefers-reduced-motion: reduce)')

export function detectQuality() {
  const forced = params.get('quality'), touch = matchMedia('(pointer: coarse)').matches, small = Math.min(screen.width, screen.height) < 820
  const low = forced ? forced === 'low' : (touch && small) || (navigator.hardwareConcurrency || 8) <= 4
  return low
    ? { tier: 'low', still: 1.5, moving: 1.1, floor: .7, shadow: 1024, lightmap: 1024, reflection: .3, foliage: .55, probe: 64, env: 128, samples: 0, fast: 0, good: .8, post: false }
    : { tier: 'high', still: 1.75, moving: 1, floor: .75, shadow: 2048, lightmap: 2048, reflection: .35, foliage: 1, probe: 128, env: 256, samples: 4, fast: 2, good: .85, post: true }
}
export function supportsWebGL() {
  if (params.has('no3d')) return false
  try { const gl = document.createElement('canvas').getContext('webgl2'); gl?.getExtension('WEBGL_lose_context')?.loseContext(); return !!gl } catch { return false }
}
