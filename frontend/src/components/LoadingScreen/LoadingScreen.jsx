import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { onProgress } from '../../utils/progress'
import './LoadingScreen.css'
/** A quiet progress line over the hero while the tower is prepared. The page is usable throughout. */
export default function LoadingScreen({ show, label }) {
  const [p, setP] = useState(0)
  useEffect(() => onProgress((done, asked) => setP(done / Math.max(asked, 1))), [])
  return <AnimatePresence>{show && <motion.div className="preparing" role="status" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .6 }}>
    <span>{label}</span><i><b style={{ transform: `scaleX(${p})` }}/></i></motion.div>}</AnimatePresence>
}
