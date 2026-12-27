// Run via a Vite page. Save the returned data URL as public/balcony-frame.png.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { daylight } from '../src/three/lighting.js'
import { createGreyMatteTileTextures } from '../src/three/textures.js'

export async function bake(){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  renderer.setSize(2048,512)
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-8,8,2,-2,.1,50)
  camera.position.set(0,4,25)
  camera.lookAt(0,0,0)
  const sun=new T.DirectionalLight(0xffe4c0,3.2)
  sun.position.set(-11,13,9)
  scene.add(sun,new T.HemisphereLight(0xfffafa,0xb0a49a,.68))
  await daylight(renderer,scene,sun,10)
  const tile=createGreyMatteTileTextures(2,1)
  const stone=new T.MeshStandardMaterial({color:0xc4b8a5,bumpMap:tile.bumpMap,bumpScale:.014,roughness:.61})
  const bronze=new T.MeshStandardMaterial({color:0x654635,roughness:.29,metalness:.83})
  const trim=new T.MeshStandardMaterial({color:0xe1bd86,roughness:.25,metalness:.88})
  const glass=new T.MeshPhysicalMaterial({color:0x7697a6,transparent:true,opacity:.42,roughness:.08,clearcoat:1,envMapIntensity:1.7})
  function bar(mat,x,y,z,w,h,d,r=.008){
    const mesh=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,r),mat)
    mesh.position.set(x,y,z)
    mesh.receiveShadow=true
    mesh.castShadow=mat!==glass
    scene.add(mesh)
  }
  bar(stone,0,-1.85,0,16,.61,2.3,.035)
  bar(bronze,0,-1.91,1.16,15.7,.17,.04)
  bar(trim,0,-1.83,1.19,15.7,.02,.04)
  for(let i=-6;i<=6;i++){
    const x=i*1.22
    bar(bronze,x,-.96,.86,.045,1.17,.07)
    if(i<6)bar(glass,x+.61,-.96,.86,1.17,1.1,.03)
  }
  bar(trim,0,-.37,.86,14.73,.045,.09)
  for(const side of [-1,1]){
    bar(stone,side*6.32,.32,-.62,.32,3.78,.9,.025)
    for(let j=0;j<6;j++)bar(bronze,side*(6.12+j*.077),.32,-.13,.04,3.78,.17)
  }
  renderer.render(scene,camera)
  return renderer.domElement.toDataURL()
}
