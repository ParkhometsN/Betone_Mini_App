import {cloud,preview} from './cloud'
import {useEffect,useRef,useState} from 'react';
import './gifts.css';

type Design={id:string;src:string};
import {DesignWheel} from './DesignWheel';
import {giftLink} from './GiftLink';
import {rub} from './Demo';
const amounts=[2000,3000,5000,7000,10000];

const steps=['Дизайн','Номинал','Кому','Итог'];
export function Gifts({save,homePage}:{homePage:()=>void;save:(g:import('./Demo').Gift)=>void}){
 const user=window.Telegram?.WebApp?.initDataUnsafe?.user;
 const tag=user?.username?'@'+user.username:user?.first_name||'';


 const modal=useRef<HTMLDialogElement>(null);
 const catalog={styles:[{"src": "/upload/resize_cache/iblock/a21/756_458_1/r6bvi1d6b8nyk2b9jkg18ea6iuxiaupj.jpg", "id": "0"}, {"src": "/upload/resize_cache/iblock/ff5/756_458_1/xrm24d35rny0i2ylfnwfkngq0ytzg8fo.jpg", "id": "1"}, {"src": "/upload/resize_cache/iblock/853/756_458_1/g7s36tkn0b262ygp36xcc0cws5wlfdcv.JPG", "id": "2"}, {"src": "/upload/resize_cache/iblock/7eb/756_458_1/24jen935o9ukpxj5o1nvg7nae8esj4kq.JPG", "id": "3"}, {"src": "/upload/resize_cache/iblock/8a0/756_458_1/6ksmpdjw2y37gnt283vvzgjys8p5ytj0.JPG", "id": "4"}, {"src": "/upload/resize_cache/iblock/6bb/756_458_1/dcmkt4ynloxxxnqr5ogfpp6p4l6u3csf.JPG", "id": "5"}, {"src": "/upload/resize_cache/iblock/9c0/756_458_1/msobx6c9d4lxtju5i0vr5k972n6z4e5j.jpg", "id": "6"}, {"src": "/upload/resize_cache/iblock/40f/756_458_1/pbaq6q3djmaazcln6egnbmtt3lie6jga.JPG", "id": "7"}, {"src": "/upload/resize_cache/iblock/378/756_458_1/ldmfcaq2kuvm06c6rmtmbuxi516wjkt2.JPG", "id": "8"}, {"src": "/upload/resize_cache/iblock/719/756_458_1/6xpmbirsfqryh3c0z2l59b8jlmm0eb79.JPG", "id": "9"}, {"src": "/upload/resize_cache/iblock/318/756_458_1/sgl8g16hbpaeijfife5mmtuykhzlf6dx.jpg", "id": "10"}, {"src": "/upload/resize_cache/iblock/98a/756_458_1/yxy5ugsc4jghc4rziqkijutxhz0scehn.JPG", "id": "11"}, {"src": "/upload/resize_cache/iblock/aae/756_458_1/pfi4c5cxcpd3au2ze15zp15i1wr302g2.jpg", "id": "12"}, {"src": "/upload/resize_cache/iblock/747/756_458_1/etuog72q77ssyb2h6s61n88so1e5lvai.jpg", "id": "13"}, {"src": "/upload/resize_cache/iblock/dc2/756_458_1/1tc8j24pz5jtozzj3yjuxoif40zmrubc.JPG", "id": "14"}, {"src": "/upload/resize_cache/iblock/fbe/756_458_1/pye351vu629u3r1856ofaseud37ocqhz.png", "id": "15"}, {"src": "/upload/resize_cache/iblock/401/756_458_1/03b1spkhd4yf8aifvdgpd368nbyq4ghq.png", "id": "16"}, {"src": "/upload/resize_cache/iblock/154/756_458_1/twga7bypx1ey2hobdej8ublyzg0xwrtg.png", "id": "17"}, {"src": "/upload/resize_cache/iblock/f02/756_458_1/mflid42biv8zl0xx2r1lm1v66k0a89aq.png", "id": "18"}, {"src": "/upload/resize_cache/iblock/f61/756_458_1/x8iz827yclad8qkpn4s0d0il6myrn64z.png", "id": "19"}]};
 const [style,pick]=useState(0),[amount,select]=useState("2000"),[step,go]=useState(0);
 const [custom,setCustom]=useState(false),[opened,setOpened]=useState(false);const [self,setSelf]=useState(false),[error,fail]=useState('');
 const [name,setName]=useState(''),[message,setMessage]=useState(''),[link,setLink]=useState('');
 const design=catalog?.styles[style],sum=Number(amount);
 const valid=Number.isSafeInteger(sum)&&sum>0;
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
  modal.current?.close();save({image:preview(design.src),value:rub(sum),self,code})
 }
 return <>
  <section className="gift-gallery"><h2>Подарочные сертификаты</h2>
   <button className="one-gift" onClick={start}><img src={preview(home.src)} alt="Сертификат BETONE"/><span>Выбрать дизайн ↗</span></button>
  </section>
  <dialog onClose={()=>setOpened(false)} ref={modal} className={step===0?'giftbox choosing':'giftbox'} onCancel={e=>{if(step&&step<4){e.preventDefault();change(step-1)}}} aria-label="Электронный сертификат">
   <header><button onClick={()=>step&&step<4?change(step-1):modal.current?.close()} aria-label="К предыдущему шагу">‹</button><strong>Электронный сертификат</strong><button aria-label="Закрыть" onClick={()=>modal.current?.close()}>×</button></header>
   <div className="giftsteps">{steps.map((s,i)=><button key={s} disabled={i>=step||step===4} aria-current={i===step?'step':undefined} onClick={()=>change(i)}>{s}</button>)}</div>
   {catalog&&design?<><section>
    {step!==0&&<img className="giftpreview" src={preview(design.src)} alt={'Дизайн '+(style+1)}/>}
    <h2>{['Выберите дизайн','Выберите номинал','Кому отправить?','Проверьте заказ','Подарок готов!'][step]}</h2>
    {opened&&step===0&&<DesignWheel images={catalog.styles.map(d=>preview(d.src))} index={style} select={pick}/>}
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
