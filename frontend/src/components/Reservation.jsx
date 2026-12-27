import { useState } from 'react'
import { ArrowUpLeft, ArrowUpRight } from 'lucide-react'
import { roomPhoto } from '../data/views'
import { formatCurrency as usd } from '../data/floors'
import { submitRoomBooking } from '../services/api'

export default function Reservation({floors,choice,setChoice,back}){
  const [start,setStart]=useState('')
  const [end,setEnd]=useState('')
  const [pending,setPending]=useState(false)
  const [error,setError]=useState('')
  const [receipt,setReceipt]=useState(null)
  const suite=floors[choice]
  const today=new Date().toLocaleDateString('sv-SE')
  const nights=(Date.parse(end)-Date.parse(start))/86400000
  const cost=suite.price*nights
  async function submit(e){
    e.preventDefault()
    const details=Object.fromEntries(new FormData(e.currentTarget))
    setPending(true)
    setError('')
    try{
      const data=await submitRoomBooking(details)
      if(!data?.booking?.code) throw new Error('Reservation unavailable. Please try again.')
      setReceipt(data.booking)
    } catch(err){setError(err.message)}
    finally{setPending(false)}
  }
  return <section className="reservation">
    <button className="explore" onClick={back}><ArrowUpLeft/>Return to floor {suite.label}</button>
    {receipt?<div className="receipt" role="status">
      <small>Reservation confirmed · {receipt.code}</small><h2>See you soon.</h2>
      <p>{receipt.tier} · Floor {receipt.floor}<br/>{receipt.checkIn} — {receipt.checkOut}<br/>{receipt.guests} guests · {usd(receipt.total)}</p>
      <button className="cta" onClick={()=>{setReceipt(null);setStart('');setEnd('')}}>New booking</button>
    </div>:<form onSubmit={submit} onChange={()=>setError('')}>
      <small>The Aurelia · Budapest</small><h2>Reserve your <i>stay</i></h2>
      <fieldset disabled={pending}>
        <label className="full choose"><img src={roomPhoto(choice,true)} key={suite.tier} alt=""/><span>Room or suite<select name="floor" value={choice} onChange={e=>setChoice(+e.target.value)}>
          {floors.slice(1).map(s=><option key={s.floor} value={s.floor}>{s.label} · {s.tier} — {usd(s.price)} / night</option>)}
        </select></span></label>
        <label>Check-in<input required type="date" min={today} value={start} name="checkIn" onChange={e=>{setStart(e.target.value);if(end<=e.target.value)setEnd('')}}/></label>
        <label>Check-out<input required type="date" min={start?new Date(Date.parse(start)+86400000).toISOString().slice(0,10):today} name="checkOut" value={end} onChange={e=>setEnd(e.target.value)}/></label>
        <label>Full name<input required placeholder="Your full name" name="guestName" autoComplete="name" pattern=".*\S.*"/></label>
        <label>Guests<select name="guests" defaultValue="2">{[1,2,3,4].map(n=><option key={n}>{n}</option>)}</select></label>
        <label className="full">Email address<input required type="email" placeholder="you@example.com" name="guestEmail" autoComplete="email"/></label>
        <label className="full">Special requests (optional)<input placeholder="Tell us what would make your stay special" name="specialRequest"/></label>
        <p key={choice+start+end} className="full estimate">{nights>0?nights+' night'+(nights===1?'':'s')+' · '+usd(cost+Math.round(cost*.14))+' including 14% tax':usd(suite.price)+' per night before tax'}</p>
        {error && <p className="full" role="alert">{error}</p>}
        <button className="cta full">{pending?'Reserving…':'Confirm reservation'} <ArrowUpRight size={18}/></button>
      </fieldset>
    </form>}
  </section>
}


