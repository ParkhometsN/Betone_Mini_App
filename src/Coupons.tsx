import {cloud,preview} from './cloud'
import {useEffect,useRef,useState} from 'react'
import type {Appointment} from './Countdown'
import {rub} from './Demo'
import './coupons.css'

type Wallet={prepared?:string;redeemed?:string[];first:boolean;friend:boolean;rewards:number;code:string;discount?:number;error?:string}
type Kind='first'|'friend'|'reward'|'invite'
const labels={first:'Первое посещение',friend:'По приглашению',reward:'За визит друга',invite:'Пригласи друга'}
const descriptions={
 first:'Скидка 20% на первый демовизит. Выберите купон в записи при завершении визита.',
 invite:'Друг получит скидку 500 ₽ на стрижку. Когда он завершит демовизит с этим купоном, вам тоже начислят скидку 500 ₽.',
 friend:'Выберите стрижку и примените купон при завершении демовизита. Друг тоже получит 500 ₽ скидки.',
 reward:'Ваш друг воспользовался приглашением. Примените скидку при завершении следующего демовизита.'
}
async function request(data:object={}):Promise<Wallet>{
 const initData=window.Telegram?.WebApp?.initData
 if(!import.meta.env.DEV||initData)return cloud<Wallet>('demo',{coupon:true,...data})
 let guest=localStorage.getItem('betone.demo.guest')
 if(!guest){guest=crypto.randomUUID();localStorage.setItem('betone.demo.guest',guest)}
 const r=await fetch(import.meta.env.DEV?'/api/local-coupon':'/api/demo-gift',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({coupon:true,initData,guest,...data})})
 if(!r.ok)throw Error()
 return r.json()
}
export const invitation=new URLSearchParams(location.search).get('invite')
function useWallet(invite?:string|null){
 const [wallet,set]=useState<Wallet>()
 const [error,warn]=useState('')
 useEffect(()=>{
  let live=true
  function refresh(){
   request({invite}).then(w=>{
    if(!live)return
    set(w);warn(w.error||'')
    if(invite){
     const url=new URL(location.href)
     url.searchParams.delete('invite')
     history.replaceState(null,'',url)
     invite=null
    }
   }).catch(()=>{if(live)warn('Не удалось загрузить купоны. Откройте профиль ещё раз.')})
  }
  refresh()
  window.addEventListener('focus',refresh)
  const id=setInterval(()=>{if(!document.hidden)refresh()},30000)
  return ()=>{live=false;clearInterval(id);window.removeEventListener('focus',refresh)}
 },[])
 return {wallet,error}
}
export function Coupons({book}:{book:()=>void}){
 const {wallet,error}=useWallet(new URLSearchParams(location.search).get('invite'))
 const dialog=useRef<HTMLDialogElement>(null)
 const [kind,pick]=useState<Kind>('first')
 const cards:Kind[]=[]
 if(wallet?.friend)cards.push('friend')
 if(wallet?.rewards)cards.push('reward')
 if(wallet?.first!==false)cards.push('first')
 cards.push('invite')
 const activeCount=cards.length
 for(const entry of wallet?.redeemed??[]){
  if(entry==='first'||entry==='friend'||entry==='reward')cards.push(entry)
 }
 const [spent,setSpent]=useState(false)
 const [sharing,setSharing]=useState(false)
 async function share(){
  if(!wallet)return
  const link=import.meta.env.DEV?location.origin+'/?invite='+wallet.code:'https://t.me/BetoneBarbershopApp_bot?start=invite_'+wallet.code
  const url='https://t.me/share/url?'+new URLSearchParams({url:link,text:'Приглашаю в BETONE! Тебе 500 ₽ скидки на стрижку по моему купону. Демо.'}).toString().replaceAll('+','%20')
  const tg=window.Telegram?.WebApp
  if(tg?.initData&&tg.shareMessage&&tg.isVersionAtLeast('8.0')){
   setSharing(true)
   try{
    const {prepared}=await request({prepareInvite:true})
    if(prepared){
     tg.shareMessage(prepared,ok=>{if(ok)dialog.current?.close()})
     return
    }
   }catch{/* Older clients can still share a link. */}
   finally{setSharing(false)}
  }
  if(tg?.initData&&tg.openTelegramLink)tg.openTelegramLink(url)
  else window.open(url,'_blank','noopener')
 }
 return <><section className="tickets" aria-label="Купоны">
  <div className="tickets-rail" key={cards.join()}>
   {cards.map((k,i)=><button key={k+i} className={'ticket '+k+(i>=activeCount?' used':'')} onClick={()=>{pick(k);setSpent(i>=activeCount);dialog.current?.showModal()}}>
    <span className="stub">
     <img className="coupon-logo" src="/btn.svg" alt="BETONE"/><em>BARBERSHOP</em>
     <span className="stub-line"><b>{k==='first'?'−20%':'−500 ₽'}</b>
      <span>{labels[k]}{i<activeCount&&k==='reward'&&wallet&&wallet.rewards>1?' × '+wallet.rewards:''}
       {i>=activeCount&&<small>Использован</small>}
      </span>
      {k==='invite'&&<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
       <path strokeLinecap="round" strokeLinejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5"/>
      </svg>}
     </span>
    </span>
    <i aria-hidden="true"/>
   </button>)}
  </div>{error&&<p role="status">{error}</p>}
 </section>
 <dialog ref={dialog} className="notice coupon-sheet">
  <h2>{labels[kind]}</h2><p>{spent?'Этот купон уже использован.':descriptions[kind]}</p>
  {kind==='invite'&&import.meta.env.DEV&&wallet&&<><p>Локальное демо. Откройте ссылку в другом профиле браузера.</p><a href={'/?invite='+wallet.code}>Тестовая ссылка</a></>}
  {spent?null:kind==='invite'?<button className="use-ticket" disabled={!wallet||sharing} onClick={import.meta.env.DEV?()=>navigator.clipboard.writeText(location.origin+"/?invite="+wallet?.code):share}>{import.meta.env.DEV?"Скопировать тестовую ссылку":sharing?"Готовим купон…":"Отправить в Telegram"}</button>:<button className="use-ticket" onClick={book}>Записаться</button>}
  <button onClick={()=>dialog.current?.close()}>Закрыть</button>
 </dialog></>
}
export function FinishVisit({item,done}:{item:Appointment;done:(v:Appointment)=>void}){
 const dialog=useRef<HTMLDialogElement>(null)
 const {wallet,error}=useWallet()
 const [choice,select]=useState('none')
 const [busy,lock]=useState(false)
 const [failure,warn]=useState('')
 const amount=Number(item.total.replace(/\D/g,''))
 const choices:[string,string,number][]=[['none','Без купона',0]]
 if(wallet?.first)choices.push(['first','Первое посещение · −20%',Math.round(amount/5)])
 if(wallet?.friend&&/стрижк/i.test(item.service))choices.push(['friend','По приглашению · −500 ₽',500])
 if(wallet?.rewards)choices.push(['reward','За визит друга · −500 ₽',500])
 const current=choices.find(c=>c[0]===choice)||choices[0]
 const price=(discount:number)=>(item.total.startsWith('от')?'от ':'')+rub(Math.max(0,amount-discount))
 async function finish(){
  lock(true)
  try{
   const w=await request({visit:item.start,service:item.service,amount,choice:current[0]})
   if(w.discount===undefined){warn(w.error||'Купон недоступен');return}
   done({...item,completed:true,discount:w.discount,total:price(w.discount)})
  }catch{warn('Не удалось завершить визит. Попробуйте ещё раз.')}finally{lock(false)}
 }
 return <><button className="master-action" onClick={()=>dialog.current?.showModal()}>Завершить демовизит</button>
 <dialog className="notice coupon-sheet" ref={dialog}><h2>Завершить визит?</h2>
 <p>Демо · без оплаты. Можно применить один купон.</p>
 {choices.map(([id,text])=><button key={id} aria-pressed={current[0]===id} onClick={()=>select(id)}>{text}</button>)}
 {wallet?.friend&&!/стрижк/i.test(item.service)&&<p>Для купона друга нужна стрижка.</p>}
 {(error||failure)&&<p role="status">{failure||error}</p>}
 <button disabled={busy||!wallet} className="use-ticket" onClick={finish}>Завершить · {price(current[2])}</button>
 <button disabled={busy} onClick={()=>dialog.current?.close()}>Назад</button></dialog></>
}
