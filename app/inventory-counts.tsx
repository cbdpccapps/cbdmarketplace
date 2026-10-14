"use client";
import {useEffect,useMemo,useState} from 'react';
type Listing={owner:string;createdAt?:string;sample?:boolean;locked?:boolean};
const dayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'});
export function listingDay(value:string){
 const normalized=value.replace(' ','T');
 const date=new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized)?normalized:normalized+'Z');
 if(!Number.isFinite(date.getTime()))return '';
 const parts=dayFormat.formatToParts(date);
 return ['year','month','day'].map(type=>parts.find(p=>p.type===type)?.value).join('-');
}
export function InventoryCounts({properties,currentOwner}:{properties:Listing[];currentOwner:string}){
 const [today,setToday]=useState(''),[chosen,setChosen]=useState('');
 useEffect(()=>{const update=()=>setToday(listingDay(new Date().toISOString()));update();const timer=setInterval(update,60000);return()=>clearInterval(timer);},[]);
 const date=chosen||today;
 const counts=useMemo(()=>{
  const rows=properties.filter(p=>!p.sample&&(!p.locked||p.owner===currentOwner));
  const added=rows.filter(p=>p.createdAt&&listingDay(p.createdAt)===date);
  return {total:rows.length,new:added.length,mine:added.filter(p=>p.owner===currentOwner).length};
 },[properties,currentOwner,date]);
 return <section className="inventory-counts" aria-label="Listing activity">
  <div className="inventory-count-grid">
   <article><span>Total listings</span><strong>{counts.total.toLocaleString()}</strong><small>Inventory available to your profile</small></article>
   <article><span>{date===today?'New listings today':'New listings on selected date'}</span><strong>{date?counts.new.toLocaleString():'—'}</strong><small>All uploaders in your available inventory</small></article>
   <article><span>{date===today?'Added by you today':'Added by you on selected date'}</span><strong>{date?counts.mine.toLocaleString():'—'}</strong><small>Uploaded by {currentOwner}</small></article>
  </div>
  <div className="inventory-count-date"><label>Activity date <input type="date" aria-label="Listing activity date" value={date} max={today||undefined} onChange={e=>setChosen(e.target.value)}/></label>{chosen&&<button type="button" className="btn secondary" onClick={()=>setChosen('')}>Today</button>}<small>Philippine time · Based on original upload date, not edits. Excludes sample and deleted listings. Search filters do not change these totals.</small></div>
 </section>;
}
