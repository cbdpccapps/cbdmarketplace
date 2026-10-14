"use client";
import {useEffect,useState,useRef} from "react";
import {videoThumbnail} from '../lib/video-thumbnail';
export function PropertyCover({property,onClick}:{property:{image:string;videoUrl?:string;title?:string};onClick?:()=>void}){
 const [failed,setFailed]=useState('');
 const photo=property.image&&!property.image.startsWith('/api/videos?')&&failed!==property.image?property.image:'';
 const video=photo?'':property.image?.startsWith('/api/videos?')?property.image:property.videoUrl||'';
 const marker=useRef<HTMLDivElement>(null);
 const [nearby,setNearby]=useState(false);
 useEffect(()=>{if(!marker.current)return;if(!('IntersectionObserver' in window)){setNearby(true);return;}const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setNearby(true);observer.disconnect();}},{rootMargin:'200px'});observer.observe(marker.current);return()=>observer.disconnect();},[video]);
 const [thumbnail,setThumbnail]=useState<{url:string;image:string;error?:boolean}|null>(null);
 useEffect(()=>{let current=true;if(video&&nearby)videoThumbnail(video).then(image=>{if(current)setThumbnail({url:video,image});}).catch(()=>{if(current)setThumbnail({url:video,image:'',error:true});});return()=>{current=false;};},[video,nearby]);
 if(video){if(thumbnail?.url===video&&thumbnail.image)return <img loading="lazy" decoding="async" className="video-thumbnail" src={thumbnail.image} alt={`${property.title||'Property'} · video thumbnail`} onClick={onClick}/>;return <div ref={marker} className="property-cover-empty" onClick={onClick}>{thumbnail?.url===video&&thumbnail.error?'Video attached · open listing to view':'Preparing video thumbnail…'}</div>;}
 if(!property.image||failed===property.image)return <div className="property-cover-empty" onClick={onClick}>No photo or video available</div>;
 return <img loading="lazy" decoding="async" src={property.image} alt={property.title||''} onError={()=>setFailed(property.image)} onClick={onClick}/>;
}
