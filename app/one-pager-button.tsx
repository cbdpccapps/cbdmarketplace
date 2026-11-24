"use client";
import {useState,lazy,Suspense} from 'react';
import {createPortal} from 'react-dom';
const OnePagerEditor=lazy(()=>import('./one-pager-editor'));
import {FileDown,ImageDown,LoaderCircle,Pencil} from 'lucide-react';
import type {OnePagerProperty} from '../lib/listing-one-pager';

export function OnePagerButton({property,compact=false}:{property:OnePagerProperty;compact?:boolean}){
 const [editing,setEditing]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 async function download(){
  if(busy)return;setBusy(true);setError('');
  try{
   const {createListingOnePager}=await import('../lib/listing-one-pager');
   const {bytes,filename}=await createListingOnePager(property);
   const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }catch(e){setError(e instanceof Error?e.message:'Could not create PDF. Please retry.');}finally{setBusy(false);}
 }
 async function downloadPng(){
  if(busy)return;setBusy(true);setError('');
  try{
   const {createListingOnePager}=await import('../lib/listing-one-pager');
   const result=await createListingOnePager(property);
   const url=URL.createObjectURL(new Blob([await result.png()],{type:'image/png'}));const a=document.createElement('a');a.href=url;a.download=result.pngName;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }catch(e){setError(e instanceof Error?e.message:'Could not create PNG. Please retry.');}finally{setBusy(false);}
 }
 return <span className="one-pager-action" onClick={e=>e.stopPropagation()}>
  <button type="button" className={compact?'one-pager-compact':'btn secondary'} onClick={download} disabled={busy} aria-label={busy?'Preparing listing PDF':'Download listing PDF with all photos'} title="Download listing PDF with all photos">
   {busy?<LoaderCircle size={compact?14:16}/>:<FileDown size={compact?14:16}/>} {busy?'Preparing…':compact?'PDF':'Download PDF'}
  </button>
  <button type="button" className={compact?'one-pager-compact':'btn secondary'} onClick={downloadPng} disabled={busy} aria-label="Download listing one-pager as PNG image" title="Download listing one-pager as a PNG image"><ImageDown size={compact?14:16}/> {compact?'PNG':'Download PNG'}</button>
  <button type="button" className={compact?'one-pager-compact':'btn secondary'} onClick={()=>setEditing(true)} aria-label="Edit PDF template" title="Edit photos and details before downloading"><Pencil size={14}/> Edit PDF</button>
  <button type="button" className={compact?'one-pager-compact':'btn primary'} onClick={()=>window.open(`/cbd-studio/index.html?listing=${property.id}&tool=one`,'_blank','noopener')} aria-label="Create this listing in CBD Studio" title="Use the more detailed CBD Studio one-pager, poster or report"><Pencil size={14}/> {compact?'Studio':'Create in CBD Studio'}</button>
  {editing&&createPortal(<Suspense fallback={<div className="pdf-editor-backdrop" role="status">Loading PDF editor…</div>}><OnePagerEditor property={property} onClose={()=>setEditing(false)}/></Suspense>,document.body)}
  {error&&<span className="one-pager-error" role="alert">{error}</span>}
 </span>;
}
