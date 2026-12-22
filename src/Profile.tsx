import {Coupons} from './Coupons'
import {useRef} from 'react';
import {MasterPhoto} from './Countdown';
import JsBarcode from 'jsbarcode';
import {version} from '../package.json';
import {useEffect,useState,type ReactNode} from 'react';
import type {Appointment} from './Countdown';
import type {Page} from './Navigation';
import './profile.css';

const icons={
 about:'M12 22a10 10 0 1 1 0-20 10 10 0 1 1 0 20M12 11v6M12 7v.3',
 history:'M3 10a9 9 0 1 1 2 8M3 4v6h6m3-3v6l3 2',
 bell:'M4 17h16l-2-4V9a6 6 0 1 0-12 0v4Zm6 3q2 3 4 0M12 1v2',
 shops:'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 services:'M5 4h14M3 8h18M3 12h18l-2 9H5Z',
 staff:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0Z',
 visit:'M3 5h18v16H3ZM7 2v6m10-6v6M3 11h18m-14 5 3 2 6-5',
 home:'M2 11 12 2l10 9M5 9v12h14V9'
};
function Icon({name}:{name:keyof typeof icons}){
 return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]}/></svg>
}
function format(time:number,options:Intl.DateTimeFormatOptions){
 return new Intl.DateTimeFormat('ru-RU',{...options,timeZone:'Europe/Moscow'}).format(time);
}
export function Profile({visits,gifts,show,go,avatar,appointment,staff}:{visits:Appointment[];gifts:import("./Demo").Gift[];show:(v:Appointment)=>void;go:(page:Page)=>void;avatar:ReactNode;appointment?:Appointment;staff:()=>void}){
 const info=useRef<HTMLDialogElement>(null),barcode=useRef<HTMLDialogElement>(null),svg=useRef<SVGSVGElement>(null);
 const [now,setNow]=useState(Date.now);
 useEffect(()=>{
  const id=setInterval(()=>setNow(Date.now()),15000);
  return ()=>clearInterval(id);
 },[]);
 const user=window.Telegram?.WebApp?.initDataUnsafe?.user;
 const hour=Number(format(now,{hour:'2-digit',hourCycle:'h23'}));
 const greeting=hour<5?'Доброй ночи':hour<12?'Доброе утро':hour<18?'Добрый день':'Добрый вечер';
 const visit=appointment&&appointment.end>now?appointment:undefined;
 const month=format(now,{month:'short'}).replace('.','');
 const actions=[()=>go('shops'),()=>go('services'),staff];
 return <section className="account" aria-label="Профиль">
  <div className="account-top">
   <header><strong>{format(now,{day:'2-digit'})}</strong><span>{month}’{format(now,{year:'2-digit'})}<small>{format(now,{weekday:'long'})}</small></span></header>
   <h1>{greeting}{user?<>, {avatar}<b>{user.first_name}</b>.</>:'!'}<br/>
    {visit?<>Ваша следующая запись — <b>{format(visit.end,{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}</b>. Вас ждёт <b>{visit.master}</b>.</>:<>Выберите <button onClick={actions[0]}>барбершоп</button>, посмотрите <button onClick={actions[1]}>услуги</button> и познакомьтесь с <button onClick={staff}>мастерами</button>.</>}
   </h1>
   {visits.map(v=><button className="next-visit" key={v.start} onClick={()=>show(v)}><MasterPhoto item={v}/><span>{v.shop} · {format(v.end,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}<small>{v.master} · {v.total}</small></span></button>)}

  </div>
  <div className="account-list">
   <Coupons book={()=>go("services")}/>
   {gifts.map((g,i)=><button className="wallet" key={i} onClick={()=>{
     JsBarcode(svg.current!,g.code||'DEMO'+String(g.image.split('').reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0)|0,i)>>>0),{format:'CODE128',displayValue:false,height:100,margin:20})
     barcode.current?.showModal()
   }}><img src={g.image} alt=""/><span>Сертификат · {g.value}<small>Демо · {g.received?'Подарок':g.self?'Себе':'В подарок'}</small></span></button>)}
   {visit&&<button onClick={()=>go('appointment')}><Icon name="visit"/>{visit.service}<small>{format(visit.end,{hour:'2-digit',minute:'2-digit'})}</small></button>}
   <button onClick={()=>go('history')}><Icon name="history"/>История посещений<small>›</small></button>
   <button onClick={()=>go('alerts')}><Icon name="bell"/>Уведомления<small>›</small></button>
   <button onClick={()=>info.current?.showModal()}><Icon name="about"/>О приложении<small>›</small></button>
  </div>
  <dialog className="notice" ref={info} aria-label="О приложении">
   <h2>BETONE</h2><p>Версия {version} · {new Date().getFullYear()}</p>
   <button onClick={()=>info.current?.close()}>Закрыть</button>
   <small>Разработано <a href="https://t.me/pparhaty" target="_blank" rel="noreferrer">@pparhaty</a></small>
  </dialog>
  <dialog className="notice barcode" ref={barcode} aria-label="Штрихкод сертификата" onClick={()=>barcode.current?.close()}><svg ref={svg}/></dialog>
 </section>
}
