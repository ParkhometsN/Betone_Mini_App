import {api,db} from 'sdk'
import {wallet} from '../lib/wallet.js'
import {site} from '../lib/cards.js'
export default async function(d,ctx){
 const uid=ctx.initData.user.id
 if(d.present){const row=await db.get("SELECT payload FROM gifts WHERE id=:i AND expires>:e",{":i":d.present,":e":Date.now()});return {gift:row?JSON.parse(row.payload):null}}
 if(d.checkReset)return wallet(uid,d)
 const result=d.coupon?await wallet(uid,d):{}
 if(d.coupon&&!d.prepareInvite)return result
 let id=result.code,photo='coupon-500.jpg',caption='Скидка 500 ₽ на стрижку в BETONE · Демокупон',text='Получить купон'
 if(!d.coupon){
  const [path,sum,code,note]=d.gift
  const match=/^\/upload\/[\w/-]+\/([a-z0-9]+)\.\w+$/i.exec(path)
  if(!match||!Number.isSafeInteger(sum)||sum<=0||!/^DEMO\d{10}$/.test(code)||typeof note!=='string'||note.length>500)throw Error('gift')
  photo='gift-preview/'+match[1]+'.jpg'
  caption='Поздравляем! Вам подарили демосертификат BETONE на '+sum+' ₽.\n'+note
  text='Получить подарок'
  id=(await db.get('SELECT lower(hex(randomblob(12))) AS id')).id
  await db.run('INSERT INTO gifts VALUES(:i,:u,:p,:e)',{':i':id,':u':uid,':p':JSON.stringify(d.gift),':e':Date.now()+2592000000})
 }
 result.link='https://t.me/BetoneBarbershopApp_bot?start='+(d.coupon?'invite_':'gift_')+id
 try{
  result.prepared=(await api.savePreparedInlineMessage({user_id:uid,allow_user_chats:true,result:{
   type:'photo',id,photo_url:site+photo,thumbnail_url:site+photo,caption,
   reply_markup:{inline_keyboard:[[{text,style:'primary',url:result.link}]]}
  }})).id
 }catch(e){console.log('Preview unavailable',e.code)}
 return result
}
