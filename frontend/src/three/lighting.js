import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'

// Venice Sunset, Poly Haven (CC0) https://polyhaven.com/a/venice_sunset
export function daylight(renderer, scene, key, extent) {
  renderer.toneMapping = T.AgXToneMapping
  renderer.toneMappingExposure = 1.24
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  key.castShadow = true
  key.shadow.mapSize.setScalar(2048)
  Object.assign(key.shadow.camera, {left:-extent,right:extent,top:extent,bottom:-extent,near:.2,far:50})
  key.shadow.camera.updateProjectionMatrix()
  Object.assign(key.shadow,{normalBias:.012,bias:-.00012,radius:4})
  return new HDRLoader().loadAsync('/venice_sunset_1k.hdr').then(map=>{
    map.mapping = T.EquirectangularReflectionMapping
    scene.environment = map
    scene.environmentRotation.y = 1.1
    return map
  })
}
