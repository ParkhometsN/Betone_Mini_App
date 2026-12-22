import {useState,useEffect} from 'react'
import type {Appointment} from './Countdown'
import categories from './categories.json'
import shops from './shops.json'
import './demo.css'
export const regions={north:'Север',south:'Юг',west:'Запад',east:'Восток',center:'Центр'}
type Shop=typeof shops[number]
export const rows=categories.flatMap(c=>c.rows.map(x=>({...x,category:c.title})))
export const levels=['Мастер','Топ-мастер','Мастер-эксперт']
export const levelOf=(role:string)=>/эксперт/i.test(role)?2:/топ/i.test(role)?1:0
export function priceFor(shop:Shop,name:string,level:number){
 const rates:Record<string,string[]|undefined>=shop.rates
 return (rates[name]||rows.find(x=>x.name===name)?.prices||[])[level]||''
}
export const rub=(n:number)=>n.toLocaleString('ru-RU')+' ₽'
export const msk=(n:number,opts:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat('ru-RU',{...opts,timeZone:'Europe/Moscow'}).format(n)
export type Gift={image:string;value:string;self:boolean;code?:string;received?:boolean}
export function useSaved<T>(key:string,initial:T){
 const id='betone.demo.'+(window.Telegram?.WebApp?.initDataUnsafe?.user?.id||'browser')+'.'+key
 const [value,set]=useState<T>(()=>{try{return JSON.parse(localStorage.getItem(id)||'null')??initial}catch{return initial}})
 useEffect(()=>{try{localStorage.setItem(id,JSON.stringify(value))}catch{}},[id,value])
 return [value,set] as const
}
export function Slots({slot,pick,services,shop,master,names,total,confirm,back,open,occupied}:{slot:number;pick:(t:number)=>void;services:()=>void;shop:Shop;master:string;names:string[];total:string;confirm:(a:Appointment)=>void;back:()=>void;open:()=>void;occupied:Appointment[]}){
 const now=Date.now(),midnight=Math.floor((now+10800000)/86400000)*86400000-10800000
 const [day,setDay]=useState(slot>now?Math.floor((slot-midnight)/86400000):now>=midnight+21*3600000?1:0)
 const start=midnight+day*86400000
 const hours=Array.from({length:12},(_,i)=>start+(10+i)*3600000).filter(t=>t>now&&!occupied.some(a=>a.end===t))
 return <><button className="back-link" onClick={back}>‹ К филиалу</button>
 <div className="calendar"><header><h1>{msk(start,{weekday:'short'})}</h1><span>{msk(start,{day:'numeric',month:'long'})}</span></header>
 <div className="week">{Array.from({length:7},(_,i)=><button key={i} aria-pressed={day===i} onClick={()=>{setDay(i);pick(0)}}>{msk(midnight+i*86400000,{day:'numeric'})}<small>{msk(midnight+i*86400000,{weekday:'short'})}</small></button>)}</div>
 <h2>{shop.title}</h2><button className="retry" onClick={open}>{master} · Изменить мастера</button>
 {names.length>0&&<><p>{names.join(' · ')}</p><h3>{total}</h3></>}
 <p className="note">Деморасписание · МСК. Время в филиале не бронируется.</p>
 {!hours.length&&<p>Выберите другой день</p>}
 {['Утро','День','Вечер'].map((title,i)=>{
 const times=hours.filter(t=>{const h=(t-start)/3600000;return i===(h<12?0:h<18?1:2)})
 return times.length>0&&<div className="period" key={title}><h3>{title}</h3><div>{times.map(t=><button key={t} aria-pressed={slot===t} onClick={()=>pick(t)}>{msk(t,{hour:'2-digit',minute:'2-digit'})}</button>)}</div></div>})}
 <button className="master-action" disabled={!hours.includes(slot)} onClick={()=>{
 if(!names.length){services();return}
 if(slot<=Date.now()){pick(0);return}
 confirm({start:Date.now(),end:slot,service:names.join(', '),shop:shop.title,master,total,address:shop.address,lat:shop.coords[0],lon:shop.coords[1],phone:shop.phone})
 }}>{names.length?'Подтвердить демозапись':'Выбрать услуги'}</button></div></>
}
