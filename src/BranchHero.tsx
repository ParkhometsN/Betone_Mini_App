import {useRef,useState,useEffect,type ReactNode} from 'react';
import './branch.css';

export function BranchHero({cover,title,address,children}:{id:number;cover:string;title:string;address:string;children:ReactNode}){
 return <div className="branch-hero"><div className="hero-images"><img className="visible" src={cover} alt=""/></div>
 <img className="hero-brand" src="/btn.svg" alt="Betone"/><div className="hero-details"><h1>{title}<span>{address}</span></h1>{children}</div></div>
}
export function ChoiceIcon({type}:{type:'master'|'clock'|'cut'}){
 return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
 {type==='master'?<><circle cx="12" cy="7" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/></>:type==='clock'?<><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></>:<><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8 8l13 12M8 16L21 4"/></>}
 </svg>
}
