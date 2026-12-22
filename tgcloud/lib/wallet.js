import {db} from 'sdk'
export async function wallet(uid,d={},reset=0){
 for(let i=0;i<4;i++){
  await db.run("INSERT OR IGNORE INTO wallets VALUES(:u,lower(hex(randomblob(12))),NULL,0,0,'{}')",{':u':uid})
  const w=await db.get('SELECT * FROM wallets WHERE uid=:u',{':u':uid})
  if(reset>w.version){
   await db.run("UPDATE wallets SET code=lower(hex(randomblob(12))),ref=NULL,used=0,version=:v,history='{}' WHERE uid=:u AND version<:v",{':v':reset,':u':uid})
   await db.run('DELETE FROM gifts WHERE owner=:u',{':u':uid})
   return
  }
  if(d.checkReset||reset)return {version:w.version}
  const history=JSON.parse(w.history), first=!Object.keys(history).length
  let ref=w.ref,used=w.used,error,discount
  if(d.invite){
   if(used||ref&&ref!==d.invite||!await db.get('SELECT uid FROM wallets WHERE code=:c AND uid<>:u',{':c':d.invite,':u':uid}))error='Приглашение недоступно.'
   else ref=d.invite
  }
  const count=await db.get('SELECT count(*) AS n FROM wallets WHERE ref=:c AND used=1',{':c':w.code})
  const spent=()=>Object.values(history).map(x=>x.kind).filter(x=>x!=='none')
  const rewards=()=>Math.max(0,count.n-spent().filter(x=>x==='reward').length)
  if(d.visit){
   if(!Number.isSafeInteger(d.visit)||!Number.isSafeInteger(d.amount)||d.amount<=0)throw Error('visit')
   if(history[d.visit])discount=history[d.visit].discount
   else{
    if(d.choice==='first'&&first)discount=Math.round(d.amount/5)
    else if(d.choice==='friend'&&ref&&!used&&/стрижк/i.test(d.service)){
     used=1
     discount=Math.min(500,d.amount)
    }else if(d.choice==='reward'&&rewards())discount=Math.min(500,d.amount)
    else if(d.choice==='none')discount=0
    else return {error:'Купон недоступен. Обновите профиль.'}
    history[d.visit]={kind:d.choice,discount}
   }
  }
  // Concurrent completions must not redeem the same coupon twice.
  if(d.invite||d.visit){
   const result=await db.run('UPDATE wallets SET history=:h,ref=:r,used=:s WHERE code=:c AND history=:old AND ref IS :prev',
    {':h':JSON.stringify(history),':r':ref,':s':used,':c':w.code,':old':w.history,':prev':w.ref})
   if(!result.rowsAffected)continue
  }
  return {code:w.code,first:!Object.keys(history).length,friend:!!ref&&!used,rewards:rewards(),redeemed:spent(),discount,error}
 }
 throw Error('retry')
}
