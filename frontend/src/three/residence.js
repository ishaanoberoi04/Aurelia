import {
  BoxGeometry, CylinderGeometry, SphereGeometry, Mesh, MeshStandardMaterial, MeshBasicMaterial,
  HemisphereLight, PointLight, TextureLoader, SRGBColorSpace, Group
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { createWalnutParquetTexture, createMarbleTexture, createLuxuryRugTexture } from './textures'

// The bedroom and river are photographic backdrops. The kitchen, living area,
// terrace and mezzanine share a single walk-around viewing point.
export function buildResidence(scene, floor, repaint) {
  const pent = floor >= 46
  const suite = floor > 10
  const width = pent ? 6.4 : suite ? 5 : 3.2
  const depth = pent ? 7 : suite ? 5.6 : 3.8
  const height = pent ? 5.9 : 3.35
  const room = new Group()
  scene.add(room)
  const surface = (color,map=null) => new MeshStandardMaterial({color,map})
  const wood = surface(0xffd9b8,createWalnutParquetTexture(3,3))
  const stone = surface(0xfff0df,createMarbleTexture({dark:false}))
  const dark = surface(0x201916)
  const brass = surface(0xce9555)
  const cream = surface(0xf0dfc6)
  const upholstery = surface(pent?0x205044:0xd2b495)
  const glow = new MeshBasicMaterial({color:0xffdc94})
  const mesh = (geometry,mat,x,y,z) => {
    const item = new Mesh(geometry,mat)
    item.position.set(x,y,z)
    room.add(item)
    return item
  }
  const box = (mat,x,y,z,w,h,d,r=0) => mesh(r?new RoundedBoxGeometry(w,h,d,3,r):new BoxGeometry(w,h,d),mat,x,y,z)
  const round = (mat,x,y,z,r,h) => mesh(new CylinderGeometry(r,r,h,48),mat,x,y,z)
  function photo(path,repeatX,repeatY,left,bottom){
    const map=new TextureLoader().load(path,repaint)
    map.colorSpace=SRGBColorSpace
    map.repeat.set(repeatX,repeatY)
    map.offset.set(left,bottom)
    return new MeshBasicMaterial({map})
  }
  function light(x,y,z,power){
    const bulb=new PointLight(0xffcf90,power,9,2)
    bulb.position.set(x,y,z)
    room.add(bulb)
  }
  room.add(new HemisphereLight(0xfff5e1,0xe4bb85,1.27))
  light(0,2.6,depth-1.4,13)
  light(width-2,2.55,1,9)
  light(-width+1.4,2.7,0,9)
  box(wood,0,-.06,0,2*width,.12,2*depth)
  box(cream,0,height,0,2*width,.1,2*depth)
  box(wood,0,height/2,depth,2*width,height,.1)
  box(wood,-width,height/2,0,.12,height,2*depth)
  box(wood,0,height/2,-depth,2*width,height,.1)
  const bed=photo('/room.png',suite?1:.57,1,suite?0:.14,0)
  const bedroomDepth = suite ? 2.08 : 1.62
  box(bed,0,1.65,-bedroomDepth,suite?8.25:5.65,3.3,.05)
  for(const side of [-1,1]){
    box(brass,side*(suite?4.14:2.84),1.65,-bedroomDepth,.055,3.3,.12)
    box(glow,side*(width-.14),height-.12,0,.04,.05,depth*2)
  }
  // Panoramic glazing and a deeper terrace on the upper floors.
  const terrace=suite?2.1:.85
  const city=photo('/tower.png',.48,.53,0,.025+floor*.001)
  box(city,width+terrace+.2,height/2,0,.05,height,2*depth+7)
  box(cream,width+terrace/2,height,0,terrace+.55,.14,depth*2+1)
  box(stone,width+terrace/2,-.04,0,terrace,.08,depth*2)
  box(brass,width+terrace-.12,1.04,0,.05,.045,depth*2)
  for(let z=-depth;z<=depth;z+=.25)box(dark,width+terrace-.12,.52,z,.025,1.04,.025)
  for(let z=-depth;z<=depth;z+=2.3)box(dark,width,height/2,z,.075,height,.07)
  function palm(x,z,size) {
    round(stone,x,.33*size,z,.32*size,.66*size)
    round(brass,x,.61*size,z,.325*size,.032)
    round(dark,x,.67*size,z,.3*size,.02)
    const leaves=[surface(0x264631),surface(0x4b602b),surface(0x526a3d)]
    for(let i=0;i<21;i++){
      const angle=i*2.4
      const lean=.19+i*.047
      const length=(.92-i*.016)*size
      const spread=length*Math.sin(lean)
      const leaf=mesh(new SphereGeometry(1,10,8),leaves[i%3],x+spread*Math.sin(angle),size*.62+length*Math.cos(lean),z+spread*Math.cos(angle))
      leaf.scale.set(.11*size,length,.03*size)
      leaf.rotation.set(lean,angle,0,'YXZ')
    }
  }
  palm(width+terrace*.49,-2.05,.92)
  palm(width+terrace*.5,2.04,1.13)
  palm(-width+.72,depth-1,1.1)
  // Cabinetry, stone backsplash, inset oven, sink, hob and tap.
  const run=suite?5.4:3.9
  const rear=depth-.4
  box(stone,0,1.36,depth-.09,run,1.1,.06)
  for(let i=0;i<8;i++){
    const x=run*((i+.5)/8-.5)
    box(wood,x,.45,rear,run/8-.012,.9,.68)
    box(wood,x,2.23,depth-.25,run/8-.014,.92,.4)
    box(brass,x,.8,rear-.345,.18,.012,.018)
  }
  box(glow,0,1.76,depth-.44,run,.024,.02)
  box(stone,0,.94,rear,run+.08,.08,.79)
  box(dark,.85,.985,rear,.65,.02,.43)
  box(dark,-.83,.985,rear,.78,.018,.5)
  for(const x of [-1.02,-.65])round(brass,x,1,rear,.135,.008)
  box(dark,-.83,.51,rear-.355,.74,.59,.04)
  box(brass,-.83,.71,rear-.39,.66,.03,.04)
  round(brass,.85,1.17,rear+.24,.025,.42)
  box(brass,.85,1.37,rear+.11,.045,.045,.31)
  if(suite){
    box(wood,0,.48,rear-1.95,2.48,.96,.86)
    box(stone,0,1,rear-1.95,2.85,.09,1.07,.035)
    for(const x of [-.85,0,.85]){
      round(brass,x,.34,rear-2.73,.065,.68)
      round(cream,x,.7,rear-2.73,.28,.12)
      round(brass,x,2.98,rear-1.95,.013,1.3)
      round(glow,x,2.3,rear-1.95,.17,.14)
    }
  }
  for(const side of [-1,1]){
    const x=side*(run/2+.42)
    box(brass,x,1.55,depth-.12,.16,1.75,.11)
    box(glow,x,1.55,depth-.19,.07,1.56,.05)
    light(x,1.6,depth-.55,2.8)
  }
  const art=photo('/dining.png',.34,.75,.25,.22)
  box(brass,-width+.09,1.75,-1.5,.05,2,1.75)
  box(art,-width+.13,1.75,-1.5,.05,1.89,1.64)
  for(let j=0;j<16;j++)box(brass,-width+.08,1.6,.05+j*.083,.024,3.2,.015)
  function candles(x,y,z){
    round(brass,x,y,z,.24,.025)
    for(const i of [-1,0,1]){
      const h=.16+.06*i
      round(cream,x+i*.113,y+h/2,z,.05,h)
      round(glow,x+i*.113,y+h+.02,z,.012,.044)
    }
    light(x,y+.3,z,.63)
  }
  function couch(x,z,side){
    box(upholstery,x,.31,z,1,.48,2.62,.16)
    box(upholstery,x+side*.39,.64,z,.27,.8,2.66,.13)
    for(const offset of [-1.14,1.14])box(upholstery,x,.56,z+offset,1,.57,.33,.14)
    for(const offset of [-.48,.48]){
      box(cream,x,.55,z+offset,.75,.18,.94,.08)
      box(cream,x+side*.22,.81,z+offset,.24,.57,.9,.1).rotation.z=-side*.14
    }
  }
  if(suite){
    box(surface(0xffefdc,createLuxuryRugTexture()),width-1.95,.014,.15,3.6,.02,4)
    couch(width-1,.1,1)
    couch(width+1,.15,1)
    round(brass,width-2.37,.2,.1,.44,.39)
    round(stone,width-2.37,.42,.1,.67,.065)
    candles(width-2.37,.46,.1)
    candles(-.62,1.055,rear-1.95)
    if(pent)couch(-width+2.55,1,-1)
  }
  if(pent){
    box(stone,-width+.13,1.5,depth-2.15,.09,3.03,3.96)
    box(glow,-width+.24,2.96,depth-2.15,.09,.055,3.96)
    light(-width+.83,2.55,depth-2.4,10)
    box(surface(0xffe9cf,createLuxuryRugTexture()),-width+3.52,.014,1,3.28,.02,3.67)
    round(brass,-width+3.95,.21,1,.43,.4)
    round(stone,-width+3.95,.45,1,.7,.09)
    candles(-width+3.95,.505,1)
    box(wood,-width+1.7,3.13,depth-1.97,3.4,.19,3.94)
    for(let i=0;i<18;i++){
      const y=(i+1)*.18
      const z=depth-3.94-(18-i)*.305
      box(wood,-width+.92,y,z,1.62,.13,.33)
      box(glow,-width+.92,y-.055,z-.17,1.52,.018,.02)
      round(brass,-width+1.69,y+.48,z,.017,.95)
    }
    box(brass,-width+1.69,2.67,depth-6.82,.05,.06,6.1).rotation.x=-Math.atan(.18/.305)
    for(let i=0;i<9;i++){
      const x=-width+1.82+i*.18
      round(brass,x,3.74,depth-3.94,.016,1.05)
    }
    box(brass,-width+2.59,4.26,depth-3.94,1.67,.05,.05)
    light(-width+1.4,4.8,depth-2,19)
  }
  return ()=>{
    const materials=new Set()
    room.traverse(child=>{
      if(child.isMesh){child.geometry.dispose();materials.add(child.material)}
    })
    for(const material of materials){material.map?.dispose();material.dispose()}
    scene.remove(room)
  }
}


