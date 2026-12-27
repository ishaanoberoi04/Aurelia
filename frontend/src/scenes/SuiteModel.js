import { CubeCamera, DoubleSide, Group, HalfFloatType, Mesh, MeshBasicMaterial, MeshStandardMaterial, NoToneMapping, PMREMGenerator, Vector3, WebGLCubeRenderTarget } from 'three'
import { loadModel, loadTexture } from '../utils/loaders'
import { createMaterial, env, extend } from '../materials/library'
import { createLightMapper } from './LightMapper'
import { SHADOW_LAYER } from './dimensions'
import { LAYOUTS } from './layouts'

const PLANTS = { plant_pachira_aquatica_01_leaves: 'pachira', plant_shrub_04: 'shrub', plant_calathea_orbifolia_01: 'calathea', plant_fern_02: 'fern' }
const FAR = new Vector3(1e6, 1e6, 1e6), BOXES = env.uBoxLo.value.length
/** One furnished layout: 'room', 'suite' or 'penthouse'. Loaded only when a guest opens a floor. */
export async function createSuite(renderer, quality, kind) {
  const [scene, light] = await Promise.all([loadModel(kind), createLightMapper(renderer, quality.lightmap, kind)])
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
    if (name === 'plaster') m.shadowSide = DoubleSide // walls block the sun at their outer face too, or it seeps in behind the panelling
    const clear = name.startsWith('glass'); mesh.castShadow = !clear && !name.startsWith('glow_c') && part !== 'caps'; mesh.receiveShadow = !clear; if (clear) mesh.renderOrder = 4
    if (part === 'proxy') mesh.layers.set(SHADOW_LAYER)          // seen by the sun only: keeps the ceiling's shade when the roof is lifted off
    groups[part].add(mesh)
  }))
  const target = new WebGLCubeRenderTarget(quality.probe, { type: HalfFloatType, generateMipmaps: false }), probe = new CubeCamera(.1, 4000, target), pmrem = new PMREMGenerator(renderer); let filtered = null
  const zones = LAYOUTS[kind].zones, first = Object.keys(zones)[0], boxes = Object.values(zones), edge = k => Array.from({ length: BOXES }, (_, i) => boxes[i] ? new Vector3(...boxes[i][k]) : FAR), lo = edge('lo'), hi = edge('hi')
  return {
    root, kind, groups, light, parts: lit,
    /** cutaway: ceiling lifted off, cut faces capped */
    cutaway(on) { groups.ceiling.visible = !on; groups.caps.visible = on },
    lights(l, day) { if (capMat) capMat.emissiveIntensity = day; for (const m of glow) m.emissiveIntensity = m.userData.glow * (.06 + .94 * l) },
    /** Captures reflections from the middle of the space the guest is in: one of six directions per call, filtered on the seventh. Returns true when done. */
    reflect(world, hide, zone, step) {
      if (step === 6) {
        target.texture.needsPMREMUpdate = true; const old = filtered; filtered = pmrem.fromCubemap(target.texture); for (const m of lit) { m.envMap = filtered.texture; m.envMapIntensity = 1 } old?.dispose()
        env.uProbe.value.copy(probe.position); return true
      }
      if (!step) { probe.position.set(...(zones[zone] || zones[first]).probe); if (probe.coordinateSystem !== renderer.coordinateSystem) { probe.coordinateSystem = renderer.coordinateSystem; probe.updateCoordinateSystem() } }
      const shown = hide.map(o => o.visible); hide.forEach(o => { o.visible = false }); const { ceiling, caps, glass, plants } = groups, c = [ceiling.visible, caps.visible]; ceiling.visible = true; caps.visible = glass.visible = plants.visible = false
      root.add(probe); root.updateMatrixWorld(true); const auto = renderer.shadowMap.autoUpdate, old = renderer.getRenderTarget(), tone = renderer.toneMapping; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = NoToneMapping
      renderer.setRenderTarget(target, step); renderer.render(world, probe.children[step]); renderer.setRenderTarget(old); renderer.toneMapping = tone; renderer.shadowMap.autoUpdate = auto; root.remove(probe)
      hide.forEach((o, i) => { o.visible = shown[i] }); [ceiling.visible, caps.visible] = c; glass.visible = plants.visible = true; return false
    },
    moved() { root.updateMatrixWorld(true); env.uBoxLo.value = lo; env.uBoxHi.value = hi; env.uSuite.value.setFromMatrixPosition(root.matrixWorld) },
    dispose() { root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); o.material.userData.own?.forEach(t => t.dispose()) } }); light.dispose(); target.dispose(); filtered?.dispose(); pmrem.dispose() },
  }
}
