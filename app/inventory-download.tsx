"use client";
import {useState} from 'react';
export function InventoryDownload(){
 const [format,setFormat]=useState('xlsx'),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function download(){
  setBusy(true);setError('');
  try{
   // Fetch again at download time so edits, deletions and new listings are current.
   const response=await fetch('/api/listings',{cache:'no-store'});
   if(!response.ok)throw Error('Unable to refresh inventory. Please retry.');
   const data=await response.json();
   const {exportInventory}=await import('../lib/inventory-export');
   await exportInventory(data.listings,format as 'xlsx'|'pdf',window.location.origin);
  }catch(e){setError(e instanceof Error?e.message:'Download failed. Please retry.');}finally{setBusy(false);}
 }
 return <div className="inventory-download"><div><strong>Download all listings</strong><small>Latest inventory · All statuses · Excludes private and sample listings · Search filters do not apply</small></div><label>Format <select value={format} onChange={e=>setFormat(e.target.value)} disabled={busy}><option value="xlsx">Excel (.xlsx)</option><option value="pdf">PDF (.pdf)</option></select></label><button className="btn secondary" disabled={busy} onClick={download}>{busy?'Preparing report…':'Download all listings'}</button>{error&&<span role="alert">{error}</span>}</div>;
}
