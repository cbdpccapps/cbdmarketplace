"use client";
import {useEffect,useLayoutEffect,useRef,type RefObject} from 'react';
export function useDiagramNavigation(ref:RefObject<HTMLDivElement|null>,zoom:number,setZoom:(value:number)=>void,options:{min:number;max:number;padding?:number;rootKey?:unknown;onNodeClick?:(id:string,from?:string)=>void}){
 const latest=useRef({zoom,setZoom,options});latest.current={zoom,setZoom,options};
 const anchor=useRef<{x:number;y:number;left:number;top:number;old:number}|null>(null);
 useLayoutEffect(()=>{const node=ref.current,a=anchor.current;if(!node||!a)return;const pad=options.padding||0,ratio=zoom/a.old;node.scrollLeft=(a.left+a.x-pad)*ratio+pad-a.x;node.scrollTop=(a.top+a.y-pad)*ratio+pad-a.y;anchor.current=null;},[zoom,ref,options.padding]);
 useEffect(()=>{const node=ref.current;if(!node)return;let drag:{x:number;y:number;left:number;top:number;id:number;target:Element|null;moved:boolean}|null=null;
  const wheel=(e:WheelEvent)=>{e.preventDefault();const {zoom,setZoom,options}=latest.current;const rect=node.getBoundingClientRect();anchor.current={x:e.clientX-rect.left-node.clientLeft,y:e.clientY-rect.top-node.clientTop,left:node.scrollLeft,top:node.scrollTop,old:zoom};const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?node.clientHeight:1);setZoom(Math.max(options.min,Math.min(options.max,zoom*Math.exp(-delta*.0015))));};
  const down=(e:PointerEvent)=>{if(e.button!==0)return;const target=(e.target as Element).closest('[data-graph-node],.reader-link');drag={x:e.clientX,y:e.clientY,left:node.scrollLeft,top:node.scrollTop,id:e.pointerId,target,moved:false};node.setPointerCapture(e.pointerId);node.classList.add('diagram-dragging');e.preventDefault();};
  const move=(e:PointerEvent)=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>5)drag.moved=true;if(drag.moved){node.scrollLeft=drag.left-dx;node.scrollTop=drag.top-dy;}};
  const up=(e:PointerEvent)=>{if(!drag||drag.id!==e.pointerId)return;const previous=drag;drag=null;node.classList.remove('diagram-dragging');if(node.hasPointerCapture(e.pointerId))node.releasePointerCapture(e.pointerId);if(!previous.moved&&e.type==='pointerup'){const id=previous.target?.getAttribute('data-graph-node');if(id)latest.current.options.onNodeClick?.(id,previous.target?.getAttribute('data-branch-from')||undefined);else if(previous.target instanceof HTMLButtonElement)previous.target.click();}};
  node.addEventListener('wheel',wheel,{passive:false});node.addEventListener('pointerdown',down);node.addEventListener('pointermove',move);node.addEventListener('pointerup',up);node.addEventListener('pointercancel',up);
  return()=>{node.removeEventListener('wheel',wheel);node.removeEventListener('pointerdown',down);node.removeEventListener('pointermove',move);node.removeEventListener('pointerup',up);node.removeEventListener('pointercancel',up);};
 },[ref,options.rootKey]);
}
