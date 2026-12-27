import { BatchedMesh, BoxGeometry, Color, DoubleSide, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D } from 'three'
import { loadJSON, loadModel, loadTexture } from '../utils/loaders'
import { createMaterial, extend } from '../materials/library'
import { BASE, FLOORS, FLOOR_HEIGHT, FRONT, HALF, ROOF, SUITE, floorY, moduleOf } from './dimensions'

// Surfaces that sit inside lit rooms, or directly under façade lighting, and how strongly they glow after sunset.
const ROOM = new Set(['walnut', 'room_wall', 'room_ceiling', 'linen', 'boucle', 'herringbone', 'curtain', 'plaster', 'leather', 'travertine'])
const NIGHT = { walnut: .95, room_wall: 1.25, room_ceiling: 1.0, linen: 1.0, boucle: .8, herringbone: .8, curtain: 1.15, plaster: .85, paving: .30, travertine: .3, leather: .6, brass: .5, stone: .62, concrete: .62, quay: .40, grass: .9, pool: .5, deck: .3, soil: .3 }
const DIM = new Color('#5d6470'), FULL = new Color('#ffffff'), HIDDEN = new Matrix4().makeScale(0, 0, 0)

export async function createTower(quality) {
  const [scene, plants, planting, ao, leaves] = await Promise.all([loadModel('tower'), loadModel('foliage'), loadJSON('/models/planting.json'), loadTexture('ao'), loadTexture('leaves', true)])
  ao.channel = 1
  const root = new Group(), placed = [['podium', 0, 0], ['island', 0, 0], ['roof', ROOF, FLOORS + 1]]
  for (let n = 1; n <= FLOORS; n++) placed.push(['bay', floorY(n), n], [moduleOf(n), floorY(n), n])

  // One BatchedMesh per material: 262k triangles over fifty floors in about thirty draw calls.
  const parts = new Map(), m4 = new Matrix4()
  for (const node of scene.children) node.traverse(o => { if (o.isMesh) { const k = o.material.name.split('.')[0]; if (!parts.has(k)) parts.set(k, []); o.updateWorldMatrix(true, false); parts.get(k).push([node.name, o]) } })
  const batches = [], byFloor = Array.from({ length: FLOORS + 2 }, () => []), bay = Array.from({ length: FLOORS + 2 }, () => [])
  await Promise.all([...parts].map(async ([name, list]) => {
    const mat = await createMaterial(name, { night: NIGHT[name] || 0, room: ROOM.has(name), facade: name === 'stone' || name === 'concrete' || name === 'quay' || name === 'grass' }); if (!mat.transparent && !name.startsWith('glow')) { mat.aoMap = ao; mat.aoMapIntensity = 1 }
    let v = 0, i = 0, count = 0; for (const [mod, o] of list) { v += o.geometry.attributes.position.count; i += o.geometry.index.count; count += placed.filter(p => p[0] === mod).length }
    const b = new BatchedMesh(count, v, i, mat); b.name = name; b.sortObjects = mat.transparent; b.perObjectFrustumCulled = true
    for (const [mod, o] of list) {
      const g = o.geometry; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'uv1'].includes(k)) g.deleteAttribute(k)
      const id = b.addGeometry(g)
      for (const [m, y, n] of placed) if (m === mod) { const q = b.addInstance(id); b.setMatrixAt(q, m4.makeTranslation(0, y, 0).multiply(o.matrixWorld)); b.setColorAt(q, FULL); byFloor[n].push([b, q]); if (m === 'bay') bay[n].push([b, q]) }
      g.dispose()
    }
    b.castShadow = !mat.transparent && !name.startsWith('glow') && !['grass', 'soil'].includes(name); b.receiveShadow = !mat.transparent; b.renderOrder = mat.transparent ? 3 : 0
    batches.push(b); root.add(b)
  }))

  // Planting
  const lists = {}, d = new Object3D(), leafFloor = Array.from({ length: FLOORS + 2 }, () => []), bayLeaf = Array.from({ length: FLOORS + 2 }, () => [])
  for (const [mod, y, n] of placed) (planting[mod] || []).forEach(([kind, px, py, pz, s, r], i) => {
    if (quality.foliage < 1 && !kind.startsWith('tree') && (i * 7) % 10 >= quality.foliage * 10) return
    ;(lists[kind] ||= []).push([px, y + py, pz, s, r, n, mod === 'bay'])
  })
  const leafMat = extend(new MeshStandardMaterial({ map: leaves, alphaTest: .42, side: DoubleSide, roughness: .72, color: '#c9cdb2', envMapIntensity: 1.1 }), { leaf: true, night: 1.15, uplight: true }); leafMat.name = 'leaf'
  const barkMat = extend(new MeshStandardMaterial({ color: '#6a5a48', roughness: .95 }), { night: .8, uplight: true })
  for (const node of plants.children) node.traverse(o => {
    if (!o.isMesh) return
    const L = lists[node.name]; if (!L) return; const leaf = o.material.name.startsWith('leaf'), mesh = new InstancedMesh(o.geometry, leaf ? leafMat : barkMat, L.length), tint = new Color(); o.updateWorldMatrix(true, false)
    L.forEach(([x, y, z, s, r, n, inBay], i) => {
      d.position.set(x, y, z); d.rotation.set(0, r, 0); d.scale.setScalar(s); d.updateMatrix(); mesh.setMatrixAt(i, m4.copy(d.matrix).multiply(o.matrixWorld))
      const v = .82 + ((i * 37) % 23) / 60; tint.setRGB(v * (.94 + ((i * 13) % 7) / 50), v, v * .92); mesh.setColorAt(i, tint); leafFloor[n].push([mesh, i, tint.clone()]); if (inBay) bayLeaf[n].push([mesh, i, mesh.matrixWorld.clone(), m4.clone()])
    })
    mesh.instanceMatrix.setUsage(DynamicDrawUsage); mesh.castShadow = leaf; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.renderOrder = 1; root.add(mesh)
  })

  // Floor marker: a slim warm-gold frame around the slab edges of the chosen floor.
  const marker = new Group(), gold = new MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0, toneMapped: false, depthWrite: false })
  const bar = (x0, y0, z0, x1, y1, z1) => { const g = new Mesh(new BoxGeometry(Math.max(.06, x1 - x0), Math.max(.06, y1 - y0), Math.max(.06, z1 - z0)), gold); g.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); marker.add(g) }
  for (const y of [-.2, SUITE.height + .22]) { bar(SUITE.x - .16, y, FRONT + 2.24, HALF + .1, y, FRONT + 2.24); bar(HALF + .1, y, FRONT - 10.6, HALF + .1, y, FRONT + 2.24); bar(SUITE.x - .16, y, FRONT + .1, SUITE.x - .16, y, FRONT + 2.24); bar(-HALF - .1, y, FRONT + .1, SUITE.x - .16, y, FRONT + .1) }
  for (const [x, z] of [[SUITE.x - .16, FRONT + 2.24], [HALF + .1, FRONT + 2.24]]) bar(x, -.2, z, x, SUITE.height + .22, z)
  marker.visible = false; root.add(marker)

  // Lines the opening that is left when a suite slides out.
  const lining = new Group(), dark = new MeshStandardMaterial({ color: '#6f6558', roughness: 1, side: DoubleSide }); lining.visible = false; root.add(lining)
  const panel = (w, h, x, y, z, ry, rx = 0) => { const p = new Mesh(new BoxGeometry(w, h, .04), dark); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); p.receiveShadow = true; lining.add(p) }
  panel(13, 2.9, SUITE.x + 6.5, 1.4, FRONT - 10.6, 0); panel(10.6, 2.9, SUITE.x - .02, 1.4, FRONT - 5.3, Math.PI / 2); panel(13, 10.6, SUITE.x + 6.5, -.38, FRONT - 5.3, 0, Math.PI / 2)

  const state = { open: 0, dim: 0, floor: 0 }, c = new Color()
  return {
    root, batches, marker,
    materials: [...batches.map(b => b.material), leafMat, barkMat],
    /** Emphasis on one floor; strength 0 returns the tower to normal. */
    focus(floor, strength) {
      const s = Math.round(strength * 24) / 24; if (state.floor === floor && state.dim === s) return
      state.floor = floor; state.dim = s; marker.visible = s > 0; marker.position.y = floorY(floor); gold.opacity = s * .95
      const near = c.copy(FULL).lerp(DIM, s * .38).clone()
      for (let n = 0; n <= FLOORS + 1; n++) {
        const t = n === floor ? FULL : near
        for (const [b, i] of byFloor[n]) b.setColorAt(i, t)
        for (const [m, i, own] of leafFloor[n]) { m.setColorAt(i, c.copy(own).multiply(t)); m.instanceColor.needsUpdate = true }
      }
    },
    /** Removes the façade stand-in for the floor whose real suite is being shown. */
    open(floor) {
      if (state.open === floor) return
      for (const [f, on] of [[state.open, true], [floor, false]]) if (f) { for (const [b, i] of bay[f]) b.setVisibleAt(i, on); for (const [m, i, , mat] of bayLeaf[f]) { m.setMatrixAt(i, on ? mat : HIDDEN); m.instanceMatrix.needsUpdate = true } }
      state.open = floor; lining.visible = !!floor; if (floor) lining.position.y = floorY(floor)
    },
    lights(lamps) { for (const b of batches) if (b.material.userData.glow) b.material.emissiveIntensity = b.material.userData.glow * lamps },
    shadows(on) { root.traverse(o => { if (o.isInstancedMesh || o.isBatchedMesh) { o.userData.cast ??= o.castShadow; o.castShadow = on && o.userData.cast } }) },
    dispose() { root.traverse(o => { if (o.isMesh) { o.geometry?.dispose(); [].concat(o.material).forEach(m => m.dispose()); if (o.isInstancedMesh || o.isBatchedMesh) o.dispose() } }) },
  }
}
export const floorAt = y => Math.min(FLOORS, Math.max(1, 1 + Math.floor((y - BASE + .35) / FLOOR_HEIGHT)))
