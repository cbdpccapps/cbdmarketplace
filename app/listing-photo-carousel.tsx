"use client";
import {useEffect,useRef,useState} from 'react';
import {PropertyCover} from './property-cover';

export function ListingPhotoCarousel({property,onOpen}:{property:{id:number;image:string;videoUrl?:string;title?:string;sample?:boolean;source?:string};onOpen:()=>void}){
 const [photos,setPhotos]=useState<string[]|null>(null),[index,setIndex]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const generation=useRef(0),pending=useRef(false);
 useEffect(()=>{generation.current++;pending.current=false;setPhotos(null);setIndex(0);setBusy(false);setError('');return()=>{generation.current++;};},[property.id,property.image]);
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
   setPhotos(urls);setIndex(direction>0?1%urls.length:urls.length-1);
  }catch{if(current===generation.current)setError('Unable to load photos. Use an arrow to retry.');}
  finally{if(current===generation.current){pending.current=false;setBusy(false);}}
 };
 return <div className="listing-carousel" aria-label="Listing photo gallery">
  <button type="button" className="listing-carousel-open" onClick={onOpen} aria-label={`Open ${property.title||'listing'}`}>
   <PropertyCover property={photos?{...property,image:photos[index]}:property}/>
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
