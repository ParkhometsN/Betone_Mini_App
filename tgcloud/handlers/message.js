import {db} from 'sdk'
import {card} from '../lib/cards.js'
import {wallet} from '../lib/wallet.js'
export default async function(m){
 if(m.chat?.type!=='private'||m.chat.id!==m.from?.id)return
 const uid=m.chat.id
 const cmd=m.text?.trim().replace(/@BetoneBarbershopApp_bot\b/i,'')
 if(cmd==='/clear'){
  await wallet(uid,{},m.message_id)
  await card(uid,'reset-betone.jpg','Демоаккаунт сброшен','Откройте приложение заново, чтобы очистить записи и сертификаты на устройстве.','Открыть BETONE')
 }else if(cmd==='/start'){
  await card(uid,'shop0.jpg','BETONE Barbershop','Выберите барбершоп, мастера и время. Ваши купоны и сертификаты доступны в профиле.','Открыть BETONE')
 }else if(/^\/start invite_[\w-]{24}$/.test(cmd)){
  await card(uid,'coupon-500.jpg','Купон · 500 ₽','Вам подарили скидку на стрижку в BETONE.','Получить купон','?invite='+cmd.slice(-24),[{text:'Условия',callback_data:'coupon_help'}])
 }else if(/^\/start gift_[\w-]{24}$/.test(cmd)){
  const id=cmd.slice(-24)
  const row=await db.get('SELECT payload FROM gifts WHERE id=:id AND expires>:now',{':id':id,':now':Date.now()})
  if(!row)return await card(uid,'shop0.jpg','Ссылка недоступна','Попросите отправителя создать новый подарок.','Открыть BETONE')
  const [path,sum,,note]=JSON.parse(row.payload)
  await card(uid,'gift-preview/'+path.split('/').pop().split('.')[0]+'.jpg','Сертификат BETONE · '+sum+' ₽',note||'Поздравляем! Вам подарили сертификат.','Открыть подарок','?present='+id,[{text:'Условия',callback_data:'gift_help'}])
 }
}
