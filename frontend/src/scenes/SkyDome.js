import { BackSide, BoxGeometry, Color, Mesh, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, Vector3 } from 'three'
import { REFLECT_LAYER } from './dimensions'

const fragment = /* glsl */`
uniform vec3 zenith, horizon, glow, sunDir, sunColor, ground; uniform float sky, sun, disc, probe; uniform sampler2D clouds; varying vec3 vDir;
void main() {
  vec3 d = normalize( vDir ); float h = max( d.y, 0. );
  vec2 a = normalize( d.xz + 1e-5 ), s = normalize( sunDir.xz + 1e-5 ); float side = clamp( dot( a, s ) * .5 + .5, 0., 1. ); // clamped: pow() of a negative rounding error is NaN and would spread through the filtered environment
  float low = 1. - smoothstep( -.05, .62, sunDir.y );
  vec3 c = mix( horizon, zenith, 1. - pow( 1. - min( h * 1.25, 1. ), 2.6 ) );
  c = mix( c, glow, exp( - h * mix( 12., 8.5, side ) ) * low * mix( .34, 1., pow( side, 2.2 ) ) );                       // band of colour along the horizon
  float m = clamp( dot( d, sunDir ), 0., 1. ); c += glow * ( pow( m, 6. ) * .22 + pow( m, 64. ) * .35 ) * smoothstep( -.09, .06, sunDir.y );
  if ( d.y > .005 ) {
    vec2 uv = d.xz / ( d.y + .10 ) * .085; float k = texture2D( clouds, uv ).r * .75 + texture2D( clouds, uv * 2.3 + .37 ).r * .25;
    k *= smoothstep( .015, .22, d.y ); vec3 lit = mix( mix( zenith, horizon, .55 ) * 1.05, mix( vec3( 1. ), glow, low ), .35 + .65 * mix( 1., pow( side, 1.5 ), low ) ); lit = mix( lit, zenith * 1.9 + horizon * .22, low * smoothstep( .10, .42, d.y ) * smoothstep( .10, - .05, sunDir.y ) );
    c = mix( c, lit * 1.12, k * .62 );
  }
  c *= sky;
  c += sunColor * sun * ( smoothstep( .99982, .99993, m ) * 26. + pow( m, 900. ) * .5 ) * disc;
  if ( probe > .5 ) c = mix( c, ground, 1. - smoothstep( -.06, .03, d.y ) ); else c = mix( c, horizon * sky * .92, 1. - smoothstep( -.05, 0., d.y ) );
  gl_FragColor = vec4( c, 1. );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
const vertex = /* glsl */`varying vec3 vDir; void main() { vDir = ( modelMatrix * vec4( position, 0. ) ).xyz; gl_Position = projectionMatrix * vec4( mat3( viewMatrix ) * vDir, 1. ); gl_Position.z = gl_Position.w * .999999; }`

export default class SkyDome {
  constructor(renderer, clouds, size) {
    clouds.wrapS = clouds.wrapT = 1000; clouds.generateMipmaps = true; clouds.minFilter = 1008; clouds.needsUpdate = true
    const uniforms = { zenith: { value: new Color() }, horizon: { value: new Color() }, glow: { value: new Color() }, sunColor: { value: new Color() }, ground: { value: new Color() }, sunDir: { value: new Vector3() }, sky: { value: 1 }, sun: { value: 0 }, disc: { value: 1 }, probe: { value: 0 }, clouds: { value: clouds } }
    this.material = new ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment, side: BackSide, depthWrite: false, fog: false })
    this.mesh = new Mesh(new SphereGeometry(10, 48, 32), this.material); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; this.mesh.layers.enable(REFLECT_LAYER) // drawn last, only where nothing else is
    this.probeMaterial = this.material.clone(); this.probeMaterial.uniforms.clouds.value = clouds; this.probeMaterial.uniforms.probe.value = 1; this.probeMaterial.uniforms.disc.value = 0
    this.probeScene = new Scene(); this.probeScene.add(new Mesh(new BoxGeometry(20, 20, 20), this.probeMaterial))
    this.pmrem = new PMREMGenerator(renderer); this.size = size; this.target = null
  }
  update(a) {
    for (const m of [this.material, this.probeMaterial]) {
      const u = m.uniforms; u.zenith.value.copy(a.zenith); u.horizon.value.copy(a.horizon); u.glow.value.copy(a.glow); u.sunColor.value.copy(a.sunColor); u.sunDir.value.copy(a.sunDir); u.sky.value = a.sky; u.sun.value = a.sun; u.ground.value.copy(a.ground)
    }
  }
  /** Re-filters the sky into the reflection/ambient environment. */
  environment(scene) {
    const old = this.target
    this.target = this.pmrem.fromScene(this.probeScene, 0, .1, 100, { size: this.size }); scene.environment = this.target.texture; old?.dispose()
  }
  dispose() { this.target?.dispose(); this.pmrem.dispose(); this.mesh.geometry.dispose(); this.material.dispose(); this.probeMaterial.dispose() }
}
