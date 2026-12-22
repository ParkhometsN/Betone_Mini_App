import {FinishVisit} from './Coupons'
import {Phone} from './Phone';
import {useEffect,useState} from 'react';
export type Appointment={completed?:boolean;discount?:number;total:string;start:number;end:number;address:string;shop:string;service:string;master:string;phone:string;lat:number;lon:number};
export function Countdown({visits,onOpen,onBook}:{visits:Appointment[];onOpen:(visit:Appointment)=>void;onBook:()=>void}){
 const [now,tick]=useState(Date.now);
 useEffect(()=>{
  const id=setInterval(()=>tick(Date.now()),1000);
  return ()=>clearInterval(id);
 },[]);
 const appointment=visits.find(v=>v.end>now)
 if(!appointment)return <button className="timer timer-empty" onClick={onBook}>
  <span className="master-face" aria-hidden="true">
   <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
    <rect x="3" y="5" width="18" height="16" rx="4"/><path d="M7 3v4m10-4v4M3 10h18m-9 3v5m-2.5-2.5h5"/>
   </svg>
  </span>
  <span>Нет предстоящих записей<strong>Записаться</strong></span>
  <span className="book-arrow" aria-hidden="true">→</span>
 </button>
 const {start,end}=appointment;
 const left=Math.ceil((end-now)/60000);

 const progress=Math.max(0,Math.min(1,(now-start)/(end-start)));
 const remaining=left>=1440?Math.floor(left/1440)+' д '+Math.floor(left%1440/60)+' ч':left>=60?Math.floor(left/60)+' ч '+left%60+' м':left+' мин';
 return <button className="timer" aria-label={'До стрижки '+remaining+'. Открыть запись'} onClick={()=>onOpen(appointment)}>
   <MasterPhoto key={appointment.address+appointment.master} item={appointment}/>
   <span className="demo-label">Демо · {new Date(end).toLocaleString('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})} · {appointment.master} · {appointment.total}</span><span className="track"><span className="fill" style={{width:progress*100+'%'}}/>
    <span className="marker" style={{left:'calc('+progress*100+'% + '+(24-48*progress)+'px)'}}>
     <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M10 5v5l3 2"/></svg>{Math.floor(progress*100)}
    </span>
   </span>
   <span className="estimate">~{remaining.replace(" мин","м")}</span>
 </button>
}
import shops from './shops.json';
import {useRef} from 'react';
const branchFor=(item:Appointment)=>shops.find(s=>s.address===item.address);
export function MasterPhoto({item}:{item:Appointment}){
 const src=branchFor(item)?.team.find(p=>p.name===item.master)?.image;
 const [failed,setFailed]=useState(false);
 return src&&!failed?<img className="master-face" src={src} alt={item.master} onError={()=>setFailed(true)}/>:<span className="master-face">BTN.</span>
}
export function Visit({item,back,cancel,done}:{done:(v:Appointment)=>void;item:Appointment;back:()=>void;cancel:()=>void}){
 const confirm=useRef<HTMLDialogElement>(null);
 const date=new Intl.DateTimeFormat('ru',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'}).format(item.end);
 return <>
  <div className="visit-cover"><img src={branchFor(item)?.image} alt={item.shop}/><button aria-label="Главная" onClick={back}>‹</button></div>
  <div className="visit-info">
   <MasterPhoto item={item}/>
   <div className="visit-head"><div><strong>{item.master}</strong><small>{item.shop}</small></div>
    <Phone phone={item.phone}/>
    <a target="_blank" rel="noreferrer" href={'https://yandex.ru/maps/?rtext=~'+item.lat+','+item.lon+'&rtt=auto'}>Маршрут ↗</a>
    <CalendarAction item={item}/></div>
   <h2>{date}</h2><p>{item.address}</p>
   <div className="row"><span>{item.service}</span><b>{item.total}</b></div>
   <p>Демозапись · Время в филиале не забронировано.</p>
   {item.completed?<p>Визит завершён{item.discount?' · Скидка '+item.discount+' ₽':''}</p>:<FinishVisit item={item} done={done}/>}
   {!item.completed&&item.end>Date.now()&&<button className="cancel-visit" onClick={()=>confirm.current?.showModal()}>Отменить запись</button>}
  </div>
  <dialog className="notice" ref={confirm}><h2>Отменить запись?</h2><p>{date} · {item.master}</p>
   <button className="cancel-visit" onClick={cancel}>Да, отменить</button><button onClick={()=>confirm.current?.close()}>Оставить запись</button>
  </dialog>
 </>
}
function calendarFile(item:Appointment){
 const stamp=(n:number)=>new Date(n).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
 const clean=(t:string)=>t.replace(/([\\,;])/g,'\\$1').replace(/[\r\n]+/g,' ')
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//BETONE//RU','BEGIN:VEVENT','UID:'+item.start+'@betone','DTSTAMP:'+stamp(item.start),'DTSTART:'+stamp(item.end),'DTEND:'+stamp(item.end+3600000),'SUMMARY:'+clean(item.service+' · '+item.master+' · BETONE (демо)'),'LOCATION:'+clean(item.address),'DESCRIPTION:'+clean(item.shop+' · '+item.total+' · Без брони'),'END:VEVENT','END:VCALENDAR','']
 return 'data:text/calendar;charset=utf-8,'+encodeURIComponent(lines.join('\r\n'))
}
function CalendarAction({item}:{item:Appointment}){
 const ref=useRef<HTMLDialogElement>(null)
 const tg=window.Telegram?.WebApp

 const ios=tg?.platform==='ios'||/iPhone|iPad/i.test(navigator.userAgent)
 const stamp=(n:number)=>new Date(n).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
 const google='https://calendar.google.com/calendar/render?'+new URLSearchParams({
  action:'TEMPLATE',text:item.service+' · '+item.master+' · BETONE (демо)',
  dates:stamp(item.end)+'/'+stamp(item.end+3600000),location:item.address,
  details:item.shop+' · '+item.master+' · '+item.total+' · Демозапись без брони'
 })
 function open(event:React.MouseEvent<HTMLAnchorElement>){
  ref.current?.close()
  if(event.currentTarget.protocol==='data:'){event.currentTarget.download='betone.ics';return}
  if(tg?.initData&&tg.openLink&&tg.isVersionAtLeast('6.1')){
   event.preventDefault()
   try{tg.openLink(event.currentTarget.href)}catch{window.open(event.currentTarget.href,'_blank')}
  }
 }
 const [file,setFile]=useState<File>()
 useEffect(()=>{
  if(!ios||!navigator.canShare)return
  const controller=new AbortController()
  fetch(calendarFile(item),{signal:controller.signal}).then(async res=>{
   if(!res.ok||!res.headers.get('content-type')?.startsWith('text/calendar'))return
   const calendar=new File([await res.blob()],'betone.ics',{type:'text/calendar'})
   if(navigator.canShare({files:[calendar]}))setFile(calendar)
  }).catch(()=>{})
  return ()=>controller.abort()
 },[item,ios])
 if(ios)return <>
  <button className="calendar-add" onClick={async()=>{
   if(file){
    try{await navigator.share({files:[file]});return}
    catch(err){if(err instanceof Error&&err.name==='AbortError')return}
   }
   ref.current?.showModal()
  }}>Добавить в календарь</button>
  <dialog className="notice" ref={ref}>
   <h2>Календарь iPhone</h2>
   <p>{item.service} · {item.master}</p>
   <p>Откройте готовое событие и подтвердите добавление в календарь.</p>
   <a href={calendarFile(item)} onClick={open}>Открыть событие (.ics)</a>
   <button onClick={()=>ref.current?.close()}>Закрыть</button>
  </dialog>
 </>
 return <>
  <button className="calendar-add" onClick={()=>ref.current?.showModal()}>Добавить в календарь</button>
  <dialog className="notice" ref={ref}>
   <h2>Добавить в календарь</h2>
   <p>{item.service} · {item.master}</p>
   <a href={calendarFile(item)} download="betone.ics" onClick={open}>Системный календарь (.ics)</a>
   <a href={google} target="_blank" rel="noreferrer" onClick={open}>Google Календарь</a>
   <button onClick={()=>ref.current?.close()}>Закрыть</button>
  </dialog>
 </>
}
