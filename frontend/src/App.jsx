import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUpRight, ChevronUp, ChevronDown, Menu, X, ArrowRight } from 'lucide-react'
import { FLOORS, formatCurrency } from './data/floors'
import { fetchFloorsCatalog } from './services/api'
import Reservation from './components/Reservation'
import Balconies from './components/Balconies'
import { createMotion } from './components/tourMotion'
import { stageEnd, roofStop } from './data/views'
import FloorSelector from './components/FloorSelector/FloorSelector'
import LoadingScreen from './components/LoadingScreen/LoadingScreen'
import SuiteView from './components/SuiteView/SuiteView'
import { kindOf } from './scenes/layouts'
import { supportsWebGL } from './utils/quality'
import { glide, gliding } from './utils/glide'
import { stage as live } from './scenes/stage'
import { set, useStore } from './store'
import './tour.css'

const loadTour = () => import('./three/Panorama')
const Panorama = lazy(loadTour)
const Stage3D = lazy(() => import('./scenes/Stage3D'))
const has3D = supportsWebGL()

const hold = .65
const scrollTime = t => t <= 1 ? t : t + hold
const sceneTime = y => y <= 1 ? y : Math.max(1,y-hold)
const levelAt = n => 5 + (n-1)*.32
const chapters = ['The Hotel','Dining','Suites','Penthouse','Rooftop']
const targets = [0, 2.55, levelAt(11), levelAt(50), roofStop]
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

function Scenery({inside,poolside,three,onFloor}) {
  return <div className={'scenery'+(three?' real':'')+(three==='live'?' live':'')} aria-hidden="true">
    <div className="tower"/>{/* photograph, only for devices without 3D */}
    {three && <Suspense fallback={null}><Stage3D onFloor={onFloor}/></Suspense>}
    <div className="arrival">
      <div className="dining"/>
      <div className="gates">
        <div className="entrance-frame"/>
        <div className="opening"><div className="left-door"/><div className="right-door"/></div>
      </div>
    </div>
    <div className={'facade'+(inside?' entering':'')}>
      <div className="skyline"/>
      <div className="stack"><Balconies/></div>
    </div>
    <div className="pool"><div className={poolside?"poolside active":"poolside"}/></div>
    <div className="shade"/>
  </div>
}
export default function App(){
  const track=useRef(null)
  const [t,setTime]=useState(0)
  const [floors,setFloors]=useState(FLOORS)
  const [room,setRoom]=useState(null)
  const [choice,setChoice]=useState(6)
  const [menu,setMenu]=useState(false)
  const [poolside,setPoolside]=useState(false)
  const ready=useStore(s=>s.ready)
  const broken=useStore(s=>s.failed==='scene')
  const three=has3D&&!broken
  const rooftop=t>=21.32
  const floor=Math.min(50,Math.max(1,1+Math.round((t-5)/.32)))
  const suite=floors[floor]
  const chapter=t<1.85?0:t<4.65?1:rooftop?4:floor>=46?3:2
  const kind=kindOf(floor)
  const units=()=>track.current.offsetHeight
  useEffect(()=>{
    fetchFloorsCatalog().then(data=>{
      if(data.floors?.length===51) setFloors(FLOORS.map((f,i)=>({...f,...data.floors[i]})))
    })
    const motion=createMotion(track.current)
    const slider=track.current.querySelector('.lift input')
    let warmed=false
    let frame=0, height=units(), lastStop=''
    let visual=window.scrollY/height, speed=0, previous=0
    function paint(now=performance.now()){
      frame=0
      const target=Math.max(0,window.scrollY/height)
      const dt=Math.min(50,Math.max(1,now-previous))
      previous=now
      // A critically damped spring: speed carries over between wheel steps instead of jumping, whatever the refresh rate.
      if(reduced.matches || gliding() || (Math.abs(target-visual)<.0008 && Math.abs(speed)<.004)){
        visual=target
        speed=0
      }else{
        const pull=slider.matches(':active')?20:12.5, lag=visual-target, push=(speed+pull*lag)*dt/1000, fade=Math.exp(-pull*dt/1000)
        visual=target+(lag+push)*fade
        speed=(speed-pull*push)*fade
        update()
      }
      const time=sceneTime(visual)
      motion.paint(time)
      live.time=time
      live.director?.scroll(time)
      if(!warmed && time>3.6 && !has3D){
        warmed=true
        loadTour().catch(()=>{})
      }
      const stop=time<4.65
        ? [0.01,.95,1.6,1.85,2.4,3,3.2,3.5].filter(mark=>time>=mark).length
        : time>=22.7?88:time>=21.32?87:10+Math.max(0,Math.round((time-5)/.32))
      if(stop!==lastStop){
        lastStop=stop
        setTime(time)
      }
    }
    function update(){
      if(!frame){
        if(performance.now()-previous>90)previous=performance.now()-8
        frame=requestAnimationFrame(paint)
      }
    }
    function resize(){
      height=units()
      motion.fit()
      update()
    }
    paint()
    window.addEventListener('scroll',update,{passive:true})
    window.addEventListener('resize',resize)
    return ()=>{
      window.removeEventListener('scroll',update)
      window.removeEventListener('resize',resize)
      cancelAnimationFrame(frame)
    }
  },[])
  function jump(time){setMenu(false);glide(scrollTime(time)*units(),units())}
  function book(n){
    setRoom(null)
    setChoice(n)
    requestAnimationFrame(()=>jump(stageEnd))
  }
  function pick(n){
    if(n===floor) enter()
    else jump(levelAt(n))
  }
  useEffect(()=>{set({floor})},[floor])
  function enter(){
    window.scrollTo({top:scrollTime(levelAt(floor))*units(),behavior:'instant'})
    setRoom(suite)
  }
  return <>
    <main>
      <section ref={track} className="stage">
        <Scenery poolside={poolside} inside={!!room} three={three&&(ready?'live':'loading')} onFloor={pick}/>
        <LoadingScreen show={three&&!ready} label="Preparing the tower"/>
        <div className="tour-ui" inert={t>=22.7} style={room&&three?{visibility:'hidden'}:undefined}>
        <header>
          <button className="brand" onClick={()=>jump(0)}>
            <svg width="42" height="45" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2 42h13M33 42h13M7 42 24 4l17 38M14 42l10-23 10 23M10 35q14-10 28 0M24 1v10"/></svg>
            <span>Aurelia<small>Grand Hotel</small></span>
          </button>
          <nav className={menu?'visible':''}>{chapters.map((name,i)=><button key={name} aria-current={chapter===i?'location':undefined} onClick={()=>jump(targets[i])}>{name}</button>)}</nav>
          <button className="cta" onClick={()=>book(chapter>=2?floor:choice)}>Book a stay <ArrowUpRight size={16}/></button>
          <button className="menu" aria-label="Navigation" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button>
        </header>
        <div className="intro">
          <small className="location">Budapest, Hungary</small>
          <h1><i>The</i> Aurelia</h1>
          <p>Fifty floors of private gardens and suites<br/>above the Danube.</p>
          <button className="explore" onClick={()=>jump(1)}><span className="round"><ArrowDown size={20}/></span>Explore the hotel</button>
        </div>
        {chapter>0 && <button className="hotspot" onClick={()=>chapter===1?jump(t<3.2?3.8:5):rooftop?setPoolside(!poolside):enter()}>
          <span key={chapter===1?String(t<3.2):rooftop?String(poolside):kind}>
            {chapter===1?(t<3.2?'Enter restaurant':'Discover suites'):rooftop?(poolside?'Pool view':'Poolside lounge'):'Enter '+kind}
          </span>
          <i><ArrowRight size={17}/></i>
        </button>}
        <FloorSelector floor={floor} active={chapter>=2} onFloor={n=>window.scrollTo({top:scrollTime(levelAt(n))*units(),behavior:'instant'})} onGround={()=>jump(2.5)}/>
        <div className="base">
          <div><small>{rooftop?'Rooftop · Infinity pool':chapter===0?'Riverside district':chapter===1?'Ground floor · Restaurant':'Floor '+suite.label+' / 50'}</small>
          <h2 key={rooftop?'roof':chapter<2?chapter:suite.tier}>{rooftop?'La Terrazza':chapter===0?'The Tower':chapter===1?floors[0].name:suite.tier}</h2>
          {chapter>=2 && !rooftop && <p>{formatCurrency(suite.price)} / night · {suite.sqft} sq ft</p>}</div>
          <div className="controls">
            {chapter>=2 && <button className="cta" onClick={()=>book(floor)}>Book now <ArrowUpRight size={16}/></button>}
            <button className="round" aria-label="Previous stop" disabled={t<.01} onClick={()=>jump(rooftop?levelAt(50):chapter>=2?(floor===1?3.8:levelAt(floor-1)):t>3?2.5:t>1.6?1:0)}><ChevronUp/></button>
            <button className="round" aria-label="Next stop" onClick={()=>rooftop?book(50):jump(floor===50?roofStop:chapter>=2?levelAt(floor+1):t<.95?1:t<2.4?2.55:t<3.5?3.8:5)}><ChevronDown/></button>
          </div>
        </div>
        </div>
      </section>
      <div style={{height:(scrollTime(stageEnd)-1)*100+'svh'}} aria-hidden="true"/>
    <Reservation floors={floors} choice={choice} setChoice={setChoice} back={()=>jump(levelAt(choice))}/>
    </main>
    {room && three && <SuiteView suite={room} close={()=>setRoom(null)} book={()=>book(room.floor)}/>}
    {room && !three && <Suspense fallback={<div className="loading">Entering {kind}…</div>}><Panorama suite={room} close={()=>setRoom(null)} book={()=>book(room.floor)}/></Suspense>}
  </>
}
