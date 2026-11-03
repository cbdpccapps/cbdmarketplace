"use client";
import {useMemo,useState} from 'react';
import {preferredLocations,locationKey} from '../lib/requirement-preferences';
export function PreferredLocations({value,onChange,options=[]}:{value:string;onChange:(value:string)=>void;options?:string[]}){
 const [text,setText]=useState('');const selected=useMemo(()=>preferredLocations(value),[value]);
 const add=(name:string)=>{const combined=[...selected,...preferredLocations(name)],seen=new Set<string>();onChange(combined.filter(v=>{const k=locationKey(v);if(seen.has(k))return false;seen.add(k);return true;}).join(' | ')||'Not provided');setText('');};
 const suggestions=useMemo(()=>[...new Set([...options,'BGC','Makati','Taguig','Pasig','Quezon City','Mandaluyong','Pasay','Parañaque','Alabang','Las Piñas','Muntinlupa'])],[options]);
 const available=useMemo(()=>suggestions.filter(v=>v&&!/not provided/i.test(v)&&!selected.some(s=>locationKey(s)===locationKey(v))),[suggestions,selected]);
 return <div className="preferred-project-picker"><strong>Preferred locations</strong><p>Choose one or more locations, or type another. Matches may be in any selected location.</p><div className="preferred-project-controls"><select aria-label="Choose preferred location" value="" onChange={e=>add(e.target.value)}><option value="">Choose a saved or common location</option>{available.map(v=><option key={v}>{v}</option>)}</select><input aria-label="Type preferred location" placeholder="Type location; separate alternatives with |" value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();add(text);}}}/><button className="btn secondary" type="button" disabled={!text.trim()} onClick={()=>add(text)}>Add location</button></div><div className="preferred-project-tags">{selected.map((v,i)=><button type="button" key={`${v}-${i}`} aria-label={`Remove location ${v}`} onClick={()=>onChange(selected.filter((_,j)=>j!==i).join(' | ')||'Not provided')}>{v} ×</button>)}</div></div>;
}
