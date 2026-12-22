import {useRef,useState} from 'react';

const offers=[
 {badge:'−20%',title:'Первая стрижка',terms:'Промокод BTN1HAIR на первую мужскую или детскую стрижку в сети. Для детской — только у мастеров повышенной категории. Не суммируется с акциями и комплексами.'},
 {badge:'1 500 ₽',title:'Счастливые часы',terms:'Пн–чт с 11:00 до 14:00 по промокоду «Счастливые часы». Мужская стрижка у мастера — 1 500 ₽, топ-мастера — 2 100 ₽, эксперта — от 2 600 ₽. Кроме выходных и праздников. Не суммируется с акциями и комплексами.'},
 {badge:'12–18',title:'Студенческая стрижка',terms:'Спеццена по студенческому билету с понедельника по четверг с 12:00 до 18:00. Кроме выходных и праздников. Не суммируется с другими акциями.'},
 {badge:'−20%',title:'Первый уход за лицом',terms:'Скидка на любой уход за кожей лица при первом знакомстве с услугой.'},
 {badge:'−15%',title:'День рождения',terms:'За три дня до, в день рождения и три дня после. Возьмите подтверждающий документ. Только на услуги без акций.'},
 {badge:'Gift',title:'Подарок за отзыв',terms:'За отзыв в 2ГИС, Google или Яндекс Картах выберите детокс кожи головы, Hair Tattoo или воск.'},
 {badge:'−10%',title:'Запись в приложении',terms:'На первую запись в мобильном приложении BETONE BARBERSHOP скидка начисляется автоматически. Не суммируется с другими акциями.'}
];

export function Promotions(){
 const track=useRef<HTMLDivElement>(null);
 const [active,setActive]=useState(0);
 const [expanded,expand]=useState<number>();
 function move(index:number){
  const el=track.current;
  if(!el)return;
  el.scrollTo({left:el.clientWidth*index,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 }
 return <section className="promos" aria-label="Акции" aria-roledescription="карусель">
  <h2>Акции</h2>
  <div className="offers" ref={track} onScroll={event=>{
   const el=event.currentTarget;
   const index=Math.round(el.scrollLeft/el.clientWidth);
   if(index!==active&&offers[index]){setActive(index);expand(undefined)}
  }} onKeyDown={event=>{
   if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
    event.preventDefault();
    const index=(active+(event.key==='ArrowRight'?1:-1)+offers.length)%offers.length;
    move(index);
    track.current?.querySelectorAll('button')[index].focus({preventScroll:true});
   }
  }}>
   {offers.map(({badge,title},i)=><button className="offer" key={title} aria-expanded={expanded===i} onClick={()=>expand(expanded===i?undefined:i)}>
    <strong>{badge}</strong><span>{title}<small>{expanded===i?'Скрыть условия':'Условия акции'}</small></span>
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 10h14"/>{expanded!==i&&<path d="M10 3v14"/>}</svg>
   </button>)}
  </div>
  {expanded!==undefined&&<p>{offers[expanded].terms} <a href="https://betonebarber.ru/stock/">Подробнее</a></p>}
  <div className="offer-dots">{offers.map(({title},i)=><button key={title} aria-label={'Показать акцию «'+title+'»'} aria-current={i===active?'true':undefined} onClick={()=>move(i)}/>)}</div>
 </section>
}
