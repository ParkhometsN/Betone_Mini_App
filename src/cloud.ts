export function cloud<T>(name:string,input:object):Promise<T>{
 const app=window.Telegram?.WebApp as {Serverless?:{call:(name:string,input:object,cb:(err:unknown,result:T)=>void)=>void}}|undefined
 return new Promise((resolve,reject)=>{
  if(!app?.Serverless)return reject(Error('Откройте приложение в Telegram'))
  app.Serverless.call(name,input,(err,value)=>err?reject(err):resolve(value))
 })
}
export const preview=(path:string)=>'/gift-preview/'+path.split('/').pop()?.split('.')[0]+'.jpg'
