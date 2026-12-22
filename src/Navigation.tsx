export type Page='home'|'shops'|'branch'|'services'|'profile'|'appointment'|'history'|'alerts'|'times';
export const pin='M12 23C10 21 3.5 14.5 3.5 9.5a8.5 8.5 0 1 1 17 0C20.5 14.5 14 21 12 23ZM15.5 9.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0';
const tabs=[
 ['home','Главная','M1 11 11 2q1-1 2 0l10 9-1.6 1.8L12 4.5 2.6 12.8ZM4 13l8-6.7 8 6.7v8H4Zm6 6h4v-5h-4Z'],
 ['shops','Барбершопы',pin],
 ['profile','Профиль','M16.4 7.3a4.4 4.4 0 1 1-8.8 0 4.4 4.4 0 1 1 8.8 0ZM3.5 21c0-10 17-10 17 0Z']
] as const;
export function Navigation({page,go}:{page:Page;go:(p:Page)=>void}){
 const active=page==='alerts'||page==='history'?'profile':page==='appointment'?'home':page==='times'||page==='branch'||page==='services'?'shops':page;
 return <nav className="bottom-navigation" aria-label="Навигация">{tabs.map(([id,label,path])=>
  <button key={id} aria-label={label} aria-current={active===id?'page':undefined} onClick={()=>go(id)}>
   <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden="true"><path d={path}/></svg>
  </button>)}</nav>
}
