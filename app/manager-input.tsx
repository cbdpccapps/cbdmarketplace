"use client";
import {useState} from 'react';
import {managerNames} from '../lib/listing-managers';
export function ManagerInput({value,onChange,options}:{value:string;onChange:(value:string)=>void;options:string[]}){
 const [typed,setTyped]=useState(''),names=managerNames(value);
 function add(text:string){if(text.trim()){onChange(managerNames(value,text).join('; '));setTyped('');}}
 return <div className="manager-picker" role="group" aria-label="Listing managers">
  <div className="manager-selected">{names.map(name=><span key={name.toLowerCase()}>{name}<button type="button" aria-label={`Remove manager ${name}`} onClick={e=>{e.preventDefault();onChange(names.filter(n=>n!==name).join('; '));}}>×</button></span>)}</div>
  <select aria-label="Add a frequently used listing manager" value="" onChange={e=>add(e.target.value)}>
   <option value="">Choose a manager to add</option>
   {managerNames(...options).filter(name=>!names.some(n=>n.toLowerCase()===name.toLowerCase())).map(name=><option key={name} value={name}>{name}</option>)}
  </select>
  <div className="manager-add"><input aria-label="New listing manager name" value={typed} onChange={e=>setTyped(e.target.value)} onBlur={()=>add(typed)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();add(typed);}}} placeholder="Type another manager name"/><button type="button" onClick={()=>add(typed)} disabled={!typed.trim()}>Add name</button></div>
  <small>Choose multiple names, or type a name and press Enter. Each selected name is saved with this listing.</small>
 </div>;
}
