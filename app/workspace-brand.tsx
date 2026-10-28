"use client";
import {useEffect,useState} from 'react';
export function WorkspaceBrand({name}:{name:string}){
 const [zoom,setZoom]=useState(100);
 useEffect(()=>{try{const saved=Number(localStorage.getItem('cbd-workspace-zoom'));if([85,100,115,125,150].includes(saved))setZoom(saved);}catch{}},[]);
 useEffect(()=>{document.documentElement.style.setProperty('--workspace-zoom',String(zoom/100));try{localStorage.setItem('cbd-workspace-zoom',String(zoom));}catch{}},[zoom]);
 return <section className="workspace-brand" aria-label={`${name} workspace`}><div className="workspace-brand-copy"><span>CBD PROPERTY CONSULTANCY</span><strong>{name}</strong><small>YOUR VISION. OUR EXPERTISE.</small></div><label className="workspace-zoom">Workspace zoom<select aria-label="Workspace zoom" value={zoom} onChange={e=>setZoom(Number(e.target.value))}>{[85,100,115,125,150].map(z=><option key={z} value={z}>{z}%{z===100?' · Default':''}</option>)}</select></label><img src="/cbd-official-sweep.png" alt="" aria-hidden="true"/></section>;
}
