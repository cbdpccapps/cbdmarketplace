"use client";
import {BufferedSearchInput} from './responsive-input';
import {sliderPosition,sliderAmount} from '../lib/inventory-range';
export function InventoryRange({label,min,max,limit,onMin,onMax,money=false}:{label:string;min:string;max:string;limit:number;onMin:(v:string)=>void;onMax:(v:string)=>void;money?:boolean}){
 const lower=Number(min)||0,upper=max?Number(max):limit;
 return <fieldset className="inventory-range"><legend>{label}</legend>
  <div className="range-sliders"><input aria-label={`${label} minimum slider`} aria-valuetext={lower.toLocaleString('en-US')} type="range" min={0} max={1000} step={1} value={sliderPosition(Math.min(lower,limit),limit)} onChange={e=>onMin(String(Math.min(sliderAmount(Number(e.target.value),limit,money),upper)))}/><input aria-label={`${label} maximum slider`} aria-valuetext={max?upper.toLocaleString('en-US'):'No maximum'} type="range" min={0} max={1000} step={1} value={sliderPosition(Math.min(upper,limit),limit)} onChange={e=>onMax(Number(e.target.value)===1000?'':String(Math.max(sliderAmount(Number(e.target.value),limit,money),lower)))}/></div>
  <div className="range-values"><label>{money?'₱ Min':'Min sqm'}<BufferedSearchInput aria-label={`${label} minimum`} type="number" min="0" value={min} placeholder="Any" onValue={onMin}/></label><label>{money?'₱ Max':'Max sqm'}<BufferedSearchInput aria-label={`${label} maximum`} type="number" min="0" value={max} placeholder="Any" onValue={onMax}/></label></div>
 </fieldset>;
}
