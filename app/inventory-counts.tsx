"use client";
import {useEffect,useMemo,useState} from 'react';
import {managerNames} from '../lib/listing-managers';
import {listingTransactions} from '../lib/listing-transactions';
type Listing={id?:number;location?:string;owner:string;createdAt?:string;sample?:boolean;locked?:boolean;manager?:string;management?:boolean;transaction?:string;title?:string;rawText?:string};
const dayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'});
export function listingDay(value:string){
 const normalized=value.replace(' ','T');
 const date=new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized)?normalized:normalized+'Z');
 if(!Number.isFinite(date.getTime()))return '';
 const parts=dayFormat.formatToParts(date);
 return ['year','month','day'].map(type=>parts.find(p=>p.type===type)?.value).join('-');
}
export function InventoryCounts({properties,currentOwner}:{properties:Listing[];currentOwner:string}){
 const [today,setToday]=useState(''),[chosen,setChosen]=useState(''),[manager,setManager]=useState('');
 const [rangeMode,setRangeMode]=useState(false),[end,setEnd]=useState('');
 useEffect(()=>{const update=()=>setToday(listingDay(new Date().toISOString()));update();const timer=setInterval(update,60000);return()=>clearInterval(timer);},[]);
 const [exporting,setExporting]=useState(false),[exportError,setExportError]=useState('');
 const date=chosen||today;
 const endDate=rangeMode?(end||today):date;
 const invalidRange=!!date&&!!endDate&&date>endDate;
 const counts=useMemo(()=>{
  const rows=properties.filter(p=>!p.sample&&(!p.locked||p.owner===currentOwner));
  const added=rows.filter(p=>{const day=p.createdAt?listingDay(p.createdAt):'';return !!day&&!invalidRange&&day>=date&&day<=endDate;});
  const key=(name:string)=>(name||'Unassigned').trim().replace(/\s+/g,' ').toLowerCase();
  const managers=[...new Map(rows.filter(p=>!p.management).flatMap(p=>(managerNames(p.manager).length?managerNames(p.manager):['Unassigned']).map(name=>[key(name),name] as [string,string]))).entries()].sort((a,b)=>a[1].localeCompare(b[1]));
  const scoped=manager?added.filter(p=>manager==='__management__'?p.management:!p.management&&(managerNames(p.manager).length?managerNames(p.manager):['Unassigned']).some(name=>key(name)===manager)):added;
  const split=(items:Listing[])=>({sale:items.filter(p=>listingTransactions(p).includes('For Sale')).length,lease:items.filter(p=>listingTransactions(p).includes('For Lease')).length});
  return {scoped,total:rows.length,new:added.length,managers,selected:split(scoped.filter(p=>!p.management)),management:split(scoped.filter(p=>p.management))};
 },[properties,currentOwner,date,endDate,invalidRange,manager]);
 async function downloadReport(){
  if(exporting)return;setExporting(true);setExportError('');
  try{
   const scope=manager==='__management__'?'Management Listing':counts.managers.find(([key])=>key===manager)?.[1]||'All managers and management';
   const {dailyUploadJpeg}=await import('../lib/daily-upload-jpeg');
   const blob=await dailyUploadJpeg(counts.scoped,date,scope,endDate);
   const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;
   link.download=`CBD-listing-summary-${date}${endDate!==date?'-to-'+endDate:''}${manager?'-selected-manager':''}.jpg`;
   document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
  }catch(error){setExportError(error instanceof Error?error.message:'Unable to export report. Please retry.');}finally{setExporting(false);}
 }
 return <section className="inventory-counts" aria-label="Listing activity">
  <div className="inventory-count-grid" style={{gridTemplateColumns:"repeat(2,minmax(0,1fr))"}}>
   <article><span>Total listings</span><strong>{counts.total.toLocaleString()}</strong><small>Inventory available to your profile</small></article>
   <article><span>{rangeMode?'New listings in selected range':date===today?'New listings today':'New listings on selected date'}</span><strong>{date&&!invalidRange?counts.new.toLocaleString():'—'}</strong><small>{date}{endDate!==date?` to ${endDate}`:''} · Philippine time</small></article>

  </div>
  <div className="manager-daily-counts"><label>Listing manager <select aria-label="Activity listing manager" value={manager} onChange={e=>setManager(e.target.value)}><option value="">All managers and management</option><option value="__management__">Management Listing</option>{counts.managers.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label><span>Manager listings: <b>For Sale {counts.selected.sale}</b> · <b>For Lease {counts.selected.lease}</b></span><span>Management listings: <b>For Sale {counts.management.sale}</b> · <b>For Lease {counts.management.lease}</b></span><small>For the activity date below and selected manager. Management listings are counted only under Management Listing, never under individual managers. Dual-purpose listings count in both Sale and Lease.</small></div>
  <div className="inventory-count-date"><label>Report period <select aria-label="Report period" value={rangeMode?'range':'single'} onChange={e=>setRangeMode(e.target.value==='range')}><option value="single">Specific date</option><option value="range">Date range</option></select></label><label>{rangeMode?'From':'Activity date'} <input type="date" aria-label="Listing activity date" value={date} max={today||undefined} onChange={e=>setChosen(e.target.value)}/></label>{rangeMode&&<label>To <input type="date" aria-label="Listing activity end date" value={endDate} min={date} max={today||undefined} onChange={e=>setEnd(e.target.value)}/></label>}<button type="button" className="btn secondary" onClick={()=>{setChosen('');setEnd('');setRangeMode(false);}}>Today</button><button type="button" className="btn secondary" disabled={!date||invalidRange||exporting} onClick={downloadReport}>{exporting?"Preparing JPEG…":`Download ${rangeMode?'range':'daily'} summary (JPEG)`}</button>{invalidRange&&<span role="alert">Choose an end date on or after the start date.</span>}{exportError&&<span role="alert">{exportError}</span>}<small>Philippine time · Both dates included · Based on original upload date, not edits. Excludes sample and deleted listings. Search filters do not change these totals.</small></div>
 </section>;
}
