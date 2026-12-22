type Place={title:string;address:string;coords:number[]};
export function ShopMap<T extends Place>({items}:{items:T[]}){
 const lat=items.map(p=>p.coords[0]);
 const lon=items.map(p=>p.coords[1]);
 const middle=(a:number[])=>(Math.min(...a)+Math.max(...a))/2;
 const cityView=Math.max(...lat)-Math.min(...lat)>.1;
 const params=new URLSearchParams({
  ll:middle(lon)+','+(middle(lat)-(cityView ? .02 : 0)),
  z:items.length===1?'15':cityView?'8':'11',
  pt:items.map(({coords:[y,x]},i)=>x+','+y+',pm2orm'+(i+1)).join('~'),
  l:'map',lang:'ru_RU'
 });
 return <div className="paper">
  <iframe className="shop-map" title="Филиалы в Москве и области на Яндекс Картах"
   src={'https://yandex.ru/map-widget/v1/?'+params} allowFullScreen/>
 </div>
}
