import { CubeCamera, DoubleSide, Group, HalfFloatType, Mesh, MeshBasicMaterial, MeshStandardMaterial, PMREMGenerator, WebGLCubeRenderTarget } from 'three'
import { loadModel, loadTexture } from '../utils/loaders'
import { createMaterial, env, extend } from '../materials/library'
import { createLightMapper } from './LightMapper'
import { SHADOW_LAYER } from './dimensions'

const PLANTS = { plant_pachira_aquatica_01_leaves: 'pachira', plant_shrub_04: 'shrub', plant_calathea_orbifolia_01: 'calathea', plant_fern_02: 'fern' }
/** The furnished suite. Loaded only when a guest opens a floor. */
export async function createSuite(renderer, quality) {
  const [scene, light] = await Promise.all([loadModel('suite'), createLightMapper(renderer, quality.lightmap)])
  const root = new Group(), groups = {}, glow = [], lit = [], cache = new Map(), parts = []; let capMat
  for (const node of scene.children) { groups[node.name] = new Group(); groups[node.name].name = node.name; root.add(groups[node.name]); node.traverse(o => { if (o.isMesh) parts.push([node.name, o]) }) }
  const make = (part, name) => {
    const key = part === 'caps' || part === 'proxy' ? part : name
    if (!cache.has(key)) cache.set(key, (async () => {
      if (part === 'caps') return capMat = new MeshStandardMaterial({ color: '#cbb79b', emissive: '#d9c3a2', roughness: 1, envMapIntensity: .12 }) // the cut through the walls
      if (part === 'proxy') return new MeshBasicMaterial()
      if (name.startsWith('plant')) { const t = PLANTS[name]; return extend(new MeshStandardMaterial({ map: t ? await loadTexture(`${t}_map`, true) : null, color: t ? '#ffffff' : '#5d4c3b', roughness: .62, side: DoubleSide, envMapIntensity: 1 }), { night: .12 }) }
      const m = await createMaterial(name, { suite: true }); if (m.userData.glow) glow.push(m)
      if (!name.startsWith('glass')) { m.lightMap = light.texture; m.lightMapIntensity = 1 } lit.push(m); return m
    })())
    return cache.get(key)
  }
  await Promise.all(parts.map(async ([part, o]) => {
    const name = o.material.name.split('.')[0], m = await make(part, name), mesh = new Mesh(o.geometry, m); o.updateWorldMatrix(true, false); mesh.applyMatrix4(o.matrixWorld); mesh.name = name
    const clear = name.startsWith('glass'); mesh.castShadow = !clear && !name.startsWith('glow_c') && part !== 'caps'; mesh.receiveShadow = !clear; if (clear) mesh.renderOrder = 4
    if (part === 'proxy') mesh.layers.set(SHADOW_LAYER)          // seen by the sun only: keeps the ceiling's shade when the roof is lifted off
    groups[part].add(mesh)
  }))
  const target = new WebGLCubeRenderTarget(quality.probe, { type: HalfFloatType, generateMipmaps: false }), probe = new CubeCamera(.1, 4000, target), pmrem = new PMREMGenerator(renderer); let filtered = null
  probe.position.set(4.4, 1.35, -4.9)
  return {
    root, groups, light, parts: lit,
    /** cutaway: ceiling lifted off, cut faces capped */
    cutaway(on) { groups.ceiling.visible = !on; groups.caps.visible = on },
    lights(l, day) { if (capMat) capMat.emissiveIntensity = day; for (const m of glow) m.emissiveIntensity = m.userData.glow * (.06 + .94 * l) },
    /** Captures reflections from the middle of the suite. */
    reflect(world, hide) {
      const shown = hide.map(o => o.visible); hide.forEach(o => { o.visible = false }); const { ceiling, caps, glass, plants } = groups, c = [ceiling.visible, caps.visible]; ceiling.visible = true; caps.visible = glass.visible = plants.visible = false
      root.add(probe); root.updateMatrixWorld(true); env.uSuite.value.setFromMatrixPosition(root.matrixWorld); env.uProbe.value.copy(probe.position)
      const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; probe.update(renderer, world); renderer.shadowMap.autoUpdate = auto; root.remove(probe)
      const old = filtered; filtered = pmrem.fromCubemap(target.texture); for (const m of lit) { m.envMap = filtered.texture; m.envMapIntensity = 1 } old?.dispose()
      hide.forEach((o, i) => { o.visible = shown[i] }); [ceiling.visible, caps.visible] = c; glass.visible = plants.visible = true
    },
    moved() { root.updateMatrixWorld(true); env.uSuite.value.setFromMatrixPosition(root.matrixWorld) },
    dispose() { root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose() } }); light.dispose(); target.dispose(); filtered?.dispose(); pmrem.dispose() },
  }
}
