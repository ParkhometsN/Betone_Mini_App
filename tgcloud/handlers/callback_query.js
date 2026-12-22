import {api} from 'sdk'
export default async function(q){
 const text=q.data==='gift_help'?'Откройте подарок и нажмите «Продолжить». Сертификат появится в профиле.':'Примените купон при завершении демострижки. Друг тоже получит скидку 500 ₽.'
 const callback_query_id=q.id
 try{
  await api.sendRichMessage({ephemeral_message_parameters:{callback_query_id},rich_message:{blocks:[{type:'paragraph',text}]}})
 }catch{
  return await api.answerCallbackQuery({callback_query_id,text,show_alert:true})
 }
 await api.answerCallbackQuery({callback_query_id})
}
