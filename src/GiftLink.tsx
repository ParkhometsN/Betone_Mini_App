import {cloud,preview} from './cloud'
import {useEffect,useRef,useState} from 'react'
import {rub,type Gift} from './Demo'

export async function giftLink(path:string,sum:number,code:string,note:string){
 return cloud<{link:string;prepared?:string}>('demo',{gift:[path,sum,code,note]})
}
function readGift(){
 const gift=new URLSearchParams(location.search).get('gift')
 const raw=gift?'gift_'+gift:location.hash.slice(1)
 if(!raw.startsWith('gift_')||raw.length>5000)return
 try{
  const bytes=Uint8Array.from(atob(raw.slice(5).replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
  const [path,sum,code,note]=JSON.parse(new TextDecoder().decode(bytes))
  if(typeof path!=='string'||!/^\/upload\/[\w/-]+\.(jpg|jpeg|png|webp)$/i.test(path)||
   !Number.isSafeInteger(sum)||sum<1||typeof code!=='string'||!/^DEMO\d{10}$/.test(code)||typeof note!=='string'||note.length>500)return
  return {gift:{image:preview(path),value:rub(sum),self:true,received:true,code},note}
 }catch{return}
}
export function Incoming({accept}:{accept:(g:Gift)=>void}){
 const [data,set]=useState(readGift)
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
  const present=new URLSearchParams(location.search).get('present')
  if(present)cloud<{gift:[string,number,string,string]|null}>('demo',{present}).then(({gift})=>{
   if(gift)set({gift:{image:preview(gift[0]),value:rub(gift[1]),self:true,received:true,code:gift[2]},note:gift[3]})
  }).catch(()=>{})
  const update=()=>set(readGift())
  window.addEventListener('hashchange',update)
  return ()=>window.removeEventListener('hashchange',update)
 },[])
 useEffect(()=>{if(data)ref.current?.showModal()},[data])
 if(!data)return null
 return <dialog className="notice" ref={ref} onCancel={()=>set(undefined)}>
  <h2>Вам подарок!</h2><p>{data.note||'Поздравляем!'}</p>
  <b>Демосертификат BETONE · {data.gift.value}</b>
  <button onClick={()=>{accept(data.gift);set(undefined);const url=new URL(location.href);url.searchParams.delete('gift');url.searchParams.delete('present');if(url.hash.startsWith('#gift_'))url.hash='';history.replaceState(null,'',url)}}>Продолжить</button>
 </dialog>
}
