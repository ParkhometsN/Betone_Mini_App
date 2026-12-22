import {invitation} from './Coupons'
import {Phone} from './Phone';
import {Incoming} from './GiftLink';
import categories from './categories.json';
import {Slots,rows,priceFor,levelOf,levels,regions,useSaved,rub,msk,type Gift} from './Demo';
import type {Appointment} from './Countdown';
import {Countdown,Visit} from './Countdown';
import {Gifts} from "./Gifts";
import {ShopMap} from './ShopMap';
import {BranchHero,ChoiceIcon} from './BranchHero';
import './times.css';
import {Promotions} from './Promotions';
import {Lookbook} from './Lookbook';
import {Preferences} from './Preferences';
import './directory.css';
import {Profile} from './Profile';
import {Navigation,pin,type Page} from './Navigation';
import {useMemo,useLayoutEffect,useEffect,useState,useRef, type KeyboardEvent} from 'react';
import shops from './shops.json';
type Staff=typeof shops[number]['team'][number];
const cover=(shop:typeof shops[number])=>shop.image;
function Photo({src}:{src:string}){
 return <div className="branch-cover">{src&&<img loading="lazy" src={src} alt="" onError={e=>e.currentTarget.hidden=true}/>}</div>
}
function Arrow(){return <svg width="18" height="20" viewBox="0 0 18 20" fill="none" aria-hidden="true"><path d="M2 10h13M9 4l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
export function App(){
 const [query,setQuery]=useState('');
 const normalize=(text:string)=>text.toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9]/g,'');
 const [mapView,setMapView]=useState(false);
 const [area,setArea]=useState('');
 const [visits,saveVisits]=useSaved<Appointment[]>('visits',[]);
 const [gifts,saveGifts]=useSaved<Gift[]>('gifts',[]);
 const [linkedTime]=useState(()=>Number(new URLSearchParams(location.search).get('visit')))
 const [detail,showVisit]=useState<Appointment|undefined>(()=>visits.find(v=>v.end===linkedTime));
 const [status,setStatus]=useState('');
 const [now,tick]=useState(Date.now);
 useEffect(()=>{const id=setInterval(()=>tick(Date.now()),15000);return ()=>clearInterval(id)},[]);
 const upcoming=visits.filter(v=>!v.completed&&v.end>now).sort((a,b)=>a.end-b.end);
 const filtered=useMemo(()=>shops.filter(item=>(!area||item.regions.includes(area))&&normalize(item.title+item.address).includes(normalize(query))),[query,area]);
 const carousel=useRef<HTMLDivElement>(null);
 const content=useRef<HTMLDivElement>(null);
 const dialog=useRef<HTMLDialogElement>(null);
 const [shop,selectShop]=useState(shops[0]);
 const [panel,setPanel]=useState<'staff'|Staff>('staff');
 const [fromBranch,setFromBranch]=useState(false);
 const [page,setPage]=useState<Page>(linkedTime?(detail?'appointment':'history'):invitation?'profile':'home');
 const [avatarError,setAvatarError]=useState(false);
 const [slot,pickSlot]=useState(0);
 const [selected,choose]=useState<string[]>([]);
 const [person,setPerson]=useState<Staff|null>();
 const [tier,setTier]=useState(0);
 const amount=selected.reduce((sum,n)=>sum+Number(priceFor(shop,n,tier).replace(/\s/g,'').match(/\d+/)?.[0]||0),0);
 const total=(selected.some(n=>/от|до/i.test(priceFor(shop,n,tier)))?'от ':'')+rub(amount);
 function confirm(a:Appointment){
  pickSlot(0);saveVisits([a,...visits]);showVisit(a);go('appointment');choose([]);setPerson(undefined);setTier(0)
  const initData=window.Telegram?.WebApp?.initData;
  if(!initData){setStatus('Сохранено на этом устройстве. Уведомления доступны при записи из Telegram.');return}
  setStatus('Отправляем подтверждение…')
  fetch('/api/demo-visit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData,branch:shop.id,names:selected,master:a.master,time:a.end,tier})}).then(r=>setStatus(r.ok?'Подтверждение отправлено в Telegram.':'Запись сохранена. Не удалось отправить сообщение в Telegram.')).catch(()=>setStatus('Нет связи с Telegram. Запись сохранена.'))
 }
 const [category,setCategory]=useState('');
 function go(next:Page){
  setCategory('');if(next!=='shops')setArea('');
  if(next!=='branch'&&next!=='shops')setQuery('');
  setPage(next);
  content.current?.scrollTo(0,0);
  if(next==='home')carousel.current?.scrollTo(0,0);
 }
 const origin=useRef<DOMRect|null>(null);
 useLayoutEffect(()=>{
  const rect=origin.current;
  origin.current=null;
  const hero=content.current?.querySelector<HTMLElement>('.branch-hero');
  if(!rect||!hero||!hero.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const scale=rect.width/hero.offsetWidth;
  const y=rect.top+(rect.height-hero.offsetHeight*scale)/2;
  const motion=hero.animate([
   {transform:'translate3d('+rect.left+'px,'+y+'px,0) scale('+scale+')'},
   {transform:'translate3d(0,0,0) scale(1)'}
  ],{duration:280,easing:'cubic-bezier(.18,.8,.24,1)'});
  return ()=>motion.cancel();
 },[page]);
 function visit(item:typeof shop,source:HTMLElement){
  origin.current=source.getBoundingClientRect();
   if(shop.id!==item.id){pickSlot(0);setPerson(undefined);setTier(0);choose(selected.filter(n=>Object.hasOwn(item.rates,n)))}
   selectShop(item);go('branch')
 }
 useEffect(()=>{
  const tg=window.Telegram?.WebApp;
  if(!tg?.isVersionAtLeast('6.1'))return;
  if(tg.isVersionAtLeast('6.9'))tg.setHeaderColor?.(page==='home'||page==='appointment'||page==='times'?'#ffffff':'#101010');
  if(tg.isVersionAtLeast('7.10'))tg.setBottomBarColor?.(page==='branch'?'#161417':'#ffffff');
  const back=()=>{
   if(dialog.current?.open){if(panel==='staff')dialog.current.close();else setPanel('staff');return}
   go(page==='times'?'branch':page==='alerts'||page==='history'?'profile':page==='branch'?'shops':page==='services'&&fromBranch?'branch':'home');
  };
  if(page==='home')tg.BackButton.hide();else tg.BackButton.show();
  tg.BackButton.onClick(back);
  return ()=>tg.BackButton.offClick(back);
 },[page,fromBranch,panel]);
 const cardRect=useRef<DOMRect|null>(null);
 const gridScroll=useRef(0);
 useLayoutEffect(()=>{
  const el=dialog.current;
  if(!el?.open)return;
  el.scrollTop=panel==='staff'?gridScroll.current:0;
  const hero=el.querySelector<HTMLElement>('.artist-photo');
  const from=cardRect.current;
  if(!hero||!from||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const to=hero.getBoundingClientRect();
  hero.animate([{transform:'translate('+(from.left-to.left)+'px,'+(from.top-to.top)+'px) scale('+from.width/to.width+')',borderRadius:'36px'},{transform:'none',borderRadius:'0'}],{duration:300,easing:'cubic-bezier(.18,.8,.24,1)'});
 },[panel]);
 function open(view:typeof panel){
  if(view==='staff')gridScroll.current=0;
  setPanel(view);
  dialog.current?.showModal();
  dialog.current?.scrollTo(0,0);
 }
 const user=window.Telegram?.WebApp?.initDataUnsafe?.user;
 const initials=user?`${user.first_name[0]||''}${user.last_name?.[0]||''}`:'Б';
 const fullName=user?[user.first_name,user.last_name].filter(Boolean).join(' '):'Профиль';
 const avatar=<span className="user-avatar">{user?.photo_url&&!avatarError?<img src={user.photo_url} alt="" onError={()=>setAvatarError(true)}/>:initials}</span>;
 const identity=<span className="identity"><span>{fullName}</span>{avatar}</span>;

 const hasTime=slot>Date.now();
 const staff=shop.team.filter(p=>!/администратор/i.test(p.role));
 function pickMaster(p?:Staff){
  setPerson(p??null);setTier(levelOf(p?.role||''));dialog.current?.close();
  if(page==='profile')go('branch')
 }
 function book(){
  go('times')
 }
 function scrollBranches(direction=1){
  const el=carousel.current;if(!el)return;
  const card=el.querySelector('article');if(!card)return;
  const step=card.getBoundingClientRect().width+9;
  const end=el.scrollWidth-el.clientWidth;
  const next=direction>0&&el.scrollLeft>=end-2?0:el.scrollLeft+step*direction;
  el.scrollTo({left:next,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 }
 function carouselKey(event:KeyboardEvent<HTMLDivElement>){
  if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();scrollBranches(event.key==='ArrowRight'?1:-1);}
 }
 return <div className="app-shell">
  <main className={page==='branch'?'home hero-screen':page==='profile'?'home account-screen':page==='home'||page==='appointment'||page==='times'?'home':'home dark-screen'} ref={content} aria-label="BETONE">
   {page==='home'&&<>
   <header className="home-header">
    <div className="identity-row">
     <h1 className="brand"><img src={'/btn.svg'} alt="BETONE" width="142" height="25"/></h1>
     <button aria-label="Открыть профиль" onClick={()=>go('profile')}>{identity}</button>
    </div>
    <Countdown visits={upcoming} onOpen={visit=>{showVisit(visit);go('appointment')}} onBook={()=>{setArea('');setQuery('');setMapView(false);go('shops')}}/>
   </header>
   <section className="branch-section" aria-labelledby="branches-title">
    <div className="section-heading branch-heading">

     <h2 id="branches-title">Услуги</h2>
     <button className="next-branches" onClick={()=>{setFromBranch(false);go('services')}}>Все <Arrow/></button>
    </div>
    <div className="branch-carousel" ref={carousel} tabIndex={0} onKeyDown={carouselKey} aria-label="Категории услуг">
     {categories.map(c=><article className="branch-card" key={c.id}><button onClick={()=>{setFromBranch(false);go('services');setCategory(c.title)}}>
     <Photo src={c.image}/>{c.title==="Биозавивка"&&<b className="fresh">Новое</b>}<span className="place"><strong>{c.title}</strong><small>от {rub(Math.min(...c.rows.map(r=>Number(r.prices[0].replace(/\s/g,'').match(/\d+/)?.[0]||0))))}</small></span></button></article>)}
    </div>
   </section>
   <Promotions/>
   <Lookbook/>

   <Gifts homePage={()=>go("home")} save={g=>{saveGifts([g,...gifts]);go('profile')}}/>
   <Districts open={id=>{setArea(id);go('shops')}}/>
   </>}
   {page==='profile'&&<Profile visits={upcoming} gifts={gifts} show={v=>{showVisit(v);go('appointment')}} go={next=>{setFromBranch(false);go(next)}} avatar={avatar} staff={()=>open('staff')}/>}
   {page==='branch'&&<><BranchHero id={shop.id} cover={cover(shop)} title={shop.title} address={shop.address}>

    <button className="return" onClick={()=>go('shops')} aria-label="Все филиалы">‹</button>
    <div className="hero-actions"><button aria-pressed={person!==undefined} onClick={()=>open('staff')}>{person===null?'Любой мастер':person?.name||'Мастера'}</button>
     <button aria-pressed={selected.length>0} onClick={()=>{setFromBranch(true);go('services')}}>{selected.length?total:'Услуги и цены'}</button>
     <button className="reserve" aria-pressed={hasTime} onClick={book}>{hasTime?msk(slot,{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):'Выбрать время'}</button></div>
    <div className="hero-links"><Phone phone={shop.phone}/><a href={'https://yandex.ru/maps/?rtext=~'+shop.coords.join(',')} target="_blank">Маршрут</a><button onClick={()=>document.getElementById('about')?.scrollIntoView({behavior:'smooth'})}>О филиале</button></div>
   </BranchHero><section className="about" id="about"><h2>Betone · {shop.title}</h2><p>{shop.address}</p><Phone phone={shop.phone} label={shop.phone}/>
   <div className="facts"><span>Услуги<b>{shop.services.length}</b></span><span>Мастера<b>{staff.length||'—'}</b></span><span>Стрижка<b>{priceFor(shop,'Мужская стрижка',0)} ₽</b></span></div>
   <a href={'https://yandex.ru/maps/?rtext=~'+shop.coords.join(',')}>Маршрут до филиала ↗</a>
   <h3>Команда филиала</h3><div>{staff.map((p,i)=><button key={i} onClick={()=>open(p)}><img loading="lazy" src={p.image} alt=""/>{p.name}</button>)}</div>
   <button className="master-action" onClick={()=>{setFromBranch(true);go('services')}}>Услуги и цены</button></section></>}
   {page!=='home'&&page!=='profile'&&page!=='branch'&&<section key={page} className={page==='times'?'page booking':page==='appointment'?'page visit-page':'page'}>
    {page==='appointment'&&detail&&<><Visit done={v=>{
      saveVisits(visits.map(old=>old.start===v.start?v:old));showVisit(v);setStatus('')
     }} key={detail.start} cancel={()=>{
      saveVisits(visits.filter(v=>v.start!==detail.start));showVisit(undefined);go('profile')
     }} item={detail} back={()=>go('home')}/>{!detail.completed&&<p role="status">{status}</p>}</>}
    {page==='times'&&<Slots slot={slot} pick={pickSlot} services={()=>{setFromBranch(true);go('services')}} shop={shop} names={selected} occupied={visits.filter(v=>!v.completed)} master={person?.name||'Любой мастер'} total={total} open={()=>open('staff')} back={()=>go('branch')} confirm={confirm}/>}
    {page==='shops'&&<>
     <header className="directory-header">
      <div className="directory-title"><h1>Барбершопы</h1>
       <div className="view-switch">{['Список','Карта'].map((title,i)=><button key={title} aria-label={title} aria-pressed={mapView===!!i} onClick={()=>setMapView(!!i)}>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d={i?'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17':'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5'}/></svg>
       </button>)}</div></div>
      {area&&<button className="retry" onClick={()=>setArea('')}>{regions[area as keyof typeof regions]} ×</button>}<label className="searchbox">
       <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
       <input type="search" aria-label="Поиск филиала" placeholder="Метро или адрес" value={query} onChange={e=>setQuery(e.target.value)}/>
      </label>
     </header>
     {mapView&&filtered.length>0?<ShopMap items={filtered}/>:<div className="directory">
      {filtered.map(item=><button className="shop-poster" style={{backgroundImage:`url("${cover(item)}")`}} key={item.id} onClick={e=>visit(item,e.currentTarget)}>

       <span className="poster-title">{item.title}<small>Betone</small></span>
       <span className="poster-bottom">
        <span className="poster-address"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden="true"><path d={pin}/></svg>{item.address}</span>
        <span className="more">＋ Подробнее</span>
       </span>
      </button>)}
      {!filtered.length&&<div><p>Филиалы не найдены</p><button className="retry" onClick={()=>setQuery('')}>Сбросить поиск</button></div>}
     </div>}
    </>}
    {page==='history'&&<>
     <button className="retry" onClick={()=>go('profile')}>‹ Аккаунт</button><h1>История посещений</h1>
     <div className="paper">{visits.length?visits.map(v=><button className="map-row" key={v.start} onClick={()=>{showVisit(v);go('appointment')}}>{v.shop} · {msk(v.end,{dateStyle:'short',timeStyle:'short'})}</button>):'Записей пока нет'}</div></>}
    {page==='alerts'&&<>
     <button className="retry" onClick={()=>go('profile')}>‹ Аккаунт</button><h1>Уведомления</h1>
     <div className="paper"><Preferences/></div>
    </>}

    {page==='services'&&<><h1>{category||'Услуги и цены'}</h1><button className="retry" onClick={()=>go('shops')}>{shop.title} · Сменить филиал</button><div className="paper">
    {category&&<button className="retry" onClick={()=>setCategory('')}>Все услуги</button>}
    <div className="tiers">{levels.map((l,i)=><button key={l} aria-pressed={tier===i} onClick={()=>{setTier(i);if(tier!==i)setPerson(undefined)}}>{l}</button>)}</div>
    <p className="note">Можно выбрать несколько услуг</p>
    {rows.filter(r=>!category||category===r.category).map(r=>{
     const on=selected.includes(r.name),available=Object.hasOwn(shop.rates,r.name);
     return <button key={r.name} disabled={!available} className="map-row" aria-pressed={on} onClick={()=>choose(on?selected.filter(n=>n!==r.name):[...selected,r.name])}><b>{on?'✓':'+'}</b><span>{r.name}<small>{available?priceFor(shop,r.name,tier)+' ₽':'Нет в прайсе филиала'}</small></span></button>
    })}
    <div className="checkout"><button onClick={()=>open('staff')}>{person?.name||'Выбрать мастера'} ›</button><button className="master-action" disabled={!selected.length} onClick={book}>{selected.length?(slot>Date.now()?'К записи · ':'Выбрать время · ')+total:'Выберите услуги'}</button></div>
    </div></>}
   </section>}
  </main>
  {page!=='branch'&&<Navigation page={page} go={next=>{setFromBranch(false);go(next)}}/>}
  <Incoming accept={gift=>{if(!gifts.some(g=>g.code===gift.code))saveGifts([gift,...gifts]);go("profile")}}/>
  <dialog ref={dialog} className="masters" aria-labelledby="sheet-title" onCancel={e=>{if(panel!=='staff'){e.preventDefault();setPanel('staff')}}}>
   {panel==='staff'?<div className="roster">
    <header><h2 id="sheet-title">Мастера <span>«{shop.title}»</span></h2><button aria-label="Закрыть" onClick={()=>dialog.current?.close()}>×</button></header>
    <button className="master-action" aria-pressed={!person} onClick={()=>pickMaster()}>Любой мастер</button>
    <div className="master-grid">{staff.map((person,i)=><button key={i} onClick={e=>{
     gridScroll.current=dialog.current?.scrollTop||0;
     cardRect.current=e.currentTarget.getBoundingClientRect();open(person)
    }}>
     {person.image&&<img src={person.image} alt=""/>}
     <span>{person.name}<small>{person.role.replace(/ *\(Стрижка от (.*)\)/i,' · от $1')}</small></span>
    </button>)}</div>
    {!staff.length&&<p>В этом филиале пока нет доступных мастеров.</p>}
   </div>:<article className="artist">
    <div className="artist-photo">{panel.image&&<img src={panel.image} alt=""/>}</div>
    <button className="artist-back" aria-label="Все мастера" onClick={()=>setPanel('staff')}>‹</button>
    <div className="artist-info"><h2 id="sheet-title">{panel.name}</h2><p>{panel.role}</p>
     <div>{shop.title} · {shop.address}</div>
    </div>
    <footer><button className="master-action" onClick={()=>pickMaster(panel)}>Выбрать мастера</button></footer>
   </article>}
  </dialog>
 </div>;
}

function Districts({open}:{open:(id:string)=>void}){
 const rail=useRef<HTMLDivElement>(null)
 const [active,setActive]=useState(2)
 const areas=Object.entries(regions)
 areas.splice(2,0,...areas.splice(4,1))
 useLayoutEffect(()=>{
  const el=rail.current!
  const motion=matchMedia('(prefers-reduced-motion: no-preference)')
  const native=CSS.supports('animation-timeline: view(inline)')
  let index=2,step=0
  function draw(){
   if(!step)return
   const position=el.scrollLeft/step
   index=Math.max(0,Math.min(el.children.length-1,Math.round(position)))
   setActive(index)
   if(native)return
   Array.from(el.children).forEach((button,i)=>{
    const card=button.firstElementChild as HTMLElement
    const d=Math.min(1.4,Math.max(-1.4,i-position))
    card.style.transform=motion.matches
     ?`translateY(${-17*d*d}%) rotate(${-10*d}deg) scale(${1-.06*d*d})`
     :'none'
    card.style.opacity=String(1-.18*d*d)
   })
  }
  function align(){
   step=el.children[0].getBoundingClientRect().width
   el.scrollLeft=index*step
   draw()
  }
  const observer=new ResizeObserver(align)
  observer.observe(el)
  el.addEventListener('scroll',draw,{passive:true})
  motion.addEventListener('change',draw)
  align()
  return ()=>{observer.disconnect();el.removeEventListener('scroll',draw);motion.removeEventListener('change',draw)}
 },[])
 return <section className="districts">
  <button className="section-heading" onClick={()=>open('')}><h2>Наши барбершопы</h2><span className="next-branches">{shops.length} <Arrow/></span></button>
  <div className="area-rail" ref={rail}>
   {areas.map(([id,label])=><button key={id} onClick={()=>open(id)}>
    <span>{label}<img loading="lazy" alt="" src={'/areas/'+id+(id==='center'?'.jpg':'.png')}/></span>
   </button>)}
  </div>
  <div className="offer-dots">{areas.map(([id,label],i)=>
   <button key={id} aria-label={'Показать район «'+label+'»'} aria-current={i===active?'true':undefined} onClick={()=>{
    const el=rail.current!
    el.scrollTo({left:i*el.children[0].getBoundingClientRect().width,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
   }}/>
  )}</div>
 </section>
}
