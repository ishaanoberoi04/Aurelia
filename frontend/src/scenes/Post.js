import { AdditiveBlending, LinearFilter, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, RGBFormat, Scene, ShaderMaterial, UnsignedInt101111Type, Vector2, WebGLRenderTarget } from 'three'

const vertexShader = 'varying vec2 q; void main() { q = uv; gl_Position = vec4( position.xy, 0., 1. ); }'
const pass = (fragmentShader, uniforms, blending = NoBlending) => new ShaderMaterial({ vertexShader, fragmentShader, uniforms, blending, depthTest: false, depthWrite: false, transparent: blending !== NoBlending, toneMapped: true })
const LEVELS = 4, FINE = 1.4 // still frames are drawn larger and scaled down

/** Linear HDR frame -> soft glow around bright light -> filmic tone curve. 
 *  Two frames are kept ready: a fully smoothed one for stillness and a lighter one for motion, of which any share can be used. Changing quality while moving therefore never allocates anything. */
export default class Post {
  constructor(renderer, samples, fast) {
    this.gl = renderer; this.room = 1; this.size = new Vector2(); this.at = new Vector2()
    const make = (o = {}) => new WebGLRenderTarget(4, 4, { format: RGBFormat, type: UnsignedInt101111Type, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false, ...o })
    this.target = make({ samples, depthBuffer: true }); this.fast = make({ samples: fast, depthBuffer: true }); this.chain = Array.from({ length: LEVELS }, () => make())
    this.down = pass(`varying vec2 q; uniform sampler2D map; uniform vec2 px, part; uniform float first, exposure;
      vec3 s( vec2 o ) { vec3 c = min( texture2D( map, min( q * part + o * px, part - px * .5 ) ).rgb, vec3( 24. ) ); if ( first > .5 ) { float l = max( c.r, max( c.g, c.b ) ) * exposure; c *= smoothstep( .75, 2.4, l ) / ( 1. + l * .08 ); } return c; }
      void main() { gl_FragColor = vec4( s( vec2( 0. ) ) * .5 + ( s( vec2( 1., 1. ) ) + s( vec2( -1., 1. ) ) + s( vec2( 1., -1. ) ) + s( vec2( -1., -1. ) ) ) * .125, 1. ); }`, { map: { value: null }, px: { value: new Vector2() }, first: { value: 0 }, part: { value: new Vector2(1, 1) }, exposure: { value: 1 } })
    this.up = pass(`varying vec2 q; uniform sampler2D map; uniform vec2 px; uniform float k;
      void main() { vec3 c = vec3( 0. ); for ( int x = -1; x <= 1; x ++ ) for ( int y = -1; y <= 1; y ++ ) c += texture2D( map, q + vec2( x, y ) * px ).rgb * ( 2. - abs( float( x ) ) ) * ( 2. - abs( float( y ) ) ); gl_FragColor = vec4( c * k / 16., 1. ); }`, { map: { value: null }, px: { value: new Vector2() }, k: { value: .8 } }, AdditiveBlending)
    this.final = pass(`varying vec2 q; uniform sampler2D map, glow; uniform float amount, crisp; uniform vec2 px, part;
      vec3 s( vec2 o ) { return min( texture2D( map, clamp( q * part + o * px, px * .5, part - px * .5 ) ).rgb, vec3( 8. ) ); }
      void main() {
        vec3 c = texture2D( map, min( q * part, part - px * .5 ) ).rgb;
        if ( crisp > 0. ) { vec3 a = s( vec2( 1., 0. ) ), b = s( vec2( -1., 0. ) ), d = s( vec2( 0., 1. ) ), e = s( vec2( 0., -1. ) ); c = clamp( c + ( c - ( a + b + d + e ) * .25 ) * crisp, min( c, min( min( a, b ), min( d, e ) ) ), max( c, max( max( a, b ), max( d, e ) ) ) ); } // restores edges softened by the enlargement
        c += texture2D( glow, q ).rgb * amount; float l = dot( c, vec3( .2126, .7152, .0722 ) ); c = max( mix( vec3( l ), c, 1.10 ), 0. );
        gl_FragColor = vec4( c, 1. );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) - .5 ) / 255.; // hides banding in the sky
      }`, { map: { value: null }, glow: { value: null }, amount: { value: .30 }, crisp: { value: 0 }, px: { value: new Vector2() }, part: { value: new Vector2(1, 1) } })
    this.quad = new Mesh(new PlaneGeometry(2, 2), this.final); this.quad.frustumCulled = false; this.scene = new Scene(); this.scene.add(this.quad); this.cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  }
  blit(material, target) { this.quad.material = material; this.gl.setRenderTarget(target); this.gl.render(this.scene, this.cam) }
  /** Shrinks the moving frame to what is really used, which is cheaper to clear and resolve. Call it at rest. */
  fit(share) { const room = Math.min(1, Math.ceil(share * 20) / 20); if (room !== this.room) { this.room = room; this.at.set(0, 0) } }
  /** share: how much of the full resolution to spend; 0 means the fully smoothed still frame. */
  render(scene, camera, share = 0) {
    const gl = this.gl, s = gl.getDrawingBufferSize(this.size)
    if (!s.equals(this.at)) { this.at.copy(s); this.target.setSize(Math.round(s.x * FINE), Math.round(s.y * FINE)); this.fast.setSize(Math.round(s.x * this.room), Math.round(s.y * this.room)); this.chain.forEach((t, i) => t.setSize(Math.max(2, s.x >> (i + 2)), Math.max(2, s.y >> (i + 2)))) }
    const frame = share ? this.fast : this.target, W = frame.width, H = frame.height, w = share ? Math.max(2, Math.min(W, Math.round(s.x * share))) : W, h = share ? Math.max(2, Math.min(H, Math.round(s.y * share))) : H, f = this.final.uniforms, d = this.down.uniforms; frame.viewport.set(0, 0, w, h)
    const auto = gl.autoClear; gl.autoClear = true; gl.setRenderTarget(frame); gl.render(scene, camera); gl.autoClear = false
    let from = frame; d.exposure.value = gl.toneMappingExposure
    for (const [i, t] of this.chain.entries()) { d.map.value = from.texture; d.px.value.set(1 / from.width, 1 / from.height); d.first.value = i ? 0 : 1; i ? d.part.value.set(1, 1) : d.part.value.set(w / W, h / H); this.blit(this.down, t); from = t }
    for (let i = LEVELS - 1; i > 0; i--) { const u = this.up.uniforms, t = this.chain[i]; u.map.value = t.texture; u.px.value.set(1 / t.width, 1 / t.height); this.blit(this.up, this.chain[i - 1]) }
    f.map.value = frame.texture; f.glow.value = this.chain[0].texture; f.px.value.set(1 / W, 1 / H); f.part.value.set(w / W, h / H); f.crisp.value = share && share < .97 ? .3 : 0; this.blit(this.final, null); gl.autoClear = auto
  }
  dispose() { this.target.dispose(); this.fast.dispose(); this.chain.forEach(t => t.dispose()); for (const m of [this.down, this.up, this.final]) m.dispose(); this.quad.geometry.dispose() }
}
