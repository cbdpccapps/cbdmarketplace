"use client";
import {useEffect,useRef,useState,type InputHTMLAttributes} from 'react';

/** Keep keystrokes local; run inventory searches only after a short pause. */
export function BufferedSearchInput({value,onValue,...props}:Omit<InputHTMLAttributes<HTMLInputElement>,'value'|'onChange'> & {value:string;onValue:(value:string)=>void}){
 const [text,setText]=useState(value),timer=useRef<ReturnType<typeof setTimeout>|null>(null),callback=useRef(onValue),emitted=useRef<string|null>(null);
 callback.current=onValue;
 const clear=()=>{if(timer.current!==null){clearTimeout(timer.current);timer.current=null;}};
 // An acknowledgement of our last search must not overwrite newer keystrokes.
 useEffect(()=>{if(value===emitted.current)return;clear();setText(value);},[value]);
 useEffect(()=>()=>clear(),[]);
 function emit(next:string){emitted.current=next;callback.current(next);}
 function flush(){clear();if(text!==value)emit(text);}
 return <input {...props} value={text} onChange={event=>{const next=event.target.value;setText(next);clear();timer.current=setTimeout(()=>{timer.current=null;emit(next);},180);}} onBlur={event=>{flush();props.onBlur?.(event);}} onKeyDown={event=>{if(event.key==='Enter')flush();props.onKeyDown?.(event);}}/>;
}
export function useSettledValue<T>(value:T,delay=220){
 const [settled,setSettled]=useState(value);
 useEffect(()=>{const timer=setTimeout(()=>setSettled(value),delay);return()=>clearTimeout(timer);},[value,delay]);
 return settled;
}
