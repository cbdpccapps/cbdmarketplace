"use client";
import {useEffect,useRef,useState} from 'react';
import {PropertyCover} from './property-cover';
import {cardPhotoUrl} from '../lib/card-photo';

function SmoothPhoto({src,property}:{src:string;property:{image:string;videoUrl?:string;title?:string}}){
 const [frame,setFrame]=useState<{src:string;previous:string}|null>(null);
 const [failed,setFailed]=useState(false);
 useEffect(()=>{
  let active=true;setFailed(false);
  const image=new Image();image.src=src;
  // Keep the current picture visible until the replacement is decoded.
  image.decode().then(()=>{if(active)setFrame(old=>old?.src===src?old:{src,previous:old?.src||''});})
   .catch(()=>{if(active)setFailed(true);});
  return()=>{active=false;};
 },[src]);
 return <div className="carousel-photo-stage">
  <PropertyCover property={property}/>
  {frame?.previous&&<img className="carousel-photo-layer" src={frame.previous} alt="" aria-hidden="true"/>}
  {frame&&<img key={frame.src} className="carousel-photo-layer carousel-photo-enter" src={frame.src} alt={property.title||'Property photo'}/>}
  {failed&&<small className="carousel-photo-error">Photo unavailable. Try another photo.</small>}
 </div>;
}

export function ListingPhotoCarousel({property,onOpen}:{property:{id:number;image:string;videoUrl?:string;title?:string;sample?:boolean;source?:string};onOpen:()=>void}){
 const cardProperty={...property,image:cardPhotoUrl(property.image)};
 const [photos,setPhotos]=useState<string[]|null>(null),[index,setIndex]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const generation=useRef(0),pending=useRef(false);
 useEffect(()=>{generation.current++;pending.current=false;setPhotos(null);setIndex(0);setBusy(false);setError('');return()=>{generation.current++;};},[property.id,property.image]);
 useEffect(()=>{
  if(!photos||photos.length<2)return;
  // Only preload the two neighbours after the gallery has been opened.
  for(const i of new Set([(index+1)%photos.length,(index-1+photos.length)%photos.length])){
   const image=new Image();image.src=photos[i];
  }
 },[photos,index]);
 const move=async(direction:number)=>{
  if(pending.current)return;
  if(photos){setIndex(i=>(i+direction+photos.length)%photos.length);return;}
  pending.current=true;setBusy(true);setError('');const current=generation.current;
  try{
   const response=await fetch(`/api/photos?viewListingId=${property.id}`,{signal:AbortSignal.timeout(15000)});
   if(!response.ok)throw Error('Photos unavailable');
   const data=await response.json();
   const urls=[...new Set<string>([property.image,...(data.photos||[]).sort((a:{isCover?:boolean},b:{isCover?:boolean})=>Number(!!b.isCover)-Number(!!a.isCover)).map((p:{url:string})=>p.url)].filter((url:string)=>url&&!url.startsWith('/api/videos?')))];
   if(current!==generation.current)return;
   if(!urls.length){setError('No additional photos');return;}
   setPhotos([...new Set(urls.map(cardPhotoUrl))]);setIndex(direction>0?1%urls.length:urls.length-1);
  }catch{if(current===generation.current)setError('Unable to load photos. Use an arrow to retry.');}
  finally{if(current===generation.current){pending.current=false;setBusy(false);}}
 };
 return <div className="listing-carousel" aria-label="Listing photo gallery">
  <button type="button" className="listing-carousel-open" onClick={onOpen} aria-label={`Open ${property.title||'listing'}`}>
   {photos?<SmoothPhoto src={photos[index]} property={cardProperty}/>:<PropertyCover property={cardProperty}/>}
  </button>
  {!property.sample&&!property.source&&photos?.length!==1&&<>
   <button type="button" className="listing-carousel-arrow previous" disabled={busy} onClick={e=>{e.stopPropagation();void move(-1);}} aria-label="Previous photo">‹</button>
   <button type="button" className="listing-carousel-arrow next" disabled={busy} onClick={e=>{e.stopPropagation();void move(1);}} aria-label="Next photo">›</button>
  </>}
  <div className="listing-carousel-position" role="status">
   {busy?'Loading…':error|| (photos?`${index+1} / ${photos.length}`:'Photos')}
   {photos&&photos.length>1&&photos.length<=10&&<div className="listing-carousel-dots">{photos.map((_,i)=><button type="button" key={i} aria-label={`Show photo ${i+1}`} aria-current={index===i?'true':undefined} onClick={e=>{e.stopPropagation();setIndex(i);}}/>)}</div>}
  </div>
 </div>;
}
