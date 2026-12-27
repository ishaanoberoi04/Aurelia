import gsap from 'gsap'
import { ACESFilmicToneMapping, Color, DirectionalLight, FogExp2, MathUtils, Matrix4, PCFShadowMap, Plane, Quaternion, Raycaster, Spherical, Vector2, Vector3 } from 'three'
import { createAtmosphere, setAtmosphere } from '../utils/atmosphere'
import { reducedMotion } from '../utils/quality'
import { initLoaders, loadImage, loadTexture } from '../utils/loaders'
import { env } from '../materials/library'
import { get, set, subscribe } from '../store'
import { FLOORS, FRONT, HALF, SHADOW_LAYER, SLIDE, SUITE, floorY } from './dimensions'
import SkyDome from './SkyDome'
import River from './River'
import Post from './Post'
import { createTower, floorAt } from './TowerModel'
import { createCity } from './CityModel'
import { ROOMS, cutawayTarget, isCovered, isFloorView, journey, route } from './views'

const DUSK = 19.75, damp = (a, b, k, dt) => MathUtils.damp(a, b, k, dt)

/** Owns the scene, the light and the camera. React only tells it what the visitor chose. */
export default class Director {
  constructor({ gl, scene, camera, invalidate, quality }) {
    Object.assign(this, { gl, scene, camera, invalidate, q: quality }); initLoaders(gl)
    gl.toneMapping = ACESFilmicToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = PCFShadowMap; gl.shadowMap.autoUpdate = false
    this.atmo = setAtmosphere(createAtmosphere(), DUSK); this.haze = new Color(); scene.fog = new FogExp2('#8899aa', .00075)
    this.sun = new DirectionalLight('#fff', 1); this.sun.castShadow = true; this.sun.shadow.mapSize.setScalar(quality.shadow); this.sun.shadow.camera.layers.set(0); this.sun.shadow.camera.layers.enable(SHADOW_LAYER); scene.add(this.sun, this.sun.target)
    this.time = 0; this.hours = DUSK; this.pose = { p: new Vector3(), l: new Vector3(), f: 40, s: 0 }; this.journeyOrbit = new Vector2(); this.orbitGoal = new Vector2()
    this.slide = { v: 0 }; this.mix = { v: 0 }; this.walk = { v: 1 }; this.focus = 0; this.look = new Quaternion(); this.exposure = 1; this.roofless = 0
    this.turn = { yaw: 0, pitch: 0, gy: 0, gp: 0, zoom: 1, gz: 1 }; this.orbit = new Spherical(26, .80, .42); this.orbitTo = new Spherical(26, .80, .42)
    this.ray = new Raycaster(); this.lit = -1; this.envAt = -1; this.dirty = { shadow: true, env: true, probe: false }; this.last = 0; this.view = 'journey'; this.dpr = 0
    this.off = subscribe(s => this.onState(s))
  }
  async load() {
    const [clouds, waves] = await Promise.all([loadImage('/textures/clouds.webp'), loadTexture('water_nor')])
    if (this.dead) return
    this.sky = new SkyDome(this.gl, clouds, this.q.env); this.scene.add(this.sky.mesh)
    const s = this.gl.getSize(new Vector2()); this.river = new River(waves, s.x, s.y, this.q.reflection); this.scene.add(this.river.mesh)
    ;[this.tower, this.city] = await Promise.all([createTower(this.q), createCity(this.q)])
    if (this.dead) return this.dispose()
    this.scene.add(this.tower.root, this.city.root); this.city.plant(this.tower.materials.at(-2)); this.relight(true)
    journey(this.time, this.camera.aspect, this.pose); this.apply(this.pose); if (this.q.post) this.post = new Post(this.gl, this.q.samples); await this.compile(this.scene)
    this.dirty.shadow = true; set({ ready: true }); this.invalidate()
  }
  /** Builds shaders for the target they will really be drawn into, so the first frame does not stall. */
  async compile(what, scene) { const gl = this.gl, old = gl.getRenderTarget(); gl.setRenderTarget(this.post?.target || null); const job = gl.compileAsync(what, this.camera, scene); gl.setRenderTarget(old); await job }
  /** Furniture, textures and light maps are requested the first time a suite is opened. */
  loadSuite() {
    this.suiteJob ||= import('./SuiteModel').then(m => m.createSuite(this.gl, this.q)).then(async s => {
      if (this.dead) return s.dispose()
      this.suite = s; s.root.visible = false; this.scene.add(s.root); s.cutaway(true); s.root.visible = true; await this.compile(s.root, this.scene); s.root.visible = false; set({ suiteReady: true }); return s
    }).catch(e => { this.suiteJob = null; set({ failed: 'suite' }); throw e })
    return this.suiteJob
  }
  // ------------------------------------------------------------ choices made in the interface
  onState(s) {
    if (s.view !== this.view) { this.view = s.view; s.view === 'suite' ? this.enter(s) : this.leave() }
    else if (s.view === 'suite' && s.room !== this.room && this.arrived) this.goto(s.room)
    this.floor = s.view === 'suite' ? this.openFloor || s.floor : s.floor; this.invalidate()
  }
  async enter({ floor }) {
    const job = this.job = {}; this.room = 0; this.arrived = false; this.openFloor = this.floor = floor
    try { await this.loadSuite() } catch { return }
    if (this.job !== job || this.dead) return
    this.suite.root.position.set(SUITE.x, floorY(floor), SUITE.z); this.suite.root.visible = true; this.suite.cutaway(true); this.tower.open(floor); this.arrived = true; this.walk.v = 1; this.inside = 0
    this.orbitTo.set(this.orbitRadius(), .82, .40); this.orbit.copy(this.orbitTo); this.lit = -1; this.dirty.probe = true
    this.tween(this.slide, 1, 2.0, 'power3.inOut'); this.tween(this.mix, 1, 2.3, 'power2.inOut')
    if (get().room) this.goto(get().room)
  }
  leave() {
    this.job = null; if (!this.arrived) return
    this.arrived = false; this.inside = 0; this.room = 0; this.suite.cutaway(true); this.fromInside = null
    this.tween(this.slide, 0, 1.5, 'power3.inOut'); this.tween(this.mix, 0, 1.6, 'power2.inOut', () => { if (this.view === 'journey') { this.suite.root.visible = false; this.tower.open(0); this.dirty.shadow = true; this.invalidate() } })
  }
  goto(room) {
    const from = this.room, a = ROOMS[from], b = ROOMS[room]; this.room = room; Object.assign(this.turn, { gy: 0, gp: 0, gz: 1 })
    const start = { p: this.camera.position.clone().sub(this.suite.root.position), q: this.camera.quaternion.clone(), f: this.camera.fov }; Object.assign(this.turn, { yaw: 0, pitch: 0, zoom: 1 })
    this.walk.v = 0
    if (!room) { this.path = null; this.fromPose = start; this.inside = 0; this.suite.cutaway(true); this.tween(this.slide, 1, 1.9, 'power3.inOut') }
    else {
      this.path = from ? route({ ...a, from: start.p }, b) : null; this.fromPose = start; this.inside = room
      if (!from) this.tween(this.slide, 0, 2.0, 'power2.inOut')
    }
    this.tween(this.walk, 1, from && room ? Math.min(3.4, 1.3 + this.path.getLength() * .16) : 2.4, 'power2.inOut', () => { if (this.inside) this.suite.cutaway(false); this.dirty.probe = this.dirty.shadow = true; this.invalidate() })
  }
  tween(o, v, d, ease, done) { gsap.to(o, { v, duration: reducedMotion.matches ? .01 : d, ease, overwrite: true, onUpdate: this.invalidate, onComplete: done }) }
  orbitRadius() { return Math.max(30, 26 / Math.min(1, this.camera.aspect * .86)) }
  // ------------------------------------------------------------ pointer
  drag(dx, dy) {
    const k = 1 / this.gl.domElement.clientHeight
    if (this.view === 'suite' && this.inside) { const z = this.camera.fov / 57; this.turn.gy += dx * k * 1.5 * z; this.turn.gp = MathUtils.clamp(this.turn.gp + dy * k * 1.3 * z, -.75, .75) }
    else if (this.view === 'suite') { this.orbitTo.theta = MathUtils.clamp(this.orbitTo.theta - dx * k * 2.6, -1.1, 1.25); this.orbitTo.phi = MathUtils.clamp(this.orbitTo.phi - dy * k * 1.8, .30, 1.25) }
    else { this.orbitGoal.x = MathUtils.clamp(this.orbitGoal.x - dx * k * 1.7, -.95, .95); this.orbitGoal.y = MathUtils.clamp(this.orbitGoal.y + dy * k * .8, -.12, .45) }
    this.invalidate()
  }
  zoom(f) {
    if (this.view !== 'suite') return
    if (this.inside) this.turn.gz = MathUtils.clamp(this.turn.gz * f, .55, 1.12); else this.orbitTo.radius = MathUtils.clamp(this.orbitTo.radius * f, 14, this.orbitRadius() * 1.35)
    this.invalidate()
  }
  /** Which floor is under the pointer, found on the façade plane. */
  pick(x, y) {
    if (this.view !== 'journey' || !isFloorView(this.time)) return 0
    this.ray.setFromCamera({ x: x * 2 - 1, y: 1 - y * 2 }, this.camera); const p = this.ray.ray.intersectPlane(this.facade ||= new Plane(new Vector3(0, 0, 1), -FRONT - 1), this.hit ||= new Vector3())
    return p && Math.abs(p.x) < HALF + 1 && p.y > floorY(1) - .4 && p.y < floorY(FLOORS + 1) ? floorAt(p.y) : 0
  }
  scroll(t) { if (Math.abs(t - this.time) > 1e-5) { this.orbitGoal.multiplyScalar(Math.max(0, 1 - Math.abs(t - this.time) * 2.4)); this.time = t; this.invalidate() } }
  // ------------------------------------------------------------ light
  relight(force) {
    const h = this.hours, open = this.arrived || this.slide.v > .001, roof = !this.inside ? this.walk.v : 1 - this.walk.v; if (!force && Math.abs(h - this.lit) < 1e-4 && Math.abs(roof - this.roofless) < .02) return
    this.lit = h; this.roofless = roof; const a = setAtmosphere(this.atmo, h); this.sky.update(a); this.haze.copy(a.horizon).lerp(a.glow, .30 * (1 - MathUtils.smoothstep(a.sunDir.y, -.05, .62)) * (a.altitude < 0 ? 1 : .6)).multiplyScalar(a.sky * .82); this.scene.fog.color.copy(this.haze); this.river.update(a, this.haze)
    this.sun.color.copy(a.sunColor); this.sun.intensity = a.sun * (open ? 1.75 - .75 * roof : 1); this.sun.castShadow = a.sun > .01; env.uLamps.value = a.lamps; env.uSunDir.value.copy(a.sunDir); env.uSunLight.value.copy(a.sunColor).multiplyScalar(a.sun)
    this.tower.lights(a.lamps); this.city.lights(a.lamps); this.dirty.shadow = true
    if (open && this.suite) { this.suite.light.update(h, a, { sky: 6.4 * (1 + .9 * roof), bounce: 7, lamps: .5 + a.lamps * 3.4 }); this.suite.lights(a.lamps, .10 + .30 * MathUtils.smoothstep(a.altitude, -4, 20)); this.dirty.probe = true }
  }
  fitShadow() {
    const cam = this.sun.shadow.camera, t = this.sun.target.position, d = this.atmo.sunDir; let r
    if (this.suite?.root.visible) { t.copy(this.suite.root.position).add(new Vector3(6.5, 1.2, -4.2)); r = 9.6 } else if (isFloorView(this.time)) { t.set(8, this.pose.l.y, 12); r = 40 } else { t.set(0, 78, 0); r = 104 }
    this.sun.position.copy(t).addScaledVector(d, 160); cam.left = cam.bottom = -r; cam.right = cam.top = r; cam.near = 20; cam.far = r < 12 ? 185 : 360; cam.updateProjectionMatrix()
    this.sun.shadow.normalBias = r < 12 ? .012 : r * .0011; this.sun.shadow.bias = -.00015; this.sun.shadow.radius = r < 12 ? 2.6 : 1.6; this.sun.target.updateMatrixWorld(); this.sun.updateMatrixWorld()
    this.tower.shadows(!(this.suite?.root.visible && this.slide.v > .02)); this.shadowFor = isFloorView(this.time) ? Math.round(this.pose.l.y / 8) : -1
  }
  // ------------------------------------------------------------ frame
  apply(o) {
    const c = this.camera, w = this.gl.domElement.clientWidth || 1, h = this.gl.domElement.clientHeight || 1; c.position.copy(o.p); if (o.q) c.quaternion.copy(o.q); else c.lookAt(o.l)
    c.fov = o.f; c.near = c.position.y > 0 && this.view === 'suite' ? .08 : .5; c.far = 6000; if (o.s) c.setViewOffset(w, h, -o.s * w, 0, w, h); else c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld()
  }
  frame(now) {
    if (!this.tower || this.dead) return
    const dt = Math.min(.05, Math.max(.001, (now - this.last) / 1000)); this.last = now; let busy = false
    const s = get(), goalHours = s.view === 'suite' ? s.hours : DUSK, k = reducedMotion.matches ? 60 : s.view === 'suite' && this.arrived && this.mix.v > .98 ? 9 : 1.7
    if (Math.abs(goalHours - this.hours) > .002) { this.hours = damp(this.hours, goalHours, k, dt); busy = true } else this.hours = goalHours
    this.relight()
    // camera
    const O = this.journeyOrbit; for (const a of ['x', 'y']) { const g = this.orbitGoal[a]; if (Math.abs(g - O[a]) > 1e-4) { O[a] = damp(O[a], g, 7, dt); busy = true } else O[a] = g }
    const J = journey(this.time, this.camera.aspect, this.pose), sph = this.sph ||= new Spherical(), off = this.offv ||= new Vector3()
    if (O.x || O.y) { off.copy(J.p).sub(J.l); sph.setFromVector3(off); sph.theta += O.x; sph.phi = MathUtils.clamp(sph.phi - O.y, .35, 1.56); J.p.setFromSpherical(sph).add(J.l); J.p.y = Math.max(J.p.y, 1.5) }
    if (this.suite?.root.visible) {
      const R = this.suite.root, z = FRONT + SLIDE * this.slide.v; if (R.position.z !== z) { R.position.z = z; this.dirty.shadow = true; busy = true } this.suite.moved()
      for (const a of ['theta', 'phi', 'radius']) { const g = this.orbitTo[a]; if (Math.abs(g - this.orbit[a]) > 1e-4) { this.orbit[a] = damp(this.orbit[a], g, 6, dt); busy = true } }
      const T = this.turn; for (const [a, g] of [['yaw', 'gy'], ['pitch', 'gp'], ['zoom', 'gz']]) if (Math.abs(T[g] - T[a]) > 1e-4) { T[a] = damp(T[a], T[g], 9, dt); busy = true }
      this.apply(this.suiteCamera(J))
    } else this.apply(J)
    if (this.camera.position.y < 1) this.camera.position.y = 1
    // emphasis on the current floor
    const want = s.view === 'suite' ? (this.inside ? 0 : .75) : isFloorView(this.time) && this.time > 4.9 && this.time < 20.9 ? 1 : 0
    if (Math.abs(want - this.focus) > .004) { this.focus = damp(this.focus, want, 6, dt); busy = true } else this.focus = want
    this.tower.focus(this.floor || s.floor, this.focus); this.tower.marker.visible = this.focus > .02 && s.view !== 'suite'
    // exposure follows the space, like an eye adjusting
    const room = this.suite?.root.visible ? (this.inside ? this.walk.v : 0) : 0, target = this.atmo.exposure * MathUtils.lerp(1, 1.3 * (ROOMS[this.inside]?.eye || 1), room); if (Math.abs(target - this.exposure) > .002) { this.exposure = damp(this.exposure, target, 5, dt); busy = true } this.gl.toneMappingExposure = this.exposure
    if (isFloorView(this.time) && this.atmo.sun > .01 && !this.suite?.root.visible && this.shadowFor !== Math.round(this.pose.l.y / 8)) this.dirty.shadow = true
    this.sky.mesh.position.copy(this.camera.position)
    const covered = s.view === 'journey' && isCovered(this.time) && !this.suite?.root.visible
    if (!covered) this.draw(now, busy)
    if (busy) this.invalidate()
  }
  suiteCamera(J) {
    const R = this.suite.root.position, o = this.sc ||= { p: new Vector3(), l: new Vector3(), q: new Quaternion(), f: 40, s: 0 }, look = this.lk ||= new Vector3(), w = this.walk.v, cut = this.cq ||= new Quaternion(), T = this.turn
    if (this.inside) {
      const b = ROOMS[this.inside], base = this.lookAt(b.from, b.to, this.bq ||= new Quaternion()); this.path ? this.path.getPointAt(w, o.p) : o.p.lerpVectors(this.fromPose.p, b.from, w)
      o.q.copy(this.fromPose.q).slerp(base, MathUtils.smoothstep(w, .05, .95)); o.f = MathUtils.lerp(this.fromPose.f, this.portrait(b.fov), w) * T.zoom
      if (w > .5) { const yaw = (this.yq ||= new Quaternion()).setFromAxisAngle(UP, T.yaw), pitch = (this.pq ||= new Quaternion()).setFromAxisAngle(RIGHT, T.pitch); o.q.premultiply(yaw).multiply(pitch) }
      o.p.add(R); o.s = 0; return o
    }
    o.p.setFromSpherical(this.orbit); look.copy(cutawayTarget(this.openFloor)); o.p.add(look); look.y -= this.camera.aspect < 1 ? 1.5 : 2.6; this.lookAt(o.p, look, cut); o.q.copy(cut); o.f = 38; o.s = 0
    if (w < 1 && this.fromPose) { o.p.lerpVectors(off2.copy(this.fromPose.p).add(R), o.p, w); o.q.copy(this.fromPose.q).slerp(cut, w); o.f = MathUtils.lerp(this.fromPose.f, 38, w) }
    const m = this.mix.v; if (m < 1) { this.lookAt(J.p, J.l, this.jq ||= new Quaternion()); o.p.lerpVectors(J.p, o.p, m); o.q.copy(this.jq).slerp(cut, m); o.f = MathUtils.lerp(J.f, o.f, m) }
    return o
  }
  portrait(f) { return this.camera.aspect < 1 ? Math.min(84, f * 1.24) : f }
  lookAt(p, l, q) { return q.setFromRotationMatrix(M.lookAt(p, l, UP)) }
  draw(now, busy) {
    const suite = this.suite?.root.visible, gl = this.gl
    if (Math.abs(this.hours - this.envAt) > (busy ? .12 : .0005) && (!busy || now - (this.envTime || 0) > 140)) { this.sky.environment(this.scene); this.envAt = this.hours; this.envTime = now } else if (Math.abs(this.hours - this.envAt) > .0005) this.invalidate()
    if (this.dirty.shadow) { this.fitShadow(); gl.shadowMap.needsUpdate = true; this.dirty.shadow = false }
    if (suite && this.dirty.probe && (!busy || now - (this.probeTime || 0) > 420)) { this.suite.reflect(this.scene, [this.tower.root, this.city.root, this.river.mesh]); this.dirty.probe = !busy ? false : this.dirty.probe; this.probeTime = now }
    // crisp when still, lighter while moving
    const wantDpr = busy ? this.moving ?? Math.min(devicePixelRatio, this.q.moving) : Math.min(devicePixelRatio, this.q.still)
    if (wantDpr !== this.dpr) { this.dpr = wantDpr; gl.setPixelRatio(wantDpr) }
    if (this.post) this.post.render(this.scene, this.camera); else gl.render(this.scene, this.camera)
    if (busy) this.adapt(now); else this.samples = null
  }
  /** Lowers or restores resolution from measured frame time. */
  adapt(now) {
    const S = this.samples ||= { n: 0, t: now }; if (++S.n < 24) return
    const ms = (now - S.t) / S.n; this.samples = null; this.frameMs = ms; const top = Math.min(devicePixelRatio, this.q.moving), cur = this.moving ?? top
    if (ms > 21) this.moving = Math.max(this.q.floor, cur - .15); else if (ms < 13 && cur < top) this.moving = Math.min(top, cur + .1)
  }
  resize(w, h) { this.river?.resize(w, h); this.dpr = 0; if (this.arrived && !this.inside) this.orbitTo.radius = this.orbitRadius(); this.invalidate() }
  dispose() { this.dead = true; this.off(); gsap.killTweensOf([this.slide, this.mix, this.walk]); for (const o of [this.tower, this.city, this.suite, this.river, this.sky, this.post]) o?.dispose?.(); this.sun.shadow.dispose() }
}
const M = new Matrix4(), UP = new Vector3(0, 1, 0), RIGHT = new Vector3(1, 0, 0), off2 = new Vector3()
