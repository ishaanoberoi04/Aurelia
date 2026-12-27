import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import Director from './Director'
import { detectQuality } from '../utils/quality'
import { get, set } from '../store'
import { stage } from './stage'

function Scene({ quality }) {
  const three = useThree(), { gl, scene, camera, invalidate, size } = three, director = useRef(null)
  useLayoutEffect(() => {
    const d = new Director({ gl, scene, camera, invalidate, quality }); director.current = stage.director = d; d.scroll(stage.time); if (import.meta.env.DEV || import.meta.env.VITE_DEBUG) window.__stage = { d, set, get }
    d.load().catch(e => { console.error('3D scene failed to load', e); set({ failed: 'scene' }) })
    return () => { d.dispose(); director.current = stage.director = null }
  }, [gl, scene, camera, invalidate, quality])
  useEffect(() => { director.current?.resize(size.width, size.height) }, [size])
  useFrame(() => director.current?.frame(performance.now()), 1) // priority 1: the Director decides whether a frame is worth drawing
  return null
}
/** Drag to orbit, click a floor to choose it. Vertical swipes keep scrolling the page. */
function usePointer(onFloor) {
  const host = useRef(null), drag = useRef(null)
  const xy = e => { const r = host.current.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] }
  return { ref: host,
    onPointerDown: e => { if (e.button) return; drag.current = { x: e.clientX, y: e.clientY, far: 0 }; if (e.pointerType === 'mouse') host.current.setPointerCapture(e.pointerId) },
    onPointerMove: e => {
      const d = drag.current; if (!d) { if (e.pointerType === 'mouse') { const f = stage.director?.pick(...xy(e)) || 0; set({ hover: f }); host.current.style.cursor = f ? 'pointer' : 'grab' } return }
      const dx = e.clientX - d.x, dy = e.clientY - d.y; d.far += Math.abs(dx) + Math.abs(dy); d.x = e.clientX; d.y = e.clientY; if (d.far > 4) stage.director?.drag(dx, e.pointerType === 'mouse' ? dy : 0)
    },
    onPointerUp: e => { const d = drag.current; drag.current = null; if (d && d.far <= 5) { const f = stage.director?.pick(...xy(e)); if (f) onFloor(f) } },
    onPointerCancel: () => { drag.current = null }, onPointerLeave: () => set({ hover: 0 }) }
}
export default function Stage3D({ onFloor }) {
  const quality = useMemo(() => detectQuality(), []), pointer = usePointer(onFloor)
  return <div className="stage3d" {...pointer}>
    <Canvas frameloop="demand" dpr={1} events={undefined} camera={{ fov: 40, near: .5, far: 6000, position: [112, 26, 262] }} gl={{ antialias: !quality.post, powerPreference: 'high-performance', stencil: false }}><Scene quality={quality}/></Canvas>
  </div>
}
