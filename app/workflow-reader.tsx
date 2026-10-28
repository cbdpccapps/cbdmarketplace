"use client";
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {useDiagramNavigation} from './use-diagram-navigation';
import type {PDFDocumentProxy,PDFPageProxy} from 'pdfjs-dist';
// Render only visible strips of these very tall flowcharts, keeping zoom memory bounded.
function PageStrip({page,scale,offset,height,width}:{page:PDFPageProxy;scale:number;offset:number;height:number;width:number}){
 const host=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null);const [visible,setVisible]=useState(false),[error,setError]=useState(false);
 useEffect(()=>{const observer=new IntersectionObserver(entries=>setVisible(entries[0].isIntersecting),{rootMargin:'300px'});if(host.current)observer.observe(host.current);return()=>observer.disconnect();},[]);
 useEffect(()=>{
  const target=canvas.current;if(!visible||!target)return;setError(false);const ratio=Math.min(window.devicePixelRatio||1,1.5,5000/width);target.width=Math.ceil(width*ratio);target.height=Math.ceil(height*ratio);
  const task=page.render({canvas:target,viewport:page.getViewport({scale}),transform:[ratio,0,0,ratio,0,-offset*ratio]});task.promise.catch(e=>{if(e.name!=='RenderingCancelledException')setError(true);});
  return()=>{task.cancel();target.width=0;target.height=0;};
 },[visible,page,scale,offset,height,width]);
 return <div ref={host} style={{width,height,position:'relative'}}>{visible&&<canvas ref={canvas} style={{width,height,display:'block'}} aria-label="Workflow diagram section"/>}{error&&<span className="reader-error">Unable to render this section. Try another zoom level.</span>}</div>;
}
export function WorkflowReader({initialPage,onClose}:{initialPage:number;onClose:()=>void}){
 const [doc,setDoc]=useState<PDFDocumentProxy|null>(null),[page,setPage]=useState<PDFPageProxy|null>(null),[number,setNumber]=useState(initialPage),[zoom,setZoom]=useState(100),[full,setFull]=useState(false),[width,setWidth]=useState(800),[error,setError]=useState('');
 const [links,setLinks]=useState<{rect:number[];dest:unknown;label:string}[]>([]);const scroll=useRef<HTMLDivElement>(null);
 useDiagramNavigation(scroll,zoom,setZoom,{min:50,max:300,padding:16,rootKey:full});
 useEffect(()=>{setNumber(initialPage);},[initialPage]);
 useEffect(()=>{let alive=true,task:ReturnType<typeof import('pdfjs-dist')['getDocument']>|undefined;void(async()=>{try{const pdf=await import('pdfjs-dist');if(!alive)return;pdf.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';task=pdf.getDocument({url:'/api/business-services?document=1',withCredentials:true});const loaded=await task.promise;if(alive)setDoc(loaded);}catch{if(alive)setError('Unable to open the workflow. Use the original PDF link or retry.');}})();return()=>{alive=false;void task?.destroy();};},[]);
 useEffect(()=>{if(!doc)return;let active=true;setPage(null);setLinks([]);setError('');void doc.getPage(number).then(async p=>{if(!active)return;setPage(p);const annotations=await p.getAnnotations();if(active)setLinks(annotations.filter(a=>a.subtype==='Link'&&a.dest).map(a=>({rect:a.rect,dest:a.dest,label:a.contentsObj?.str||'Go to linked workflow'})));}).catch(()=>{if(active)setError('Unable to load this page.');});return()=>{active=false;};},[doc,number]);
 useEffect(()=>{const node=scroll.current;if(!node)return;const update=()=>setWidth(Math.max(200,node.clientWidth-32));const observer=new ResizeObserver(update);observer.observe(node);update();return()=>observer.disconnect();},[full]);
 useEffect(()=>{if(scroll.current)scroll.current.scrollTo({top:0,left:0});},[number]);
 useEffect(()=>{if(!full)return;const before=document.body.style.overflow;document.body.style.overflow='hidden';const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')setFull(false);};window.addEventListener('keydown',escape);return()=>{document.body.style.overflow=before;window.removeEventListener('keydown',escape);};},[full]);
 const base=page?.getViewport({scale:1}),scale=base?width/base.width*zoom/100:1,viewport=page?.getViewport({scale});
 async function follow(dest:unknown){if(!doc)return;try{const resolved=typeof dest==='string'?await doc.getDestination(dest):dest;if(!Array.isArray(resolved)||!resolved.length)return;const index=typeof resolved[0]==='number'?resolved[0]:await doc.getPageIndex(resolved[0]);setNumber(index+1);}catch{setError('Use the original PDF to follow this link.');}}
 const content=<section className={`workflow-reader ${full?'reader-expanded':''}`} aria-label="Zoomable workflow viewer">
  <div className="reader-toolbar"><strong>Workflow reference</strong><label>Page<select aria-label="Workflow page" value={number} onChange={e=>setNumber(Number(e.target.value))}>{Array.from({length:doc?.numPages||24},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}</select></label><div className="reader-zoom"><button type="button" aria-label="Zoom out workflow" disabled={zoom<=50} onClick={()=>setZoom(z=>Math.max(50,z-25))}>−</button><select aria-label="Workflow zoom" value={zoom} onChange={e=>setZoom(Number(e.target.value))}>{![50,75,100,125,150,175,200,225,250,275,300].includes(zoom)&&<option value={zoom}>{Math.round(zoom)}%</option>}{[50,75,100,125,150,175,200,225,250,275,300].map(z=><option key={z} value={z}>{z}%</option>)}</select><button type="button" aria-label="Zoom in workflow" disabled={zoom>=300} onClick={()=>setZoom(z=>Math.min(300,z+25))}>+</button></div><button type="button" onClick={()=>{setZoom(100);scroll.current?.scrollTo({left:0});}}>Fit width</button><button type="button" onClick={()=>setFull(v=>!v)}>{full?'Exit reading view':'Expand reading view'}</button><button type="button" onClick={onClose}>Close reference</button></div>
  <p className="reader-hint">Roll the mouse wheel to zoom at your cursor. Hold the left mouse button and drag to pan. Diagram links open the corresponding workflow.</p>
  {error&&<p role="alert" className="reader-error">{error}</p>}
  <div className="reader-scroll" ref={scroll}>{!page&&!error&&<p role="status">Loading workflow…</p>}{page&&viewport&&<div className="reader-paper" style={{width:viewport.width,height:viewport.height}}>{Array.from({length:Math.ceil(viewport.height/800)},(_,i)=><PageStrip key={`${number}-${zoom}-${width}-${i}`} page={page} scale={scale} offset={i*800} height={Math.min(800,viewport.height-i*800)} width={viewport.width}/>)}{links.map((link,i)=>{const rect=[...viewport.convertToViewportPoint(link.rect[0],link.rect[1]),...viewport.convertToViewportPoint(link.rect[2],link.rect[3])];return <button key={i} type="button" className="reader-link" aria-label={link.label} title={link.label} style={{left:Math.min(rect[0],rect[2]),top:Math.min(rect[1],rect[3]),width:Math.abs(rect[2]-rect[0]),height:Math.abs(rect[3]-rect[1])}} onClick={()=>void follow(link.dest)}/>;})}</div>}</div>
  <a className="reader-original" href={`/api/business-services?document=1#page=${number}&zoom=100`} target="_blank" rel="noreferrer">Open original PDF in a new tab ↗</a>
 </section>;
 return full?createPortal(content,document.body):content;
}



