"use client";
import {useEffect,useState,useCallback} from 'react';
import type {Period} from '../lib/market-demand';
const storageKey='cbd-demand-period';
export function useMarketPeriod(){
 const [period,setValue]=useState<Period>('weekly');
 useEffect(()=>{const read=()=>{try{const p=JSON.parse(sessionStorage.getItem(storageKey)||'"weekly"');if(p==='weekly'||p==='overall'||(p&&typeof p.start==='string'&&typeof p.end==='string'))setValue(p);}catch{}};read();window.addEventListener(storageKey,read);return()=>window.removeEventListener(storageKey,read);},[]);
 const setPeriod=useCallback((p:Period)=>{setValue(p);try{sessionStorage.setItem(storageKey,JSON.stringify(p));window.dispatchEvent(new Event(storageKey));}catch{}},[]);
 return [period,setPeriod] as const;
}
