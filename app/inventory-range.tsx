"use client";
export function InventoryRange({label,min,max,limit,onMin,onMax,money=false}:{label:string;min:string;max:string;limit:number;onMin:(v:string)=>void;onMax:(v:string)=>void;money?:boolean}){
 const lower=Number(min)||0,upper=max?Number(max):limit;
 return <fieldset className="inventory-range"><legend>{label}</legend>
  <div className="range-sliders"><input aria-label={`${label} minimum slider`} type="range" min={0} max={limit} step="any" value={Math.min(lower,limit)} onChange={e=>onMin(String(Math.min(Number(e.target.value),upper)))}/><input aria-label={`${label} maximum slider`} type="range" min={0} max={limit} step="any" value={Math.min(upper,limit)} onChange={e=>onMax(String(Math.max(Number(e.target.value),lower)))}/></div>
  <div className="range-values"><label>{money?'₱ Min':'Min sqm'}<input aria-label={`${label} minimum`} type="number" min="0" value={min} placeholder="Any" onChange={e=>onMin(e.target.value)}/></label><label>{money?'₱ Max':'Max sqm'}<input aria-label={`${label} maximum`} type="number" min="0" value={max} placeholder="Any" onChange={e=>onMax(e.target.value)}/></label></div>
 </fieldset>;
}
