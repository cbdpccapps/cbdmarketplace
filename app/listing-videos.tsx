"use client";
import {useEffect,useRef,useState} from "react";
import {MAX_VIDEO_BYTES,VIDEO_TYPES} from "../lib/listing-video";
type Video={id:number;url:string;filename:string;mimeType:string};
export function ListingVideos({listingId,editable=false,onCoverChange}:{listingId:number;editable?:boolean;onCoverChange?:(url:string)=>void}){
 const [videos,setVideos]=useState<Video[]>([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const input=useRef<HTMLInputElement>(null),upload=useRef<XMLHttpRequest|null>(null);
 useEffect(()=>{const controller=new AbortController();fetch(`/api/videos?listingId=${listingId}`,{signal:controller.signal}).then(async r=>{const data=await r.json();if(!r.ok)throw Error(data.error||"Unable to load videos.");setVideos(data.videos||[]);}).catch(e=>{if(e.name!=="AbortError")setMessage(e.message);}).finally(()=>setLoading(false));return()=>{controller.abort();upload.current?.abort();};},[listingId]);
 async function add(files:FileList){
  setBusy(true);setMessage("");
  try{for(const file of Array.from(files)){
   if(!VIDEO_TYPES.includes(file.type))throw Error("Choose MP4 or WebM videos.");
   if(file.size>MAX_VIDEO_BYTES)throw Error(`${file.name}: maximum video size is 25 MB.`);
   const form=new FormData();form.append("listingId",String(listingId));form.append("video",file);
   const video=await new Promise<Video>((resolve,reject)=>{const xhr=new XMLHttpRequest();upload.current=xhr;xhr.open("POST","/api/videos");xhr.timeout=180000;xhr.upload.onprogress=e=>setMessage(`Uploading ${file.name} · ${e.lengthComputable?Math.round(e.loaded/e.total*100)+'%':'in progress'}`);xhr.onload=()=>{let data;try{data=JSON.parse(xhr.responseText);}catch{reject(Error("Upload failed. Please retry."));return;}xhr.status>=200&&xhr.status<300?resolve(data.video):reject(Error(data.error||"Upload failed."));};xhr.onerror=()=>reject(Error("Connection interrupted. Please retry."));xhr.ontimeout=()=>reject(Error("Upload timed out. Try a smaller video or faster connection."));xhr.onabort=()=>reject(Error("Upload cancelled."));xhr.send(form);});
   setVideos(current=>[...current,video]);
  }setMessage("Video upload complete.");}catch(e){setMessage(e instanceof Error?e.message:"Upload failed.");}finally{setBusy(false);upload.current=null;}
 }
 async function cover(video:Video){setBusy(true);try{const response=await fetch('/api/videos',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({id:video.id})});const data=await response.json();if(!response.ok)throw Error(data.error);onCoverChange?.(data.url);setMessage('Video set as cover. It will appear paused.');}catch(e){setMessage(e instanceof Error?e.message:'Unable to change cover.');}finally{setBusy(false);}}
 async function remove(video:Video){
  if(!window.confirm(`Delete ${video.filename}?`))return;
  setBusy(true);try{const response=await fetch('/api/videos',{method:'DELETE',headers:{'content-type':'application/json'},body:JSON.stringify({id:video.id})});if(!response.ok){const data=await response.json();throw Error(data.error||'Unable to delete video.');}setVideos(current=>current.filter(v=>v.id!==video.id));if(onCoverChange){const list=await fetch('/api/listings');if(list.ok){const data=await list.json();const current=data.listings?.find((p:{id:number})=>p.id===listingId);if(current)onCoverChange(current.image||current.videoUrl||'');}}setMessage('Video deleted.');}catch(e){setMessage(e instanceof Error?e.message:'Unable to delete video.');}finally{setBusy(false);}
 }
 if(!editable&&!loading&&!videos.length&&!message)return null;
 return <section className="listing-videos" aria-label="Listing videos"><div className="record-section-head"><h3>Property videos{videos.length?` (${videos.length})`:''}</h3>{editable&&<button className="btn secondary" type="button" disabled={busy||loading} onClick={()=>input.current?.click()}>Upload videos</button>}</div>{editable&&<><p>MP4 or WebM · up to 25 MB each. MP4 with H.264 video and AAC audio is recommended. Uploads save immediately.</p><input ref={input} aria-label="Choose listing videos" type="file" accept="video/mp4,video/webm,.mp4,.webm" multiple hidden onChange={e=>{if(e.target.files)void add(e.target.files);e.target.value='';}}/></>}{loading&&<p>Loading videos…</p>}{!loading&&!videos.length&&editable&&<p>No videos yet.</p>}<div className="listing-video-grid">{videos.map(v=><article key={v.id}><video controls playsInline preload="metadata" aria-label={v.filename} onError={()=>setMessage('This video cannot play in this browser. Try an MP4 encoded with H.264 video and AAC audio.')}><source src={v.url} type={v.mimeType}/></video><div><span>{v.filename}</span>{editable&&<><button type="button" disabled={busy} onClick={()=>cover(v)}>Set as cover</button><button type="button" disabled={busy} onClick={()=>remove(v)}>Delete video</button></>}</div></article>)}</div>{message&&<p role="status">{message}</p>}{busy&&upload.current&&<button type="button" onClick={()=>upload.current?.abort()}>Cancel upload</button>}</section>;
}
