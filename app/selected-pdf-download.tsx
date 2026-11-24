"use client";
import {useEffect,useRef,useState} from 'react';
import type {OnePagerProperty} from '../lib/listing-one-pager';
export function SelectedPdfDownload({properties}:{properties:OnePagerProperty[]}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');const controller=useRef<AbortController|null>(null);
 useEffect(()=>()=>controller.current?.abort(),[]);
 async function downloadPng(){
  if(busy||!properties.length)return;const abort=new AbortController();controller.current=abort;setBusy(true);setMessage('Preparing PNG images…');
  try{
   const {selectedListingsPngZip}=await import('../lib/selected-listings-pdf');
   const result=await selectedListingsPngZip([...properties],(done,total)=>{if(!abort.signal.aborted)setMessage(`Preparing PNG ${Math.min(done+1,total)} of ${total}…`);},abort.signal);
   abort.signal.throwIfAborted();const url=URL.createObjectURL(new Blob([result.bytes as BlobPart],{type:result.single?'image/png':'application/zip'})),a=document.createElement('a');a.href=url;a.download=result.single||`CBD-selected-listings-${result.count}-PNG.zip`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
   setMessage(result.single?'Downloaded the listing as a PNG image.':`Downloaded ${result.count} PNG images in one zip file.${result.shortened?' Some long details were shortened to fit their one-page layout.':''}`);
  }catch(error){setMessage(abort.signal.aborted?'Download cancelled.':error instanceof Error?error.message:'Unable to create PNG images. Please retry.');}finally{setBusy(false);controller.current=null;}
 }
 async function download(){
  if(busy||!properties.length)return;const abort=new AbortController();controller.current=abort;setBusy(true);setMessage('Preparing selected listings…');
  try{
   const {selectedListingsPdf}=await import('../lib/selected-listings-pdf');
   const result=await selectedListingsPdf([...properties],(done,total)=>{if(!abort.signal.aborted)setMessage(`Preparing listing ${Math.min(done+1,total)} of ${total}…`);},abort.signal);
   abort.signal.throwIfAborted();const url=URL.createObjectURL(new Blob([result.bytes],{type:'application/pdf'})),a=document.createElement('a');a.href=url;a.download=`CBD-selected-listings-${result.count}.pdf`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
   setMessage(`Downloaded ${result.count} listings in one PDF.${result.shortened?' Some long details were shortened to fit their one-page layout.':''}`);
  }catch(error){setMessage(abort.signal.aborted?'PDF download cancelled.':error instanceof Error?error.message:'Unable to create PDF. Please retry.');}finally{setBusy(false);controller.current=null;}
 }
 return <div className="selected-pdf-download"><button type="button" className="btn primary" disabled={busy||!properties.length} onClick={download}>{busy?'Preparing PDF…':`Download selected as PDF (${properties.length})`}</button><button type="button" className="btn secondary" disabled={busy||!properties.length} onClick={downloadPng}>{`Download selected as PNG (${properties.length})`}</button><button type="button" className="btn secondary" disabled={!properties.length} onClick={()=>window.open(`/cbd-studio/index.html?listings=${properties.map(p=>p.id).join(',')}&tool=${properties.length>1?'comp':'one'}`,'_blank','noopener')}>Create selected in CBD Studio ({properties.length})</button>{busy&&<button type="button" className="btn secondary" onClick={()=>{controller.current?.abort();setMessage('Cancelling…');}}>Cancel download</button>}{message&&<small role="status">{message}</small>}</div>;
}
