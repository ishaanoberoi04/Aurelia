import { BufferGeometry, Group, InstancedBufferAttribute, InstancedMesh, Mesh, MeshStandardMaterial, Object3D } from 'three'
import { loadModel, loadTexture } from '../utils/loaders'
import { createMaterial, extend } from '../materials/library'
import { REFLECT_LAYER } from './dimensions'

const NIGHT = { pale: .55, copper: .5, city: .42, quay: .22, bronze: .3, ground: .02 }
export async function createCity(quality) {
  const scene = await loadModel('city'), root = new Group(), mats = []
  const meshes = []; scene.traverse(o => { if (o.isMesh) meshes.push(o) })
  await Promise.all(meshes.map(async o => {
    const name = o.material.name.split('.')[0]
    const m = name === 'city' ? await cityMaterial() : await createMaterial(name, { night: NIGHT[name] || 0, facade: name === 'pale' })
    o.updateWorldMatrix(true, false); const g = o.geometry.clone().applyMatrix4(o.matrixWorld), mesh = new Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.layers.enable(REFLECT_LAYER); mats.push(m); root.add(mesh)
  }))
  // Lime trees along both embankments share the terrace-tree geometry.
  const trees = await loadModel('foliage'), line = [], d = new Object3D()
  const add = (ax, az, bx, bz, step) => { const L = Math.hypot(bx - ax, bz - az), n = Math.floor(L / step); for (let i = 0; i < n; i++) { const t = (i + .5) / n, j = Math.sin(i * 91.7) * 3; line.push([ax + (bx - ax) * t + j, az + (bz - az) * t, 2.3 + Math.sin(i * 37.1) * .5, i]) } }
  const s = quality.foliage < 1 ? 20 : 11
  add(-1150, -462, -640, -362, s); add(-600, -345, 420, -326, s); add(430, -324, 900, -214, s); add(900, -212, 1450, 80, s); add(-1250, 545, 1250, 530, s * 1.4)
  return { root, materials: mats, plant(leaf) {
    trees.children.find(n => n.name === 'tree0')?.traverse(o => {
      if (!o.isMesh || !o.material.name.startsWith('leaf')) return
      const m = new InstancedMesh(new BufferGeometry().copy(o.geometry).setAttribute('level', new InstancedBufferAttribute(new Uint8Array(line.length * 4), 4)), leaf, line.length); line.forEach(([x, z, k, i], q) => { d.position.set(x, .3, z); d.rotation.y = i * 2.4; d.scale.setScalar(k); d.updateMatrix(); m.setMatrixAt(q, d.matrix) }); m.frustumCulled = false; m.renderOrder = 1; root.add(m)
    })
  }, lights(l) { for (const m of mats) if (m.userData.glow) m.emissiveIntensity = m.userData.glow * l }, dispose() { root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose() } }) } }
}
async function cityMaterial() {
  const [map, normalMap, arm] = await Promise.all([loadTexture('city_map', true), loadTexture('city_nor'), loadTexture('city_arm')])
  return extend(new MeshStandardMaterial({ map, normalMap, roughnessMap: arm }), { night: NIGHT.city, city: true })
}
