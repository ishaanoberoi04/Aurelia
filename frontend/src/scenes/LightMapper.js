import { Color, HalfFloatType, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderTarget } from 'three'
import { loadImage, loadJSON } from '../utils/loaders'

const KEYS = [6.4, 8, 9.5, 11, 12.5, 14, 15.5, 17, 18.6] // hours with a Cycles bounce-light bake
/** Blends the baked bounce light for the current time into one irradiance map the materials can read. */
export async function createLightMapper(renderer, size, kind) {
  const names = ['sky', 'lamps', ...KEYS.map(String)], [scale, ...maps] = await Promise.all([loadJSON(`/lightmaps/${kind}/scale.json`), ...names.map(n => loadImage(`/lightmaps/${kind}/${n}.webp`))])
  const tex = Object.fromEntries(names.map((n, i) => [n, maps[i]])), V = v => ({ value: v })
  const target = new WebGLRenderTarget(size, size, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter }); target.texture.channel = 1
  const u = { sky: V(tex.sky), lamps: V(tex.lamps), a: V(null), b: V(null), mixAB: V(0), kSky: V(new Color()), kLamps: V(new Color()), kA: V(new Color()), kB: V(new Color()) }
  const material = new ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 q; void main() { q = uv; gl_Position = vec4( position.xy, 0., 1. ); }',
    fragmentShader: `varying vec2 q; uniform sampler2D sky, lamps, a, b; uniform vec3 kSky, kA, kB, kLamps;
      vec3 s( sampler2D t ) { vec3 c = texture2D( t, q ).rgb; return c * c; }
      void main() { vec3 e = s( sky ) * kSky + s( lamps ) * kLamps + s( a ) * kA + s( b ) * kB; gl_FragColor = vec4( e / ( 1. + dot( e, vec3( .3, .6, .1 ) ) / 5.5 ), 1. ); /* lifts deep rooms without burning out the open balcony */ }` })
  const scene = new Scene(), quad = new Mesh(new PlaneGeometry(2, 2), material), cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; scene.add(quad)
  return {
    texture: target.texture,
    update(t, a, gain) {
      let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1]) i++
      const A = String(KEYS[i]), B = String(KEYS[i + 1]), m = Math.min(1, Math.max(0, (t - KEYS[i]) / (KEYS[i + 1] - KEYS[i]))), sun = Math.PI * a.sun * gain.bounce
      u.a.value = tex[A]; u.b.value = tex[B]
      u.kSky.value.copy(a.ambient).multiplyScalar(Math.PI * scale.sky * gain.sky); u.kLamps.value.setRGB(.90, 1, 1.28).multiplyScalar(Math.PI * scale.lamps * gain.lamps)
      u.kA.value.copy(a.sunColor).multiplyScalar(sun * (1 - m) * scale[A]); u.kB.value.copy(a.sunColor).multiplyScalar(sun * m * scale[B])
      const old = renderer.getRenderTarget(); renderer.setRenderTarget(target); renderer.render(scene, cam); renderer.setRenderTarget(old)
    },
    dispose() { target.dispose(); material.dispose(); quad.geometry.dispose(); maps.forEach(t => t.dispose()) },
  }
}
