import {useState} from 'react';
const labels=['Напоминание за сутки','Напоминание за час','Изменения записи','Акции и предложения'];
export function Preferences(){
 const key='betone.alerts.'+(window.Telegram?.WebApp?.initDataUnsafe?.user?.id??'web');
 const [enabled,setEnabled]=useState<boolean[]>(()=>{
  try{
   const stored=JSON.parse(localStorage.getItem(key)||'null');
   if(Array.isArray(stored))return labels.map((_,i)=>stored[i]===true);
  }catch{}
  return labels.map(()=>false);
 });
 const [error,setError]=useState(false);
 function toggle(index:number){
  const next=enabled.map((v,i)=>i===index?!v:v);
  setEnabled(next);
  try{localStorage.setItem(key,JSON.stringify(next));setError(false)}catch{setError(true)}
 }
 return <>
  {labels.map((label,i)=><button className="row preference" key={label} role="switch" aria-checked={enabled[i]} onClick={()=>toggle(i)}>{label}<span/></button>)}
  <small>{error?'Не удалось сохранить настройки на устройстве.':'Настройки сохраняются на этом устройстве.'} Отправка уведомлений в Telegram пока не подключена.</small>
 </>
}
