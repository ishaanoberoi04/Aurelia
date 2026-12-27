import { Box3, BoxGeometry, BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Frustum, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, Vector3 } from 'three'
import { loadJSON, loadModel, loadTexture } from '../utils/loaders'
import { createMaterial, env, extend } from '../materials/library'
import { BASE, FLOORS, FLOOR_HEIGHT, FRONT, HALF, HEIGHT, REFLECT_LAYER, ROOF, floorY, moduleOf } from './dimensions'
import { LAYOUTS, kindOf } from './layouts'

// Surfaces that sit inside lit rooms, or directly under façade lighting, and how strongly they glow after sunset.
const ROOM = new Set(['walnut', 'room_wall', 'room_ceiling', 'linen', 'boucle', 'herringbone', 'curtain', 'plaster', 'leather', 'travertine'])
const NIGHT = { walnut: .95, room_wall: 1.25, room_ceiling: 1.0, linen: 1.0, boucle: .8, herringbone: .8, curtain: 1.15, plaster: .85, paving: .30, travertine: .3, leather: .6, brass: .5, stone: .62, concrete: .62, quay: .40, grass: .9, pool: .5, deck: .3, soil: .3 }
const HIDDEN = new Matrix4().makeScale(0, 0, 0)
// Outer skin first: it hides most of the rooms behind it before they are shaded.
const SKIN = new Set(['stone', 'concrete', 'bronze', 'paving', 'travertine'])
// What the river needs to show of the tower. Fine detail is lost in the waves anyway.
const MIRRORED = new Set(['stone', 'concrete', 'glow_led', 'glow_lamp', 'glow_shade', 'room_wall', 'room_ceiling', 'walnut', 'curtain', 'plaster', 'quay'])
const LEVELS = FLOORS + 2 // ground, fifty floors, roof

// Guest bays that stand in for the furnished layouts: a left and a corner half, or the whole penthouse front.
const bays = n => kindOf(n) === 'penthouse' ? ['crown'] : ['bayl', 'bayr'], isBay = m => m === 'crown' || m.startsWith('bay')
// A room only takes the left half; the corner stays closed.
const opens = (n, m) => isBay(m) && (kindOf(n) !== 'room' || m === 'bayl')

/** Reorders a plant's triangles so that whole leaves come in random order; the first part of the list is then a lighter version of the same plant. */
function shuffleLeaves(g) {
  const X = g.index.array, up = Int32Array.from({ length: g.attributes.position.count }, (_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }, leaves = new Map(), out = new X.constructor(X.length); let o = 0
  for (let i = 0; i < X.length; i += 3) { up[find(X[i + 1])] = find(X[i]); up[find(X[i + 2])] = find(X[i]) }
  for (let i = 0; i < X.length; i += 3) { const k = find(X[i]); leaves.has(k) ? leaves.get(k).push(i) : leaves.set(k, [i]) }
  const order = [...leaves.values()].map((l, i) => [(i * .6180339887) % 1, l]).sort((a, b) => a[0] - b[0]); for (const [, l] of order) for (const i of l) { out[o++] = X[i]; out[o++] = X[i + 1]; out[o++] = X[i + 2] }
  return new BufferAttribute(out, 1)
}
export async function createTower(quality) {
  const [scene, plants, planting, ao, leaves] = await Promise.all([loadModel('tower'), loadModel('foliage'), loadJSON('/models/planting.json'), loadTexture('ao'), loadTexture('leaves', true)])
  ao.channel = 1
  const root = new Group(), placed = [['podium', 0, 0], ['island', 0, 0], ['roof', ROOF, FLOORS + 1]]
  for (let n = 1; n <= FLOORS; n++) for (const mod of [...bays(n), moduleOf(n)]) placed.push([mod, floorY(n), n])

  // One mesh per material for the whole building, its triangles sorted by floor. A camera draws the single run of floors it can see.
  const parts = new Map(), m4 = new Matrix4(), frustum = new Frustum(), box = new Box3(), seen = new Map(), size = quality.foliage
  for (const node of scene.children) node.traverse(o => { if (o.isMesh) { const k = o.material.name.split('.')[0]; if (!parts.has(k)) parts.set(k, []); o.updateWorldMatrix(true, false); parts.get(k).push([node.name, o]) } })
  const levels = Array.from({ length: LEVELS }, (_, n) => n === 0 ? new Box3(new Vector3(-80, -8, -60), new Vector3(80, 16, 60)) : new Box3(new Vector3(-36, floorY(n) - 3, -28), new Vector3(36, floorY(n) + (n > FLOORS ? 14 : 5), 28)))
  /** First and last visible level for a camera, worked out once per camera position. */
  const range = camera => {
    let r = seen.get(camera); if (!r) seen.set(camera, r = { key: new Matrix4(), lo: 0, hi: LEVELS - 1 })
    m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); if (r.key.equals(m4)) return r
    r.key.copy(m4); frustum.setFromProjectionMatrix(m4); r.lo = LEVELS; r.hi = -1
    for (let n = 0; n < LEVELS; n++) if (frustum.intersectsBox(box.copy(levels[n]))) { r.lo = Math.min(r.lo, n); r.hi = n }
    return r
  }
  const batches = [], bay = Array.from({ length: LEVELS }, () => [])
  await Promise.all([...parts].map(async ([name, list]) => {
    const mat = await createMaterial(name, { night: NIGHT[name] || 0, room: ROOM.has(name), facade: name === 'stone' || name === 'concrete' || name === 'quay' || name === 'grass', levels: true }); if (!mat.transparent && !name.startsWith('glow')) { mat.aoMap = ao; mat.aoMapIntensity = 1 }
    const jobs = []; for (const [mod, y, n] of placed) for (const [m, o] of list) if (m === mod) jobs.push([n, y, mod, o.geometry])
    jobs.sort((a, b) => a[0] - b[0]); let v = 0, i = 0; for (const [, , , g] of jobs) { v += g.attributes.position.count; i += g.index.count }
    const pos = new Float32Array(v * 3), nor = new Int8Array(v * 4), uv = new Float32Array(v * 2), uv1 = new Uint16Array(v * 2), lvl = new Uint8Array(v * 4), index = new Uint32Array(i), starts = new Uint32Array(LEVELS + 1); let V = 0, I = 0, at = 0
    for (const [n, y, mod, g] of jobs) {
      while (at <= n) starts[at++] = I
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, W = g.attributes.uv1, X = g.index
      for (let k = 0, c = P.count; k < c; k++) {
        const q = V + k; pos[q * 3] = P.getX(k); pos[q * 3 + 1] = P.getY(k) + y; pos[q * 3 + 2] = P.getZ(k); nor[q * 4] = N.getX(k) * 127; nor[q * 4 + 1] = N.getY(k) * 127; nor[q * 4 + 2] = N.getZ(k) * 127
        if (U) { uv[q * 2] = U.getX(k); uv[q * 2 + 1] = U.getY(k) } if (W) { uv1[q * 2] = W.getX(k) * 65535; uv1[q * 2 + 1] = W.getY(k) * 65535 } lvl[q * 4] = n
      }
      for (let k = 0; k < X.count; k++) index[I + k] = X.getX(k) + V
      if (opens(n, mod)) bay[n].push([null, I, X.count, name]); V += P.count; I += X.count
    }
    while (at <= LEVELS) starts[at++] = I
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 4, true)); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setAttribute('uv1', new BufferAttribute(uv1, 2, true)); g.setAttribute('level', new BufferAttribute(lvl, 4)); g.setIndex(new BufferAttribute(index, 1))
    const mesh = new Mesh(g, mat), pick = camera => { const { lo, hi } = range(camera); g.setDrawRange(starts[Math.min(lo, LEVELS)], hi < lo ? 0 : starts[hi + 1] - starts[lo]) }
    mesh.name = name; mesh.frustumCulled = false; mesh.onBeforeRender = (r, sc, camera) => pick(camera); mesh.onBeforeShadow = (r, o, camera, shadowCamera) => pick(shadowCamera)
    mesh.castShadow = !mat.transparent && !name.startsWith('glow') && !['grass', 'soil'].includes(name); mesh.receiveShadow = !mat.transparent; mesh.renderOrder = mat.transparent ? 3 : SKIN.has(name) ? -2 : -1; if (MIRRORED.has(name)) mesh.layers.enable(REFLECT_LAYER)
    for (const L of bay) for (const q of L) if (!q[0] && q[3] === name) { q[0] = g.index; q[3] = index.slice(q[1], q[1] + q[2]) }
    batches.push(mesh); root.add(mesh)
  }))
  scene.traverse(o => o.geometry?.dispose())

  // Planting, in blocks of ten floors so that only the blocks in view are drawn.
  const lists = {}, d = new Object3D(), bayLeaf = Array.from({ length: LEVELS }, () => []), block = n => n === 0 || n > FLOORS ? n : 1 + Math.floor((n - 1) / 10) * 10
  for (const [mod, y, n] of placed) (planting[mod] || []).forEach(([kind, px, py, pz, s, r], i) => {
    if (size < 1 && !kind.startsWith('tree') && (i * 7) % 10 >= size * 10) return
    ;((lists[kind] ||= {})[block(n)] ||= []).push([px, y + py, pz, s, r, n, opens(n, mod)])
  })
  const leafMat = extend(new MeshStandardMaterial({ map: leaves, alphaTest: .42, side: DoubleSide, roughness: .72, color: '#c9cdb2', envMapIntensity: 1.1 }), { leaf: true, night: 1.15, uplight: true, levels: true }); leafMat.name = 'leaf'; leafMat.alphaToCoverage = quality.post
  const barkMat = extend(new MeshStandardMaterial({ color: '#6a5a48', roughness: .95 }), { night: .8, uplight: true, levels: true })
  for (const node of plants.children) node.traverse(o => {
    if (!o.isMesh || !lists[node.name]) return
    const leaf = o.material.name.startsWith('leaf'), tint = new Color(), index = leaf ? shuffleLeaves(o.geometry) : o.geometry.index, all = index.count; o.updateWorldMatrix(true, false)
    for (const [group, L] of Object.entries(lists[node.name])) {
      const g = new BufferGeometry().copy(o.geometry), level = new Uint8Array(L.length * 4), mesh = new InstancedMesh(g, leaf ? leafMat : barkMat, L.length)
      L.forEach(([x, y, z, s, r, n, inBay], i) => {
        d.position.set(x, y, z); d.rotation.set(0, r, 0); d.scale.setScalar(s); d.updateMatrix(); mesh.setMatrixAt(i, m4.copy(d.matrix).multiply(o.matrixWorld)); level[i * 4] = n
        const v = .82 + ((i * 37) % 23) / 60; tint.setRGB(v * (.94 + ((i * 13) % 7) / 50), v, v * .92); mesh.setColorAt(i, tint); if (inBay) bayLeaf[n].push([mesh, i, m4.clone()])
      })
      g.setIndex(index); g.setAttribute('level', new InstancedBufferAttribute(level, 4)); mesh.computeBoundingSphere()
      // Far away, three in five leaves still read as a full crown.
      if (leaf) mesh.onBeforeRender = (r, sc, camera) => { const far = camera.matrixWorld.elements[12] ** 2 + camera.matrixWorld.elements[14] ** 2 > 130 ** 2; g.setDrawRange(0, far ? Math.ceil(all * .62 / 3) * 3 : Infinity) }
      mesh.instanceMatrix.setUsage(DynamicDrawUsage); mesh.castShadow = leaf; mesh.receiveShadow = true; mesh.renderOrder = 0
      if (group === '0' && node.name.startsWith('tree')) mesh.layers.enable(REFLECT_LAYER); root.add(mesh)
    }
  })

  // Floor marker: a slim warm-gold frame around the slab edges of the chosen floor, closed around the part that opens. One per layout.
  const marker = new Group(), gold = new MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0, toneMapped: false, depthWrite: false }), frames = {}
  // Lines the opening that is left when the rooms slide out.
  const lining = new Group(), dark = new MeshStandardMaterial({ color: '#6f6558', roughness: 1, side: DoubleSide }), hollows = {}; lining.visible = false; root.add(lining)
  for (const [kind, { x, width }] of Object.entries(LAYOUTS)) {
    const f = frames[kind] = new Group(), h = hollows[kind] = new Group(), l = x - .16, top = HEIGHT + .22, edge = Math.min(x + width, HALF + .1); marker.add(f); lining.add(h)
    const bar = (x0, y0, z0, x1, y1, z1) => { const g = new Mesh(new BoxGeometry(Math.max(.06, x1 - x0), Math.max(.06, y1 - y0), Math.max(.06, z1 - z0)), gold); g.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); f.add(g) }
    for (const y of [-.2, top]) { bar(l, y, FRONT + 2.24, HALF + .1, y, FRONT + 2.24); bar(HALF + .1, y, FRONT - 10.6, HALF + .1, y, FRONT + 2.24); bar(l, y, FRONT + .1, l, y, FRONT + 2.24); bar(-HALF - .1, y, FRONT + .1, l, y, FRONT + .1) }
    for (const e of [l, edge < HALF ? edge : HALF + .1]) bar(e, -.2, FRONT + 2.24, e, top, FRONT + 2.24)
    const panel = (w, d, px, y, z, ry, rx = 0) => { const p = new Mesh(new BoxGeometry(w, d, .04), dark); p.position.set(px, y, z); p.rotation.set(rx, ry, 0); p.receiveShadow = true; h.add(p) }
    panel(width, 2.9, x + width / 2, 1.4, FRONT - 10.6, 0); panel(10.6, 2.9, x - .02, 1.4, FRONT - 5.3, Math.PI / 2); panel(width, 10.6, x + width / 2, -.38, FRONT - 5.3, 0, Math.PI / 2)
  }
  marker.visible = false; root.add(marker)

  const state = { open: 0 }
  return {
    root, batches, marker,
    materials: [...batches.map(b => b.material), leafMat, barkMat],
    /** Emphasis on one floor; strength 0 returns the tower to normal. */
    focus(floor, strength) {
      env.uFocus.value.set(floor, strength); marker.visible = strength > 0; marker.position.y = floorY(floor); for (const k in frames) frames[k].visible = k === kindOf(floor); gold.opacity = strength * .95
    },
    /** Removes the façade stand-in for the floor whose real suite is being shown. */
    open(floor) {
      if (state.open === floor) return
      for (const [f, on] of [[state.open, true], [floor, false]]) if (f) {
        for (const [index, start, count, own] of bay[f]) { if (on) index.array.set(own, start); else index.array.fill(0, start, start + count); index.addUpdateRange(start, count); index.needsUpdate = true }
        for (const [m, i, mat] of bayLeaf[f]) { m.setMatrixAt(i, on ? mat : HIDDEN); m.instanceMatrix.needsUpdate = true }
      }
      state.open = floor; lining.visible = !!floor; if (floor) { lining.position.y = floorY(floor); for (const k in hollows) hollows[k].visible = k === kindOf(floor) }
    },
    lights(lamps) { for (const b of batches) if (b.material.userData.glow) b.material.emissiveIntensity = b.material.userData.glow * lamps },
    shadows(on) { root.traverse(o => { if (o.isMesh) { o.userData.cast ??= o.castShadow; o.castShadow = on && o.userData.cast } }) },
    dispose() { root.traverse(o => { if (o.isMesh) { o.geometry?.dispose(); [].concat(o.material).forEach(m => m.dispose()); if (o.isInstancedMesh) o.dispose() } }) },
  }
}
export const floorAt = y => Math.min(FLOORS, Math.max(1, 1 + Math.floor((y - BASE + .35) / FLOOR_HEIGHT)))
