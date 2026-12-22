import {cloud,preview} from './cloud'
import React from 'react';
import {createRoot} from 'react-dom/client';
import {App} from './App';
import './styles.css';
const tg=window.Telegram?.WebApp;
if(tg){
 tg.ready();
 tg.expand();
 if(tg.isVersionAtLeast('6.1')){
  tg.setHeaderColor?.('#ffffff');
  tg.setBackgroundColor?.('#ffffff');
 }
 if(tg.isVersionAtLeast('7.10'))tg.setBottomBarColor?.('#ffffff');
 if(tg.isVersionAtLeast('8.0')&&!tg.isFullscreen){
  try{tg.requestFullscreen?.()}catch{tg.expand()}
 }
}
const root=createRoot(document.getElementById('root')!)
let generation=0
function Launch(){
 React.useEffect(()=>{
  const screen=document.getElementById('launch')
  if(!screen)return
  const timer=setTimeout(()=>{
   screen.classList.add('done')
   setTimeout(()=>screen.remove(),300)
  },matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.max(0,800-performance.now()))
  return ()=>clearTimeout(timer)
 },[])
 return null
}
function renderApp(){
 root.render(<React.StrictMode><Launch/><App key={generation}/></React.StrictMode>)
}
const userId=tg?.initDataUnsafe?.user?.id
async function syncReset(){
 if(!userId||!tg?.initData)return false
 try{
  const {version}=await cloud<{version:number}>('demo',{checkReset:true})
  const prefix='betone.demo.'+userId+'.'
  const marker='betone.reset.'+userId
  if(!Number.isSafeInteger(version)||version<=Number(localStorage.getItem(marker)))return false
  for(const key of Object.keys(localStorage)){
   if(key.startsWith(prefix)||key==='betone.alerts.'+userId)localStorage.removeItem(key)
  }
  localStorage.setItem(marker,String(version))
  generation++
  return true
 }catch{return false}
}
// Start even when Telegram never returns the reset marker.
let started=false
function startOnce(){
 if(!started){started=true;renderApp()}
}
const startup=setTimeout(startOnce,900)
syncReset().then(changed=>{
 clearTimeout(startup)
 if(started&&changed)renderApp()
 else startOnce()
})
document.addEventListener('visibilitychange',async()=>{
 if(!document.hidden&&await syncReset())renderApp()
})

// Keep keyboard focus visible without showing rings on touch or dialog autofocus.
document.addEventListener('pointerdown',()=>document.documentElement.classList.remove('keyboard-focus'),true)
document.addEventListener('keydown',event=>{
 if(event.key==='Tab'||event.key.startsWith('Arrow'))document.documentElement.classList.add('keyboard-focus')
},true)
