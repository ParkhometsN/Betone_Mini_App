import {useRef,useState} from 'react'
import {createPortal} from 'react-dom'

export function Phone({phone,label='Позвонить'}:{phone:string;label?:string}){
 const ref=useRef<HTMLDialogElement>(null)
 const [copy,setCopy]=useState('Скопировать номер')
 const number=phone.replace(/[^+0-9]/g,'')
 const href='tel:'+number
 const external=location.origin+'/call.html#'+number
 return <>
  <a href={href} onClick={()=>{
   setCopy('Скопировать номер')
   ref.current?.showModal()
  }}>{label}</a>
  {createPortal(<dialog className="notice phone-options" ref={ref}>
   <a href={href}>{number}</a>
   <p>Если звонок не открылся, откройте номер в браузере или скопируйте его.</p>
   <a href={external} target="_blank" rel="noreferrer" onClick={e=>{
    const tg=window.Telegram?.WebApp
    if(tg?.initData&&tg.openLink){e.preventDefault();tg.openLink(external)}
   }}>Открыть в браузере ↗</a>
   <button onClick={async()=>{
    try{await navigator.clipboard.writeText(number);setCopy('Номер скопирован')}
    catch{setCopy('Удерживайте номер, чтобы скопировать')}
   }}>{copy}</button>
   <button onClick={()=>ref.current?.close()}>Закрыть</button>
  </dialog>,document.body)}
 </>
}
