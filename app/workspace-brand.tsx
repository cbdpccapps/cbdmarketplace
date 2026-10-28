"use client";
import {useEffect} from 'react';
export function WorkspaceBrand({name}:{name:string}){
 useEffect(()=>{document.documentElement.style.removeProperty('--workspace-zoom');try{localStorage.removeItem('cbd-workspace-zoom');}catch{}},[]);
 return <section className="workspace-brand" aria-label={`${name} workspace`}><div className="workspace-brand-copy"><span>CBD PROPERTY CONSULTANCY</span><strong>{name}</strong><small>YOUR VISION. OUR EXPERTISE.</small></div><img src="/cbd-official-sweep.png" alt="" aria-hidden="true"/></section>;
}
