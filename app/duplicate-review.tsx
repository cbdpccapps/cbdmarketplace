"use client";
import {createContext,useContext,useEffect,useMemo,useState} from 'react';
import {useSettledValue} from './responsive-input';
import {ManagerInput} from './manager-input';
import {managerNames} from '../lib/listing-managers';
import {PropertyCover} from './property-cover';
import {propertyCardTitle} from '../lib/card-title';
import {shortCardLocation} from '../lib/card-location';
import {formatPropertyPrice} from '../lib/property-price';
import {listingTransactionLabel} from '../lib/listing-transactions';
import {createPortal} from 'react-dom';
import {possibleDuplicates,duplicateEvidence,mergeManagers,type DuplicateRecord} from '../lib/possible-duplicates';
const Context=createContext<{records:DuplicateRecord[];owner:string;refresh:()=>Promise<void>}>({records:[],owner:'',refresh:async()=>{}});
export const DuplicateProvider=Context.Provider;
const fields=['title','projectName','location','price','priceLabel','area','beds','baths','parking','furnishing','availability','floorLevel','description'];
const labels:Record<string,string>={projectName:'Project',priceLabel:'Price wording',area:'Unit size',floorLevel:'Floor level'};
const hashes=new Map<string,Promise<number[]|null>>();
function photoHash(url:string){if(!hashes.has(url))hashes.set(url,new Promise(resolve=>{const img=new Image();img.crossOrigin='anonymous';img.onload=()=>{try{const c=document.createElement('canvas');c.width=9;c.height=8;const x=c.getContext('2d')!;x.drawImage(img,0,0,9,8);const d=x.getImageData(0,0,9,8).data,gray=Array.from({length:72},(_,i)=>(d[i*4]+d[i*4+1]+d[i*4+2])/3);if(Math.max(...gray)-Math.min(...gray)<25)return resolve(null);resolve(Array.from({length:64},(_,i)=>gray[Math.floor(i/8)*9+i%8]>gray[Math.floor(i/8)*9+i%8+1]?1:0));}catch{resolve(null);}};img.onerror=()=>resolve(null);img.src=url.startsWith('/api/photos?')?url+'&size=card':url;}));return hashes.get(url)!;}
function DuplicateListingCard({record,label,retained=false}:{record:DuplicateRecord;label:string;retained?:boolean}){
 const numeric=(value:unknown)=>{if(value==null||value==='')return undefined;const number=Number(String(value??'').replaceAll(',',''));return Number.isFinite(number)?number:undefined;};
 const property={...record,title:record.title||'Untitled listing',area:numeric(record.area),beds:numeric(record.beds)};
 const photo=record.image?.startsWith('/api/photos?')&&!/[?&]size=/.test(record.image)?record.image+'&size=card':record.image||'';
 const managers=managerNames(record.manager);
 return <article className="duplicate-comparison-card" aria-label={label}>
  <div className="duplicate-comparison-label"><h3>{label}</h3><span>{retained?'Listing to keep':record.id?`Listing #${record.id}`:'New listing draft'}</span></div>
  <div className="duplicate-comparison-photo"><PropertyCover property={{image:photo,videoUrl:record.videoUrl,title:property.title}}/></div>
  <div className="duplicate-comparison-body">
   <small className="duplicate-comparison-offer">{listingTransactionLabel(record)}{record.status?` · ${record.status}`:''}</small>
   <h4>{propertyCardTitle(property)}</h4>
   <strong className="duplicate-comparison-price">{formatPropertyPrice(property)}</strong>
   <dl><div><dt>Project</dt><dd>{record.projectName||'Not provided'}</dd></div><div><dt>Location</dt><dd>{shortCardLocation(record)||'Not provided'}</dd></div><div><dt>Unit size</dt><dd>{property.area?`${property.area.toLocaleString('en-US')} sqm`:'Not provided'}</dd></div><div><dt>Bedrooms</dt><dd>{property.beds??'Not provided'}</dd></div>{record.floorLevel&&<div><dt>Floor</dt><dd>{record.floorLevel}</dd></div>}</dl>
   <div className="duplicate-comparison-managers"><small>{record.management?'Management listing':'Listing managers'}</small><strong>{managers.length?managers.join(' · '):'Not specified'}</strong></div>
   {record.rawText&&<details className="duplicate-comparison-raw"><summary>Original raw details</summary><p>{record.rawText}</p></details>}
   {record.id&&<a className="btn secondary duplicate-comparison-open" href={`/?listing=${record.id}`} target="_blank" rel="noreferrer">View listing card ↗</a>}
  </div>
 </article>;
}
function DuplicateComparison({source,candidate,retained=false}:{source:DuplicateRecord;candidate:DuplicateRecord;retained?:boolean}){
 return <div className="duplicate-comparison"><DuplicateListingCard record={source} label={source.id?"Your clicked listing":"Your new listing"}/><DuplicateListingCard record={candidate} label="Possible duplicate" retained={retained}/></div>;
}
export function DuplicateNotice({record,compact=false,onMerged,reviewMatches}:{record:DuplicateRecord;compact?:boolean;onMerged?:()=>void;reviewMatches?:ReturnType<typeof possibleDuplicates>}){
 const ctx=useContext(Context),[open,setOpen]=useState(false),[target,setTarget]=useState<DuplicateRecord|null>(null),[chosen,setChosen]=useState<string[]>([]),[append,setAppend]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[photoMatches,setPhotoMatches]=useState<number[]>([]);
 const [additionalManagers,setAdditionalManagers]=useState('');
 const managerOptions=useMemo(()=>managerNames(...ctx.records.map(p=>p.manager)),[ctx.records]);
 // New drafts can change on every form keystroke; scan after the user pauses.
 const settledRecord=useSettledValue(record,250),scanRecord=record.id?record:settledRecord;
 const textMatches=useMemo(()=>reviewMatches||possibleDuplicates(scanRecord,ctx.records),[scanRecord,ctx.records,reviewMatches]);
 const matches=useMemo(()=>{const list=[...textMatches];for(const id of photoMatches){if(list.some(m=>m.record.id===id))continue;const item=ctx.records.find(p=>p.id===id);if(item){const evidence=duplicateEvidence(record,item);if(evidence.score>=2)list.push({record:item,score:evidence.score+6,reasons:[...evidence.reasons,'Very similar cover photo']});}}return list.slice(0,8);},[textMatches,photoMatches,ctx.records,record]);
 useEffect(()=>{if(reviewMatches||!record.image)return;let alive=true;const timer=setTimeout(async()=>{const source=await photoHash(record.image!);if(!source||!alive)return;const candidates=ctx.records.filter(p=>p.id!==record.id&&p.image&&duplicateEvidence(record,p).score>=2).slice(0,12),ids:number[]=[];for(const item of candidates){if(!alive)return;const h=await photoHash(item.image!);if(h&&source.reduce((n,v,i)=>n+Number(v!==h[i]),0)<=3)ids.push(item.id!);}if(alive)setPhotoMatches(ids);},1000);return()=>{alive=false;clearTimeout(timer);};},[record.image,record.id,record.projectName,record.area,ctx.records,reviewMatches]);
 useEffect(()=>{if(!open)return;const key=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!busy)setOpen(false);};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[open,busy]);
 if(!matches.length)return null;
 async function merge(){if(!target)return;setBusy(true);setMessage('');try{const response=await fetch('/api/listings/merge',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({targetId:target.id,sourceId:record.id,draft:record,fields:chosen,appendRaw:append,additionalManagers})});const data=await response.json();if(!response.ok)throw Error(data.error);await ctx.refresh();setMessage('Merged successfully. Managers are visible on the retained listing.');setTarget(null);if(onMerged)onMerged();setOpen(false);}catch(e){setMessage(e instanceof Error?e.message:'Unable to merge.');}finally{setBusy(false);}}
 async function remove(item:DuplicateRecord){if(!confirm(`Delete “${item.title}”? This permanently removes the listing. Use Merge to retain its photos and managers.`))return;setBusy(true);try{const r=await fetch('/api/listings',{method:'DELETE',headers:{'content-type':'application/json'},body:JSON.stringify({id:item.id})});if(!r.ok)throw Error('Unable to delete. Only the uploader can delete this listing.');await ctx.refresh();setTarget(null);}catch(e){setMessage(String(e));}finally{setBusy(false);}}
 return <><button type="button" className={compact?'duplicate-indicator':'duplicate-notice'} onClick={()=>{setOpen(true);setMessage('');}}><b aria-hidden="true">ⓘ</b> Possible duplicate{compact?'':` · ${matches.length} similar listing${matches.length===1?'':'s'} — review`}</button>{open&&createPortal(<div className="duplicate-backdrop"><section className="duplicate-dialog" role="dialog" aria-modal="true" aria-label="Review possible duplicates"><header><h2>Possible duplicates</h2><button type="button" disabled={busy} onClick={()=>setOpen(false)} aria-label="Close duplicate review">✕</button></header><p>These are suggestions, not confirmed duplicates. Units in the same project may be different. You can close this and continue adding a new listing.</p>{message&&<p role="status">{message}</p>}{target?<><DuplicateComparison source={record} candidate={target} retained/><h3>Keep: {target.title}</h3><p><b>Managers automatically kept:</b> {mergeManagers(target.manager,record.manager,additionalManagers)||'No manager supplied'}</p><div><strong>Add listing managers (optional)</strong><ManagerInput value={additionalManagers} onChange={setAdditionalManagers} options={managerOptions}/><small>Every different manager from both listings is added automatically. Repeated names are saved only once; no manual selection is needed.</small></div><p>Existing details stay unchanged unless selected below.</p><div className="duplicate-fields">{fields.filter(key=>(record as any)[key]!=null&&String((record as any)[key]).trim()&&String((record as any)[key])!=='Not provided'&&String((record as any)[key])!==String((target as any)[key])).map(key=><label key={key}><input type="checkbox" checked={chosen.includes(key)} onChange={e=>setChosen(v=>e.target.checked?[...v,key]:v.filter(k=>k!==key))}/><span><b>{labels[key]||key}</b><small>Current: {String((target as any)[key]??'—')}</small><small>Incoming: {String((record as any)[key])}</small></span></label>)}</div><label><input type="checkbox" checked={append} onChange={e=>setAppend(e.target.checked)}/> Append incoming raw details (may contain different prices; review first)</label><p>{record.id?'The incoming listing will be removed after merging. Its uploaded photos/videos and private information will be retained. The kept listing keeps its current privacy.':'This adds the manager and selected details without creating a new listing. Draft photos are not uploaded by this action; add them through Edit on the retained listing.'}</p><footer><button disabled={busy} onClick={()=>setTarget(null)}>Back</button><button className="btn primary" disabled={busy} onClick={merge}>{busy?'Merging…':'Confirm merge'}</button></footer></>:<div className="duplicate-results">{matches.map(({record:item,reasons})=><section className="duplicate-comparison-result" key={item.id}>
 <DuplicateComparison source={record} candidate={item}/>
 <div className="duplicate-comparison-evidence"><strong>Why these may match</strong><ul>{reasons.map(r=><li key={r}>{r}</li>)}{photoMatches.includes(item.id!)&&<li>Very similar cover photo — please verify visually</li>}</ul></div>
 <div className="duplicate-comparison-actions"><button type="button" className="btn secondary" disabled={busy||item.owner!==ctx.owner||!!record.id&&record.owner!==ctx.owner} onClick={()=>{setTarget(item);setChosen([]);setAppend(false);setAdditionalManagers('');}}>Merge into possible duplicate</button><button type="button" className="btn danger" disabled={busy||item.owner!==ctx.owner} onClick={()=>remove(item)}>Delete possible duplicate</button></div>
 {(item.owner!==ctx.owner||!!record.id&&record.owner!==ctx.owner)&&<small>Ask the uploader to merge or delete listings you don’t own.</small>}
 </section>)}</div>}</section></div>,document.body)}</>;
}


type DuplicatePair={source:DuplicateRecord;match:ReturnType<typeof possibleDuplicates>[number]};
export function DuplicateInventoryCheck(){
 const ctx=useContext(Context),[open,setOpen]=useState(false),[pairs,setPairs]=useState<DuplicatePair[]>([]),[busy,setBusy]=useState(false),[progress,setProgress]=useState(''),[limit,setLimit]=useState(12);
 useEffect(()=>{
  if(!open)return;
  let cancelled=false;
  async function scan(){
   setBusy(true);setPairs([]);setLimit(12);setProgress('Checking listing details…');
   const records=ctx.records.filter(p=>p.id&&!(p as any).sample&&!(p as any).source),found:DuplicatePair[]=[],photoCandidates:DuplicatePair[]=[];
   for(let i=0;i<records.length;i++){
    if(cancelled)return;
    for(let j=i+1;j<records.length;j++){
     const evidence=duplicateEvidence(records[i],records[j]);
     const pair={source:records[i],match:{record:records[j],...evidence}};
     if(evidence.score>=6&&evidence.reasons.length>=2)found.push(pair);
     else if(evidence.score>=2&&records[i].image&&records[j].image)photoCandidates.push(pair);
    }
    if(i%20===0)await new Promise(r=>setTimeout(r,0));
   }
   if(cancelled)return;
   setPairs([...found]);
   const urls=[...new Set(photoCandidates.flatMap(p=>[p.source.image!,p.match.record.image!]))];
   const loaded=new Map<string,number[]|null>();
   for(let i=0;i<urls.length;i+=6){
    if(cancelled)return;
    setProgress(`Comparing cover photos · ${Math.min(i+6,urls.length)} / ${urls.length}`);
    await Promise.all(urls.slice(i,i+6).map(async url=>loaded.set(url,await Promise.race([photoHash(url),new Promise<null>(r=>setTimeout(()=>r(null),6000))]))));
   }
   if(cancelled)return;
   for(const pair of photoCandidates){const a=loaded.get(pair.source.image!),b=loaded.get(pair.match.record.image!);if(a&&b&&a.reduce((n,v,i)=>n+Number(v!==b[i]),0)<=3)found.push({...pair,match:{...pair.match,score:pair.match.score+6,reasons:[...pair.match.reasons,'Very similar cover photo — verify visually']}});}
   setPairs(found.sort((a,b)=>b.match.score-a.match.score));setBusy(false);setProgress(`${records.length} published listings checked. ${found.length} possible duplicate pair${found.length===1?'':'s'}.`);
  }
  scan();return()=>{cancelled=true;};
 },[open,ctx.records]);
 return <section className="duplicate-inventory-check"><button type="button" className="btn secondary" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?'Close duplicate check':'Check possible duplicates'}</button>{open&&<div className="duplicate-inventory-results"><h3>Possible duplicate published listings</h3><p role="status">{progress}</p><p>Checks all published listings you can access, regardless of search filters. Suggestions use project, unit size, price, raw details and similar cover photos. Review each pair before merging or deleting.</p>{!busy&&!pairs.length&&<p>No possible duplicates found with the current criteria.</p>}<div className="duplicate-pair-grid">{pairs.slice(0,limit).map(pair=><article key={`${pair.source.id}-${pair.match.record.id}`}><DuplicateComparison source={pair.source} candidate={pair.match.record}/><ul>{pair.match.reasons.map(r=><li key={r}>{r}</li>)}</ul><DuplicateNotice record={pair.source} reviewMatches={[pair.match]}/></article>)}</div>{pairs.length>limit&&<button type="button" className="btn secondary" onClick={()=>setLimit(n=>n+12)}>Show more pairs</button>}</div>}</section>;
}
