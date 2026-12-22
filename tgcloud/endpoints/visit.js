import shops from '../lib/shops.js'
import {card} from '../lib/cards.js'
export default async function({branch,names,tier,time,master},ctx){
 const s=shops[branch]
 if(!s||!Array.isArray(names)||!names.length||names.length>40||![0,1,2].includes(tier)||!Number.isSafeInteger(time)||time<Date.now()-30000||time>Date.now()+604800000||master!=='Любой мастер'&&!s.team.includes(master))throw Error('visit')
 const dt=new Date(time+10800000)
 const title=dt.getUTCDate()+' '+'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ')[dt.getUTCMonth()]+' · '+dt.toISOString().slice(11,16)+' МСК'
 let total=0,variable=false
 const cells=names.map(name=>{
  if(typeof name!=='string'||!Object.prototype.hasOwnProperty.call(s.rates,name))throw Error('service')
  const price=s.rates[name][tier]
  total+=Number(price.replace(/\s/g,'').match(/\d+/)[0])
  variable=variable||/от|до/i.test(price)
  return [name,price+' ₽']
 })
 cells.push(['Итого',(variable?'от ':'')+total+' ₽'])
 await card(ctx.initData.user.id,s.image.slice(1),title,'BETONE · '+s.title+'\n'+s.address+'\n'+(master==='Любой мастер'?master:'Мастер · '+master),'Моя запись','?visit='+time,
 [{text:'Маршрут',url:'https://yandex.ru/maps/?rtext=~'+s.coords.join(',')+'&rtt=auto'}],
 [{type:'table',is_compact:true,is_striped:true,cells:cells.map(row=>row.map((text,i)=>({text,align:i?'right':'left',valign:'middle'})))}])
 return {ok:true}
}
