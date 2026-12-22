import {api} from 'sdk'
export const site='https://app8910964863.tgcloud.ai/'
export async function card(chat_id,image,title,body,label,path='',extra=[],details=[]){
 const buttons=[{text:label,style:'primary',web_app:{url:site+path}},...extra]
 const blocks=[{type:'photo',photo:{type:'photo',media:site+image}},
  {type:'paragraph',text:{type:'bold',text:title}},{type:'paragraph',text:body},...details,
  {type:'footer',text:'Деморежим · без бронирования и оплаты.'},{type:'buttons',align:'center',buttons}]
 try{await api.sendRichMessage({chat_id,rich_message:{blocks,skip_entity_detection:true}})}
 catch(e){
  if(![400,404].includes(e.code))throw e
  await api.sendMessage({chat_id,text:title+'\n'+body+'\nДеморежим · без бронирования и оплаты.',reply_markup:{inline_keyboard:[buttons]}})
 }
}
