import { Color, PlaneGeometry, RepeatWrapping, UniformsUtils, Vector3 } from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { REFLECT_LAYER, RIVER } from './dimensions'

const shader = {
  name: 'Danube',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, waves: { value: null }, time: { value: 0 }, deep: { value: new Color() }, haze: { value: new Color() }, sunDir: { value: new Vector3() }, sunLight: { value: new Color() }, density: { value: .00075 } },
  vertexShader: /* glsl */`uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; varying float vDepth;
    void main() { vUv = textureMatrix * vec4( position, 1. ); vW = ( modelMatrix * vec4( position, 1. ) ).xyz; vec4 p = viewMatrix * vec4( vW, 1. ); vDepth = - p.z; gl_Position = projectionMatrix * p; }`,
  fragmentShader: /* glsl */`uniform sampler2D tDiffuse, waves; uniform vec3 color, deep, haze, sunDir, sunLight; uniform float time, density; varying vec4 vUv; varying vec3 vW; varying float vDepth;
    vec3 wave( vec2 p ) { return texture2D( waves, p ).xyz * 2. - 1.; }
    void main() {
      vec2 p = vW.xz; float d = length( vW - cameraPosition );
      vec3 n = wave( p * .031 + time * vec2( .006, .003 ) ) + wave( p * .0117 - time * vec2( .003, .0045 ) ) * 1.1 + wave( p.yx * .083 + time * .011 ) * .55;
      float calm = 1. / ( 1. + d * .0032 ); vec3 N = normalize( vec3( n.x * .16 * calm, 1., n.y * .16 * calm ) ), V = normalize( cameraPosition - vW );
      vec4 uv = vUv; vec2 bend = N.xz * vec2( .55, 1.9 ) * ( .25 + .75 * calm );
      vec2 q = uv.xy / uv.w; vec3 r = texture2D( tDiffuse, q + bend * .16 ).rgb * .5 + texture2D( tDiffuse, q + bend * .05 ).rgb * .3 + texture2D( tDiffuse, q + bend * .30 ).rgb * .2;
      float f = .03 + .97 * pow( 1. - max( dot( N, V ), 0. ), 4.2 ); vec3 c = mix( deep * ( 1. + .35 * n.x + .25 * n.y ), r, clamp( f, .06, .94 ) );
      vec3 H = normalize( sunDir + V ); c += sunLight * pow( max( dot( N, H ), 0. ), 420. ) * 3.2;
      c = mix( c, haze, 1. - exp( - density * density * vDepth * vDepth ) );
      gl_FragColor = vec4( c, 1. );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}
export default class River {
  constructor(waves, scale) {
    waves.wrapS = waves.wrapT = RepeatWrapping
    this.scale = scale
    this.mesh = new Reflector(new PlaneGeometry(7000, 7000), { shader: { ...shader, uniforms: UniformsUtils.clone(shader.uniforms) }, clipBias: .02, multisample: 0, textureWidth: 2, textureHeight: 2 })
    const mirror = this.mesh.getReflectionCamera; this.mesh.getReflectionCamera = function (camera) { const c = mirror.call(this, camera); c.layers.set(REFLECT_LAYER); return c } // only the large shapes
    this.mesh.renderOrder = 1.5; this.mesh.rotation.x = -Math.PI / 2; this.mesh.position.y = RIVER; this.u = this.mesh.material.uniforms; this.u.waves.value = waves
  }
  /** Follows the size of the drawing; does nothing when it already fits. */
  fit(w, h) { this.mesh.getRenderTarget().setSize(Math.max(2, Math.round(w * this.scale)), Math.max(2, Math.round(h * this.scale))) }
  update(a, haze) {
    this.u.deep.value.copy(a.ambient).multiply(new Color(.075, .125, .105)); this.u.haze.value.copy(haze); this.u.sunDir.value.copy(a.sunDir); this.u.sunLight.value.copy(a.sunColor).multiplyScalar(a.sun)
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.dispose() }
}
