import { useEffect, useRef, useState } from 'react'
import { PerspectiveCamera, WebGLRenderer } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { buildCutawaySceneManager } from './roomCutawayScene'
import { daylight } from './lighting'
import { roomPhoto } from '../data/views'

export default function RoomModel({floor}){
  const canvas=useRef(null)
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    const host=canvas.current
    const gl=host.getContext('webgl2',{antialias:true})
    if(!gl){
      const id=requestAnimationFrame(()=>setFailed(true))
      return ()=>cancelAnimationFrame(id)
    }
    const renderer=new WebGLRenderer({canvas:host,context:gl})
    const model=buildCutawaySceneManager()
    const {scene,keyDir}=model
    model.loadFloor(floor,0)
    model.update(1.2)
    scene.environmentIntensity=.55
    const camera=new PerspectiveCamera(46,1,.1,145)
    const controls=new OrbitControls(camera,host)
    controls.target.set(.45,.55,0)
    controls.enablePan=false
    controls.minDistance=4
    controls.maxPolarAngle=1.42
    controls.enableDamping=!matchMedia('(prefers-reduced-motion: reduce)').matches
    controls.dampingFactor=.12
    let frame,disposed=false
    function paint(){
      frame=0
      scene.fog.near=controls.getDistance()+2
      scene.fog.far=scene.fog.near+21
      controls.update()
      renderer.render(scene,camera)
      host.classList.add('rendered')
    }
    function queue(){
      if(!frame)frame=requestAnimationFrame(paint)
    }
    function resize(){
      const w=host.clientWidth,h=host.clientHeight
      camera.aspect=w/h
      camera.updateProjectionMatrix()
      controls.maxDistance=Math.max(29,24/camera.aspect)
      camera.position.set(-6,13,12).setLength(Math.max(20,20/camera.aspect))
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
      renderer.setSize(w,h,false)
      queue()
    }
    daylight(renderer,scene,keyDir,10).then(map=>{
      if(disposed)map.dispose()
      else queue()
    }).catch(()=>{}) // Keep the direct lights if the environment is unavailable.
    controls.addEventListener('change',queue)
    window.addEventListener('resize',resize)
    resize()
    return ()=>{
      disposed=true
      cancelAnimationFrame(frame)
      window.removeEventListener('resize',resize)
      controls.dispose()
      scene.environment?.dispose()
      keyDir.shadow.dispose()
      model.dispose()
      renderer.dispose()
    }
  },[floor])
  return failed ? <><img className="room-detail" src={roomPhoto(floor)} alt="Room overview"/><small className="drag">3D unavailable on this device</small></> :
    <><canvas className="layout" ref={canvas} aria-label="3D room layout"/><small className="drag">Drag to orbit · Pinch or scroll to zoom</small></>
}
