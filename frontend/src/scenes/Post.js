import { AdditiveBlending, HalfFloatType, LinearFilter, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderTarget } from 'three'

const vertexShader = 'varying vec2 q; void main() { q = uv; gl_Position = vec4( position.xy, 0., 1. ); }'
const pass = (fragmentShader, uniforms, blending = NoBlending) => new ShaderMaterial({ vertexShader, fragmentShader, uniforms, blending, depthTest: false, depthWrite: false, transparent: blending !== NoBlending, toneMapped: true })
const LEVELS = 5

/** Linear HDR frame -> soft glow around bright light -> filmic tone curve. Drawn at the size the Director picked. */
export default class Post {
  constructor(renderer, samples) {
    this.gl = renderer; this.size = new Vector2(); this.at = new Vector2()
    const make = (o = {}) => new WebGLRenderTarget(4, 4, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false, ...o })
    this.target = make({ samples, depthBuffer: true }); this.chain = Array.from({ length: LEVELS }, () => make())
    this.down = pass(`varying vec2 q; uniform sampler2D map; uniform vec2 px; uniform float first, exposure;
      vec3 s( vec2 o ) { vec3 c = min( texture2D( map, q + o * px ).rgb, vec3( 24. ) ); if ( first > .5 ) { float l = max( c.r, max( c.g, c.b ) ) * exposure; c *= smoothstep( .75, 2.4, l ) / ( 1. + l * .08 ); } return c; }
      void main() { gl_FragColor = vec4( s( vec2( 0. ) ) * .5 + ( s( vec2( 1., 1. ) ) + s( vec2( -1., 1. ) ) + s( vec2( 1., -1. ) ) + s( vec2( -1., -1. ) ) ) * .125, 1. ); }`, { map: { value: null }, px: { value: new Vector2() }, first: { value: 0 }, exposure: { value: 1 } })
    this.up = pass(`varying vec2 q; uniform sampler2D map; uniform vec2 px; uniform float k;
      void main() { vec3 c = vec3( 0. ); for ( int x = -1; x <= 1; x ++ ) for ( int y = -1; y <= 1; y ++ ) c += texture2D( map, q + vec2( x, y ) * px ).rgb * ( 2. - abs( float( x ) ) ) * ( 2. - abs( float( y ) ) ); gl_FragColor = vec4( c * k / 16., 1. ); }`, { map: { value: null }, px: { value: new Vector2() }, k: { value: .8 } }, AdditiveBlending)
    this.final = pass(`varying vec2 q; uniform sampler2D map, glow; uniform float amount;
      void main() {
        vec3 c = texture2D( map, q ).rgb + texture2D( glow, q ).rgb * amount; float l = dot( c, vec3( .2126, .7152, .0722 ) ); c = max( mix( vec3( l ), c, 1.10 ), 0. );
        gl_FragColor = vec4( c, 1. );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) - .5 ) / 255.; // hides banding in the sky
      }`, { map: { value: null }, glow: { value: null }, amount: { value: .30 } })
    this.quad = new Mesh(new PlaneGeometry(2, 2), this.final); this.quad.frustumCulled = false; this.scene = new Scene(); this.scene.add(this.quad); this.cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  }
  blit(material, target) { this.quad.material = material; this.gl.setRenderTarget(target); this.gl.render(this.scene, this.cam) }
  render(scene, camera) {
    const gl = this.gl, s = gl.getDrawingBufferSize(this.size)
    if (!s.equals(this.at)) { this.at.copy(s); this.target.setSize(s.x, s.y); this.chain.forEach((t, i) => t.setSize(Math.max(2, s.x >> (i + 1)), Math.max(2, s.y >> (i + 1)))) }
    const auto = gl.autoClear; gl.autoClear = true; gl.setRenderTarget(this.target); gl.render(scene, camera); gl.autoClear = false
    let from = this.target; this.down.uniforms.exposure.value = gl.toneMappingExposure
    for (const [i, t] of this.chain.entries()) { const u = this.down.uniforms; u.map.value = from.texture; u.px.value.set(1 / from.width, 1 / from.height); u.first.value = i ? 0 : 1; this.blit(this.down, t); from = t }
    for (let i = LEVELS - 1; i > 0; i--) { const u = this.up.uniforms, t = this.chain[i]; u.map.value = t.texture; u.px.value.set(1 / t.width, 1 / t.height); this.blit(this.up, this.chain[i - 1]) }
    this.final.uniforms.map.value = this.target.texture; this.final.uniforms.glow.value = this.chain[0].texture; this.blit(this.final, null); gl.autoClear = auto
  }
  dispose() { this.target.dispose(); this.chain.forEach(t => t.dispose()); for (const m of [this.down, this.up, this.final]) m.dispose(); this.quad.geometry.dispose() }
}
