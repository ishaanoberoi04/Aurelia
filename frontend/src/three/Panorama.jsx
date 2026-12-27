import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MoveHorizontal, X } from 'lucide-react'
import { roomPhoto } from '../data/views'
import { formatCurrency } from '../data/floors'

// Each stop is a camera position within the same panorama (x, y, zoom).
const rooms=[
  ['Overview',.5,.53,1.12],
  ['Room 360°',.55,.55,1.45],
  ['Bathroom',.176,.54,2.85],
  ['River view',.807,.52,2.75]
]
const penthouse=[
  ['Overview',.5,.51,1.12],
  ['Salon 360°',.55,.58,1.52],
  ['Loft',.49,.36,2.55],
  ['Kitchen',.17,.59,2.85],
  ['River view',.81,.53,2.75]
]

function PanoramaView({src,stop}){
  const strip=useRef(null)
  const camera=useRef(null)
  useEffect(()=>{
    const el=strip.current
    const reduced=matchMedia('(prefers-reduced-motion: reduce)')
    let w,h,frame,last,x=.5,y=.5,zoom=1,tx=x,ty=y,tz=zoom,drag
    function draw(){
      const width=Math.max(w,2*h)*zoom
      const height=width/2
      const top=Math.max(h-height,Math.min(0,h/2-y*height))
      const center=((x%1)+1)%1
      el.style.transform='translate3d('+(w/2-(1+center)*width)+'px,'+top+'px,0) scale('+zoom+')'
    }
    function tick(now){
      const a=reduced.matches?1:1-Math.exp(-Math.min(60,now-last)/85)
      last=now
      x+=(tx-x)*a
      y+=(ty-y)*a
      zoom+=(tz-zoom)*a
      frame=0
      if(Math.abs(tx-x)+Math.abs(ty-y)+Math.abs(tz-zoom)>.00005)frame=requestAnimationFrame(tick)
      else {x=tx;y=ty;zoom=tz}
      draw()
    }
    function start(){
      if(frame)return
      last=performance.now()
      frame=requestAnimationFrame(tick)
    }
    function resize(){
      w=el.parentElement.clientWidth
      h=el.parentElement.clientHeight
      el.style.width=3*Math.max(w,2*h)+'px'
      draw()
    }
    camera.current=([,cx,cy,z])=>{
      tx=cx+Math.round(x-cx)
      ty=cy
      tz=1+(z-1)*Math.min(1,w/h*.68)
      start()
    }
    function keys(e){
      if(!e.key.startsWith('Arrow'))return
      e.preventDefault()
      if(e.key==='ArrowLeft')tx-=.04
      if(e.key==='ArrowRight')tx+=.04
      if(e.key==='ArrowUp')ty=Math.max(0,ty-.05)
      if(e.key==='ArrowDown')ty=Math.min(1,ty+.05)
      start()
    }
    el.onpointerdown=e=>{
      el.setPointerCapture(e.pointerId)
      cancelAnimationFrame(frame)
      frame=0
      drag=e
      tx=x;ty=y;tz=zoom
    }
    el.onpointermove=e=>{
      if(!drag)return
      const width=Math.max(w,2*h)*zoom
      x=tx=x-(e.clientX-drag.clientX)/width
      const edge=h/width
      y=ty=Math.max(edge,Math.min(1-edge,y-2*(e.clientY-drag.clientY)/width))
      drag=e
      draw()
    }
    el.onlostpointercapture=()=>{drag=null}
    resize()
    window.addEventListener('resize',resize)
    window.addEventListener('keydown',keys)
    return ()=>{
      cancelAnimationFrame(frame)
      window.removeEventListener('resize',resize)
      window.removeEventListener('keydown',keys)
    }
  },[])
  useEffect(()=>camera.current(stop),[stop])
  return <div className="pano-strip" ref={strip} style={{backgroundImage:'url('+src+')'}} role="img" aria-label="Drag or use arrow keys to explore the room"/>
}

export default function Panorama({suite,close,book}){
  const modal=useRef(null)
  const [selected,setSelected]=useState(0)
  const stops=suite.floor>=46?penthouse:rooms
  useLayoutEffect(()=>{
    const dialog=modal.current
    dialog.showModal()
    const previous=document.body.style.overflow
    document.body.style.overflow='hidden'
    return ()=>{
      document.body.style.overflow=previous
      dialog.close()
    }
  },[])
  return <dialog ref={modal} aria-label={suite.name} onCancel={close}>
    <PanoramaView src={roomPhoto(suite.floor)} stop={stops[selected]}/>
    <button className="round exit" aria-label="Return to tower" onClick={close}><X/></button>
    <small className="drag"><MoveHorizontal/> Drag to look around</small>
    <div className="viewpoints">
      {stops.map(([name],index)=><button key={name} aria-pressed={index===selected} onClick={()=>setSelected(index)}>{name}</button>)}
    </div>
    <div className="base">
      <div><small>Floor {suite.label} · {suite.sqft} sq ft</small><h2>{suite.tier}</h2>
        <p>{formatCurrency(suite.price)} per night</p></div>
      <button className="cta" onClick={book}>Book now</button>
    </div>
  </dialog>
}
