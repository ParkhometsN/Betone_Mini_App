import {useRef,useState} from 'react';
import './lookbook.css';
const modern=['Fade','Crop','Шэгги','Текстурная стрижка','Mullet'];
const classic=['buzz-cut','Crew-with-a-part','side-part','Flattop','slick-back','scumback-boogie','Pompadour','the-ted','Mullet'];
const photo=(name:string,old=false)=>!old?'/looks/'+[5,4,3,6,7][modern.indexOf(name)]+'.jpg':'https://flavus-barbershop.ru/src/assests/img/lookbookhaircuts/'+(old?'oldSchool':'newSchool')+'/'+name+'.webp';
export function Lookbook(){
 const modal=useRef<HTMLDialogElement>(null);
 function unfold(source:HTMLButtonElement){
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&typeof source.animate==="function"){
   const stack=source.querySelectorAll('.folder img');
   stack.forEach((img,i)=>img.animate([
    {translate:'0 0',rotate:'0deg'},
    {translate:(1-i)*18+'% -24%',rotate:(1-i)*12+'deg'}
   ],{duration:155,easing:'ease-out',direction:'alternate',iterations:2}));

  }
  modal.current?.showModal();
 }
 const styles=[...modern,...classic.filter(n=>!modern.includes(n))];
 const [index,select]=useState(0);
 const start=useRef(0);
 function move(delta:number){
  const next=(index+delta+styles.length)%styles.length;
  select(next);
  modal.current?.querySelectorAll('.cuts button')[next]?.scrollIntoView({block:'nearest',inline:'center'});
 }
 return <section className="book">
  <button className="book-toggle" onClick={e=>unfold(e.currentTarget)}>
   <span className="folder" aria-hidden="true">
    <svg width="0" height="0"><defs><clipPath id="pocket" clipPathUnits="objectBoundingBox"><path d="M0 .11Q0 0 .07 0H.45C.55 0 .56 .22 .65 .22H.93Q1 .22 1 .34L.96 .89Q.95 1 .89 1H.11Q.04 1 .04 .89Z"/></clipPath></defs></svg>
    {modern.slice(0,3).map(name=><img key={name} src={photo(name)} alt=""/>)}
    <span className="glass"/>
   </span>
   <span>Lookbook<small>Идеи для новой стрижки</small></span><b>›</b>
  </button>
  <dialog className="gallery" ref={modal} aria-label="Lookbook" onKeyDown={e=>{
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}
  }}>
   <div className="gallery-body">
    <header><h2>Lookbook</h2><button aria-label="Закрыть" onClick={()=>modal.current?.close()}>×</button></header>
    <div className="portrait" onTouchStart={e=>start.current=e.touches[0].clientX} onTouchEnd={e=>{
     const dx=start.current-e.changedTouches[0].clientX;
     if(Math.abs(dx)>40)move(Math.sign(dx))
    }}>
     <img key={index} className="large-cut" src={photo(styles[index],index>=modern.length)} alt={styles[index]}/>
    </div>
    <div className="cut-title" aria-live="polite"><strong>{styles[index].replaceAll('-',' ')}</strong><span>{index+1} / {styles.length}</span></div>
    <div className="cuts" >{styles.map((name,i)=><button key={name} aria-pressed={i===index} onClick={()=>move(i-index)}>{name.replaceAll('-',' ')}</button>)}</div>
   </div>
  </dialog>
 </section>
}
