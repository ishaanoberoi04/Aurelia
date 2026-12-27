import { AddEquation, Color, CustomBlending, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, OneFactor, OneMinusSrcAlphaFactor, ShaderChunk, Vector2, Vector3 } from 'three'
import { loadTexture } from '../utils/loaders'

// Shared by every material, so a change of time is a handful of uniform writes.
export const env = {
  uLamps: { value: 0 }, uWarm: { value: new Color('#ffb572') }, uSunDir: { value: new Vector3(0, 1, 0) }, uSunLight: { value: new Color() },
  uFocus: { value: new Vector2() }, // chosen floor, strength
  uProbe: { value: new Vector3() }, uSuite: { value: new Vector3() },
  uBoxLo: { value: Array.from({ length: 6 }, () => new Vector3()) }, uBoxHi: { value: Array.from({ length: 6 }, () => new Vector3()) }, // inner boxes of the opened layout's rooms
}
// tex: texture set, r: roughness multiplier, n: normal strength, turn: texture rotation
const SPEC = {
  herringbone: { tex: 'herringbone', turn: Math.PI / 4, n: .8, color: [1.08, 1.18, 1.30] }, travertine: { tex: 'travertine', n: .7 }, oak: { tex: 'oak', n: .7 }, marble: { tex: 'marble', n: .3 }, nero: { tex: 'nero', n: .3 }, walnut: { tex: 'walnut', n: .7, color: [1.22, 1.42, 1.62] }, plaster: { tex: 'plaster', n: .5 },
  boucle: { tex: 'boucle', n: 1.3, sheen: '#fff3e0', sheenR: .7 }, rug: { tex: 'rug', n: 1.5 }, linen: { tex: 'linen', n: .8, sheen: '#ffffff', sheenR: .8 }, curtain: { tex: 'curtain', n: .8, side: DoubleSide },
  ink: { tex: 'velvet', n: .7, color: [.16, .40, 2.6], sheen: '#8fb4d6', sheenR: .4 },
  velvet: { tex: 'velvet', n: .7, sheen: '#c9cf7a', sheenR: .35 }, stone: { tex: 'stone', n: .6 }, paving: { tex: 'paving', n: .8 }, grass: { tex: 'grass' }, deck: { tex: 'deck' }, quay: { tex: 'quay' }, leather: { tex: 'leather', only: 'map', r: .55 },
  bronze: { tex: 'bronze', only: 'nor_arm', color: '#7a5a3e', metal: 1, n: .5 }, brass: { tex: 'bronze', only: 'nor_arm', color: '#c79a5e', metal: 1, r: .8, n: .5 },
  steel: { color: '#c4c4c2', metal: 1, r: .28 }, mirror: { color: '#e8e8e6', metal: 1, r: .02 }, dark: { color: '#1b1918', r: .55 }, black: { color: '#0b0b0c', r: .09 },
  ceramic: { color: '#e7e1d6', r: .38 }, soil: { color: '#2b211a', r: 1 }, white: { color: '#efeae1', r: .7 }, books: { color: '#a18f76', r: .8 }, art: { tex: 'art' }, concrete: { tex: 'stone', color: '#c4b8a8', n: .8 },
  room_wall: { color: '#cdb594', r: .9, side: DoubleSide }, room_ceiling: { color: '#e4d3b8', r: .95, side: DoubleSide }, asphalt: { color: '#3b3937', r: .9 }, pool: { color: '#1b8ea0', r: .06 },
  pale: { color: '#cfc0a3', r: .85 }, roof: { color: '#574339', r: .85 }, copper: { color: '#6f9382', r: .6 }, ground: { color: '#40492c', r: 1 }, hill: { color: '#2e4022', r: 1 }, hillfar: { color: '#3d4c3a', r: 1 },
}
const GLOW = { glow_led: 5.5, glow_strip: 3.2, glow_spot: 9, glow_ring: 5, glow_bulb: 7, glow_lamp: 4.6, glow_shade: 2.0, glow_cove: 3.4, glow_city: 1.6, glow_fire: 6, glow_globe: 2.4 }
const TONE = { glow_city: '#ffb35c', glow_fire: '#ff7a24', glow_globe: '#ffcf9a' }

// Evening light seen through the glass: every room has its own level and tone, brighter near the ceiling, with pools under the downlights.
const ROOM_LIGHT = /* glsl */`{
  float lv = ( vW.y - 7.5 ) / 3.3, up = fract( lv + .004 ) * 3.3; bool lobby = vW.y < 7., indoors = abs( vW.x ) < 27.5 && abs( vW.z ) < 18.5; vec3 id = vec3( floor( vW.x / 4.6 ), floor( lv ), floor( vW.z / 5.2 ) );
  float a = fract( sin( dot( id, vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 ), b = fract( a * 91.37 ), on = ! indoors ? .16 : lobby ? .95 : mix( .10, .5 + .75 * b, smoothstep( .22, .26, a ) );
  vec2 p = ( fract( vW.xz / 1.7 ) - .5 ) * 1.7; float pool = exp( - dot( p, p ) * 2.6 ) * 1.15, rise = lobby ? .75 : mix( .34, .95, smoothstep( 0., 2.8, up ) );
  totalEmissiveRadiance += diffuseColor.rgb * mix( uWarm, vec3( 1., .80, .60 ), fract( a * 53.7 ) * .7 ) * ( uLamps * uNight * on * ( rise + pool ) );
}`
// Spotlights at the foot of each tree: strongest on the underside of the canopy.
const UPLIGHT = /* glsl */`{
  float under = smoothstep( 1., -.35, ( vec4( normalize( vNormal ), 0. ) * viewMatrix ).y ), low = smoothstep( 5.6, .4, vH );
  totalEmissiveRadiance += diffuseColor.rgb * vec3( 1., .84, .46 ) * ( uLamps * uNight * ( .30 + under * ( .35 + low * 1.5 ) ) );
}`
// Stone catches light from the rooms beneath it and from the garden lights near the ground.
const FACADE_LIGHT = /* glsl */`{
  float under = smoothstep( -.3, -.9, ( vec4( normalize( vNormal ), 0. ) * viewMatrix ).y );
  totalEmissiveRadiance += diffuseColor.rgb * uWarm * ( uLamps * uNight * ( .28 + under * 1.2 + exp( - max( vW.y, 0. ) / 7. ) * .45 ) );
}`

/** One onBeforeCompile for all shading extras; `key` keeps programs shared between materials. */
export function extend(m, o = {}) {
  const f = { night: o.night || 0, up: !!o.uplight, city: !!o.city, suite: !!o.suite, leaf: !!o.leaf, glass: !!o.glass, thin: !!o.thin, room: !!o.room, facade: !!o.facade, levels: !!o.levels }, key = JSON.stringify({ ...f, night: f.night > 0 })
  const uNight = { value: f.night }
  m.userData.night = uNight; m.customProgramCacheKey = () => key
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, env, { uNight })
    let v = s.vertexShader, g = s.fragmentShader
    v = v.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vH;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wp = vec4( transformed, 1. ); vH = position.y;
      #ifdef USE_BATCHING
        wp = batchingMatrix * wp;
      #endif
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
      #endif
      vW = ( modelMatrix * wp ).xyz;`)
    // Emphasis on one floor of the tower: every other level is dimmed.
    if (f.levels) {
      v = v.replace('#include <common>', '#include <common>\nattribute vec4 level; uniform vec2 uFocus; varying float vDim;').replace('#include <project_vertex>', '#include <project_vertex>\nvDim = abs( level.x - uFocus.x ) < .5 ? 0. : uFocus.y * .38;')
      g = g.replace('#include <common>', '#include <common>\nvarying float vDim;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix( vec3( 1. ), vec3( .109, .127, .162 ), vDim );')
    }
    g = g.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vH; uniform float uLamps, uNight; uniform vec3 uWarm, uSunDir, uSunLight, uProbe, uSuite, uBoxLo[ 6 ], uBoxHi[ 6 ];')
    // Warm artificial light on surfaces that sit inside lit rooms or under façade lighting.
    if (f.night) g = g.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      ${f.room ? ROOM_LIGHT : f.up ? UPLIGHT : f.facade ? FACADE_LIGHT : 'totalEmissiveRadiance += diffuseColor.rgb * uWarm * ( uLamps * uNight );'}`)
    // Occlusion baked at full strength is meant for sunlight-free corners; open façades keep more of the sky.
    g = g.replace('#include <aomap_fragment>', ShaderChunk.aomap_fragment.replace('texture2D( aoMap, vAoMapUv ).r', 'max( .3, pow( texture2D( aoMap, vAoMapUv ).r, .4 ) )'))
    if (f.city) g = g.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3( 1., .70, .38 ) * texture2D( roughnessMap, vRoughnessMapUv ).b * uLamps * 2.8;`)
    if (f.leaf) {
      g = g.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;')
      // Light passing through thin leaves when the sun is behind them.
      g = g.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directDiffuse += diffuseColor.rgb * uSunLight * .10 * pow( saturate( dot( normalize( vW - cameraPosition ), uSunDir ) ), 3. );`)
    }
    if (f.thin) g = g.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directDiffuse += diffuseColor.rgb * irradianceBehind();`).replace('void main() {', 'vec3 irradianceBehind() { return uSunLight * .035; }\nvoid main() {')
    if (f.suite) {
      // Diffuse light comes from the baked, time-blended irradiance; the probe only supplies reflections, corrected for the room box.
      g = g.replace('#include <lights_fragment_maps>', `
        #if defined( RE_IndirectDiffuse ) && defined( USE_LIGHTMAP )
          irradiance += texture2D( lightMap, vLightMapUv ).rgb * lightMapIntensity;
        #endif
        #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
        {
          vec3 r = reflect( - geometryViewDir, geometryNormal ); r = normalize( mix( r, geometryNormal, pow4( material.roughness ) ) );
          r = transformDirectionByInverseViewMatrix( r, viewMatrix ); vec3 q = vW - uSuite;
          for ( int i = 0; i < 6; i ++ ) {
            vec3 lo = uBoxLo[ i ], hi = uBoxHi[ i ];
            if ( all( greaterThan( q, lo - .1 ) ) && all( lessThan( q, hi + .1 ) ) ) { vec3 m = max( ( hi - q ) / r, ( lo - q ) / r ); r = q + r * max( 0., min( min( m.x, m.y ), m.z ) ) - uProbe; break; }
          }
          float openness = 1.;
          #ifdef USE_LIGHTMAP
            openness = clamp( dot( irradiance, vec3( .33 ) ) * 1.5 + .12, 0., 1. );
          #endif
          radiance += textureLod( envMap, r, roughnessToMip( material.roughness ) ).rgb * envMapIntensity * openness;
        }
        #endif`)
    }
    if (f.glass) {
      // Glass adds its Fresnel reflection on top of whatever is behind it instead of fading the reflection with opacity.
      g = g.replace('#include <opaque_fragment>', `float fres = pow( 1. - saturate( abs( dot( normalize( vViewPosition ), normal ) ) ), 5. );
        gl_FragColor = vec4( outgoingLight, clamp( diffuseColor.a + fres * .55, 0., 1. ) );`).replace('#include <premultiplied_alpha_fragment>', '')
    }
    s.vertexShader = v; s.fragmentShader = g
  }
  return m
}
export function glass({ opacity = .1, tint = '#06100f', rough = .02, suite = false, intensity = 1 } = {}) {
  const m = new MeshPhysicalMaterial({ color: tint, roughness: rough, metalness: 0, ior: 1.52, specularIntensity: 1, transparent: true, opacity, depthWrite: false, side: DoubleSide, envMapIntensity: intensity })
  Object.assign(m, { blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor })
  return extend(m, { glass: true, suite })
}
export async function createMaterial(name, o = {}) {
  if (name.startsWith('glass')) return glass(name === 'glass_tower' ? { opacity: .34, tint: '#0a1416' } : name === 'glass_rail' ? { opacity: .10, tint: '#16211f' } : { opacity: .02 })
  if (name in GLOW) {
    const m = new MeshStandardMaterial({ color: '#e9ddc8', roughness: .8 }); m.name = name
    m.emissive.set(TONE[name] || '#ffb671'); m.userData.glow = GLOW[name] * (o.glow ?? 1); m.emissiveIntensity = 0
    return o.suite ? extend(m, { suite: true }) : m
  }
  const s = SPEC[name] || { color: '#999999', r: .8 }, only = s.only || 'map_nor_arm', P = {}, own = []
  const [map, nor, arm] = await Promise.all(['map', 'nor', 'arm'].map(k => s.tex && only.includes(k) ? loadTexture(`${s.tex}_${k}`, k === 'map') : null))
  const T = t => { if (!t || !s.turn) return t; const c = t.clone(); c.rotation = s.turn; own.push(c); return c }
  if (map) P.map = T(map); if (nor) P.normalMap = T(nor); if (arm) { P.roughnessMap = T(arm); if (s.metal) P.metalnessMap = P.roughnessMap }
  const rich = s.sheen && o.suite, m = new (rich ? MeshPhysicalMaterial : MeshStandardMaterial)({ ...P, color: Array.isArray(s.color) ? new Color(...s.color) : s.color || '#ffffff', roughness: s.r ?? 1, metalness: s.metal || 0, side: s.side ?? 0 })
  m.name = name; m.userData.own = own; if (nor) m.normalScale.setScalar(s.n ?? 1)
  if (rich) { m.sheen = .35; m.sheenColor.set(s.sheen); m.sheenRoughness = s.sheenR }
  return extend(m, o)
}

