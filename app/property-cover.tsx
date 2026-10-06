"use client";
import {useState} from "react";
export function PropertyCover({property,onClick}:{property:{image:string;videoUrl?:string;title?:string};onClick?:()=>void}){
 const [failed,setFailed]=useState('');
 const explicit=property.image?.startsWith('/api/videos?');
 const video=explicit?property.image:!property.image||failed===property.image?property.videoUrl:'';
 if(video)return <video key={video} className="property-video-cover" src={`${video}#t=0.1`} muted playsInline preload="metadata" onClick={onClick} aria-label={`${property.title||'Property'} · video cover`} onLoadedData={e=>{e.currentTarget.pause();}}/>;
 if(!property.image||failed===property.image)return <div className="property-cover-empty" onClick={onClick}>No photo or video available</div>;
 return <img src={property.image} alt={property.title||''} onError={()=>setFailed(property.image)} onClick={onClick}/>;
}
