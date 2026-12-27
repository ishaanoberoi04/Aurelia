import { memo } from 'react'
import { roomPhoto } from '../data/views'

// Keep both directions of travel in the compositor. No mounting or decoding on floor changes.
export default memo(function Balconies(){
  return <>
    <div className="podium"><div/></div>
    {Array.from({length:50},(_,index)=>
      <div className="balcony" key={index}
        style={{top:-100*index+'%',backgroundImage:'url('+roomPhoto(index+1)+')'}}/>
    )}
  </>
})
