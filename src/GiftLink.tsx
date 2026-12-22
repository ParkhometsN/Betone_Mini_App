import {useEffect,useRef,useState} from 'react'
import {rub,type Gift} from './Demo'

export async function giftLink(path:string,sum:number,code:string,note:string){
 const bytes=new TextEncoder().encode(JSON.stringify([path,sum,code,note]))
 const data=btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 const tg=window.Telegram?.WebApp
 const response=await fetch('/api/demo-gift',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({payload:data,initData:tg?.initData})})
 if(!response.ok)throw Error()
 return await response.json() as {link:string;prepared?:string}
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
  return {gift:{image:'https://betonebarber.ru'+path,value:rub(sum),self:true,received:true,code},note}
 }catch{return}
}
export function Incoming({accept}:{accept:(g:Gift)=>void}){
 const [data,set]=useState(readGift)
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
  const update=()=>set(readGift())
  window.addEventListener('hashchange',update)
  return ()=>window.removeEventListener('hashchange',update)
 },[])
 useEffect(()=>{if(data)ref.current?.showModal()},[data])
 if(!data)return null
 return <dialog className="notice" ref={ref} onCancel={()=>set(undefined)}>
  <h2>Вам подарок!</h2><p>{data.note||'Поздравляем!'}</p>
  <b>Демосертификат BETONE · {data.gift.value}</b>
  <button onClick={()=>{accept(data.gift);set(undefined);const url=new URL(location.href);url.searchParams.delete('gift');if(url.hash.startsWith('#gift_'))url.hash='';history.replaceState(null,'',url)}}>Продолжить</button>
 </dialog>
}
