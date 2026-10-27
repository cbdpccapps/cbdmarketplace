"use client";
import {useState} from 'react';
import {FileDown,LoaderCircle} from 'lucide-react';
import type {OnePagerProperty} from '../lib/listing-one-pager';

export function OnePagerButton({property,compact=false}:{property:OnePagerProperty;compact?:boolean}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 async function download(){
  if(busy)return;setBusy(true);setError('');
  try{
   const {createListingOnePager}=await import('../lib/listing-one-pager');
   const {bytes,filename}=await createListingOnePager(property);
   const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }catch(e){setError(e instanceof Error?e.message:'Could not create PDF. Please retry.');}finally{setBusy(false);}
 }
 return <span className="one-pager-action" onClick={e=>e.stopPropagation()}>
  <button type="button" className={compact?'one-pager-compact':'btn secondary'} onClick={download} disabled={busy} aria-label={busy?'Preparing listing PDF':'Download listing PDF with all photos'} title="Download listing PDF with all photos">
   {busy?<LoaderCircle size={compact?14:16}/>:<FileDown size={compact?14:16}/>} {busy?'Preparing…':compact?'PDF':'Download PDF'}
  </button>
  {error&&<span className="one-pager-error" role="alert">{error}</span>}
 </span>;
}
