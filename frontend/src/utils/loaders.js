import { LinearSRGBColorSpace, SRGBColorSpace, NoColorSpace, RepeatWrapping, TextureLoader } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { report } from './progress'

// Raise after changing anything in public/models, textures or lightmaps: returning visitors must never mix old files with new code.
const V = '?v=4'
let ktx2, gltf
const cache = new Map()
let asked = 0, done = 0
function track(key, make) {
  if (!cache.has(key)) {
    asked++
    const p = make().finally(() => { done++; report(done, asked) })
    p.catch(() => cache.delete(key)) // a failed download may be retried
    cache.set(key, p)
  }
  return cache.get(key)
}
export function initLoaders(renderer) {
  if (ktx2) return
  ktx2 = new KTX2Loader().setTranscoderPath('/basis/').detectSupport(renderer).setWorkerLimit(3)
  gltf = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('/draco/').setWorkerLimit(3).preload())
  ktx2.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
}
export const loadModel = name => track('m:' + name, () => gltf.loadAsync(`/models/${name}.glb${V}`).then(g => g.scene))
export const loadTexture = (name, srgb) => track('t:' + name, () => ktx2.loadAsync(`/textures/${name}.ktx2${V}`).then(t => {
  t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = ktx2.anisotropy; t.colorSpace = srgb ? SRGBColorSpace : LinearSRGBColorSpace; return t
}))
export const loadImage = url => track('i:' + url, () => new TextureLoader().loadAsync(url + V).then(t => { t.flipY = false; t.colorSpace = NoColorSpace; t.generateMipmaps = false; t.minFilter = 1006; return t }))
export const loadJSON = url => track('j:' + url, () => fetch(url + V).then(r => { if (!r.ok) throw new Error(`${url} ${r.status}`); return r.json() }))
export const forget = key => cache.delete(key)
