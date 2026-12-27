import { stageEnd } from '../data/views'

const clamp = x => Math.max(0, Math.min(1,x))
const smooth = x => clamp(x)**2 * (3-2*clamp(x))
const translate = y => 'translate3d(0,'+y+'%,0)'

export function createMotion(stage) {
  const find = name => stage.querySelector('.'+name)
  const tower=find('tower'), arrival=find('arrival'), dining=find('dining')
  const doors=find('gates'), left=find('left-door'), right=find('right-door')
  const facade=find('facade'), stack=find('stack'), pool=find('pool')
  const intro=find('intro'), ui=find('tour-ui')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  function fit(){
    const width=stage.clientWidth, height=stage.clientHeight
    const photoWidth=Math.max(width,height*1672/941)
    const photoHeight=Math.max(height,width*941/1672)
    doors.style.width=photoWidth+'px'
    doors.style.height=photoHeight+'px'
    doors.style.left=(width-photoWidth)/2+'px'
    doors.style.top=(height-photoHeight)/2+'px'
  }
  fit()
  function paint(t){
    const center=smooth(t)*(1-smooth((t-23.38)/(stageEnd-23.38)))
    const approach=smooth((t-1)/1.46)
    const open=smooth((t-2.65)/.78)
    const rise=smooth(t-4)
    const position=clamp((t-5)/(.32*49))*49
    const ascend=smooth((t-20.87)/.85)
    const retreat=smooth((t-22.28)/1.15)
    const finishing=t>22.28
    const travel=reduced.matches?0:1

    // The entry and return zooms pivot on the lobby and the roof respectively.
    tower.style.visibility=t<2.48||finishing?'visible':'hidden'
    tower.style.zIndex=finishing?'0':'1'
    if(t<2.48||finishing){
      const zoom=travel*(finishing ? 1-retreat : approach)
      tower.style.transformOrigin='var(--axis) '+(finishing?'16%':'84%')
      tower.style.setProperty('--center',center)
      tower.style.transform='translate3d(calc(var(--shift) * '+center+'),'+(finishing?33:-30)*zoom+'%,0) scale('+(1+zoom*2.15)+')'
    }
    intro.style.opacity=1-smooth(t*1.45)
    intro.style.visibility=t>.72?'hidden':'visible'
    intro.style.transform=translate(-Math.min(1,t)*22*travel)
    ui.style.opacity=1-smooth((t-22.29)/.42)
    // Photographs wait just below the stage rather than hidden, so the browser keeps them ready to draw.
    if(!(t>1.91&&t<5)){ arrival.style.opacity=1; arrival.style.transform=translate(101) }
    if(t>1.91&&t<5){
      arrival.style.opacity=smooth((t-1.91)/.40)
      arrival.style.transform=translate(100*rise+(1-approach)*14*travel)
      const through=smooth((t-3.02)/.62)
      dining.style.transform='scale('+(1+travel*(.12*through+.05*smooth((t-3.6)/.6)))+')'
      doors.style.transform='translate3d(0,'+(-9*through*travel)+'%,0) scale('+(1+travel*(open*.28+through*.55))+')'
      doors.style.opacity=1-through
      left.style.transform='translate3d('+(-100*open)+'%,0,0)'
      right.style.transform='translate3d('+(100*open)+'%,0,0)'
    }
    facade.style.visibility=t>4 && ascend<1?'visible':'hidden'
    if(t>4 && ascend<1)
    stack.style.transform=translate(position*100-(1-rise)*59+ascend*108)
    if(!(t>20.87&&t<23.18)){ pool.style.opacity=1; pool.style.transform=translate(101) }
    if(t>20.87&&t<23.18){
      pool.style.opacity=1-smooth((t-22.35)/.53)
      pool.style.transform=translate((ascend-1)*100)+' scale('+(1+.10*travel*(1-ascend)+.09*travel*smooth((t-21.7)/.6)*(1-retreat))+')'
    }
  }
  return {paint,fit}
}

