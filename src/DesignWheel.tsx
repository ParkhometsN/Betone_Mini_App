import {useLayoutEffect,useRef} from 'react'
export function DesignWheel({images,index,select}:{images:string[],index:number,select:(i:number)=>void}){
 const ref=useRef<HTMLDivElement>(null)
 const current=useRef(index)
 useLayoutEffect(()=>{
  const list=ref.current!
  let unit=0
  const motion=matchMedia('(prefers-reduced-motion: no-preference)')
  const cards=Array.from(list.querySelectorAll('img'))
  function scroll(){
   if(!unit)return
   // Position and zoom share one continuous curve, including during native snapping.
   const position=list.scrollTop/unit
   cards.forEach((card,i)=>{
    const d=Math.max(-2.2,Math.min(2.2,i-position))
    const focus=Math.exp(-2.8*d*d)
    card.style.transform=motion.matches
     ?`translate3d(${-14*d*d}%,0,0) rotate(${13*d}deg) scale(${.91+.19*focus})`
     :'none'
    card.style.opacity=String(.64+.36*focus)
   })
   const active=Math.min(list.childElementCount-1,Math.max(0,Math.round(list.scrollTop/unit)))
   if(current.current!==active){current.current=active;select(active)}

  }
  function resize(){
   const height=list.firstElementChild?.getBoundingClientRect().height
   if(!height||height===unit)return
   unit=height
   list.scrollTop=current.current*unit
   scroll()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(list)
  list.addEventListener('scroll',scroll,{passive:true})
  motion.addEventListener('change',scroll)
  resize()
  return ()=>{observer.disconnect();motion.removeEventListener('change',scroll);list.removeEventListener('scroll',scroll)}
 },[select])
 return <><div className="design-wheel" ref={ref}>
  {images.map((src,i)=><button key={src} aria-pressed={i===index} onClick={()=>{const list=ref.current!;list.scrollTo({top:i*list.children[0].getBoundingClientRect().height,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}}>
   <img src={src} decoding="async" alt={'Дизайн '+(i+1)}/>
  </button>)}
 </div><div className="scale" aria-hidden="true">{images.map((src,i)=><i key={src} className={index===i?'current':''}/>)}</div></>
}
