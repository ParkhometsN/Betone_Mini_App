import {useEffect,useRef,useState} from 'react';
import './gifts.css';

type Design={id:string;src:string};
import {DesignWheel} from './DesignWheel';
import {giftLink} from './GiftLink';
import {rub} from './Demo';
const amounts=[2000,3000,5000,7000,10000];
const site='https://betonebarber.ru';
const steps=['Дизайн','Номинал','Кому','Итог'];
export function Gifts({save,homePage}:{homePage:()=>void;save:(g:import('./Demo').Gift)=>void}){
 const user=window.Telegram?.WebApp?.initDataUnsafe?.user;
 const tag=user?.username?'@'+user.username:user?.first_name||'';


 const modal=useRef<HTMLDialogElement>(null);
 const [retry,reload]=useState(0);
 const [catalog,setCatalog]=useState<{styles:Design[]}>();
 const [style,pick]=useState(0),[amount,select]=useState("2000"),[step,go]=useState(0);
 const [custom,setCustom]=useState(false),[opened,setOpened]=useState(false);const [self,setSelf]=useState(false),[error,fail]=useState('');
 const [name,setName]=useState(''),[message,setMessage]=useState(''),[link,setLink]=useState('');
 const design=catalog?.styles[style],sum=Number(amount);
 const valid=Number.isSafeInteger(sum)&&sum>0;
 useEffect(()=>{
  const controller=new AbortController();
  fetch('/api/certificates',{signal:controller.signal}).then(r=>r.json()).then(([a])=>{
   if(!a.style?.length)throw Error();
   setCatalog({styles:a.style});
  }).catch(()=>{if(!controller.signal.aborted)fail('Не удалось загрузить сертификаты.')});
  return ()=>controller.abort();
 },[retry]);
 const home=catalog?.styles.find(d=>d.id==='5322')||catalog?.styles[0];
 function start(){
  if(!catalog||!home)return;
  setOpened(true);setCustom(false);setName(tag);setLink('');setMessage('');setSelf(true);
  pick(catalog.styles.indexOf(home));select("2000");change(0);modal.current?.showModal();
 }
 function change(n:number){go(n);fail('');modal.current?.scrollTo(0,0)}
 const [busy,wait]=useState(false),[prepared,prepare]=useState<string>()
 function finish(){modal.current?.close();homePage()}
 async function next(){
  if(!design)return;
  if(step===1&&!valid)return fail('Введите положительную сумму в целых рублях.');
  if(step<3)return change(step+1);
  if(step===4){
   const url='https://t.me/share/url?'+new URLSearchParams({url:link,text:'Поздравляем! Вам подарили демосертификат BETONE на '+rub(sum)}).toString().replaceAll('+','%20');
   const tg=window.Telegram?.WebApp;
   if(prepared&&tg?.shareMessage){
    try{tg.shareMessage(prepared,ok=>{if(ok)finish()});return}catch{prepare(undefined)}
   }
   if(tg?.initData&&tg.openTelegramLink)tg.openTelegramLink(url);
   else window.open(url,'_blank','noopener,noreferrer');
   finish()
   return
  }
  const code='DEMO'+String(crypto.getRandomValues(new Uint32Array(1))[0]).padStart(10,'0');
  if(!self){
   wait(true)
   try{
    const result=await giftLink(design.src,sum,code,message.trim())
    if(modal.current?.open){setLink(result.link);prepare(result.prepared);change(4)}
   }catch{fail('Не удалось создать ссылку. Попробуйте ещё раз.')}
   finally{wait(false)}
   return
  }
  modal.current?.close();save({image:site+design.src,value:rub(sum),self,code})
 }
 return <>
  <section className="gift-gallery"><h2>Подарочные сертификаты</h2>
   {home?<button className="one-gift" onClick={start}><img src={site+home.src} alt="Оформить электронный сертификат BTN MAN"/><span>Выбрать дизайн ↗</span></button>:error?<button className="retry" onClick={()=>{fail('');reload(retry+1)}}>Повторить загрузку</button>:<p>Загружаем дизайны…</p>}
  </section>
  <dialog onClose={()=>setOpened(false)} ref={modal} className={step===0?'giftbox choosing':'giftbox'} onCancel={e=>{if(step&&step<4){e.preventDefault();change(step-1)}}} aria-label="Электронный сертификат">
   <header><button onClick={()=>step&&step<4?change(step-1):modal.current?.close()} aria-label="К предыдущему шагу">‹</button><strong>Электронный сертификат</strong><button aria-label="Закрыть" onClick={()=>modal.current?.close()}>×</button></header>
   <div className="giftsteps">{steps.map((s,i)=><button key={s} disabled={i>=step||step===4} aria-current={i===step?'step':undefined} onClick={()=>change(i)}>{s}</button>)}</div>
   {catalog&&design?<><section>
    {step!==0&&<img className="giftpreview" src={site+design.src} alt={'Дизайн '+(style+1)}/>}
    <h2>{['Выберите дизайн','Выберите номинал','Кому отправить?','Проверьте заказ','Подарок готов!'][step]}</h2>
    {opened&&step===0&&<DesignWheel images={catalog.styles.map(d=>site+d.src)} index={style} select={pick}/>}
    {step===1&&<>
     <div className="amounts">{amounts.map(n=><button key={n} aria-pressed={sum===n} onClick={()=>{setCustom(false);select(String(n));fail('')}}>{rub(n)}</button>)}</div>
     <label>Своя сумма, ₽<input inputMode="numeric" placeholder="Введите сумму" value={custom?amount:''} onChange={e=>{setCustom(true);select(e.target.value.replace(/[^0-9]/g,''));fail('')}}/></label>
    </>}
    {step===2&&<>
     <div className="amounts targets">{['Себе','В подарок'].map((s,i)=><button key={s} aria-pressed={self===(i===0)} onClick={()=>{setSelf(i===0);setName(i?'':tag)}}>{s}</button>)}</div>
     {self?<label>Имя получателя<input value={name} maxLength={70} onChange={e=>setName(e.target.value)}/></label>:<>
      <p>Получателя выберете в Telegram после демооплаты.</p>
      <label>Поздравление · необязательно<textarea maxLength={500} value={message} onChange={e=>setMessage(e.target.value)}/></label></>}
    </>}
    {step===3&&<><h2>{rub(sum)}</h2><p>{self?'Себе':'В подарок'} {self?name:message}</p><p>Демооплата без списания денег. Сертификат нельзя использовать в филиале.</p></>}
    {step===4&&<><p>{rub(sum)} · Демосертификат</p><p>Выберите чат и подтвердите отправку. Поздравление и подарок доступны каждому, у кого есть ссылка. Ссылка действует 30 дней.</p>
     <button className="retry" onClick={async()=>{try{await navigator.clipboard.writeText(link);fail('Ссылка скопирована')}catch{fail(link)}}}>Скопировать ссылку</button></>}
   </section></>:!error&&<p>Загружаем дизайны…</p>}
   <footer>{error&&<p role="status">{error}</p>}
    {step>0&&step<4&&<button className="gift-back" disabled={busy} onClick={()=>change(step-1)}>Назад</button>}
    {catalog&&design&&<button disabled={busy} onClick={next}>{busy?'Готовим подарок…':''}{!busy&&(step===4?'Отправить подарок в Telegram':step===3?'Оплатить · демо':step===2?'Проверить заказ':step===1&&valid?'Далее · '+rub(sum):'Далее')}</button>}
   </footer>
  </dialog>
 </>
}
