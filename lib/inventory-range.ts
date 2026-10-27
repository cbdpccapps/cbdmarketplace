import {listingRates} from './listing-rates';
import {propertyPrice} from './property-price';
export function sliderPosition(value:number,limit:number){return 1000*Math.log1p(Math.max(0,value))/Math.log1p(Math.max(1,limit));}
export function sliderAmount(position:number,limit:number,money=false){
 if(position<=0)return 0;if(position>=1000)return limit;
 const value=Math.expm1(position/1000*Math.log1p(Math.max(1,limit)));
 const step=money?(value<100000?1000:value<1000000?5000:value<10000000?50000:500000):(value<1000?5:value<5000?25:100);
 return Math.min(limit,Math.round(value/step)*step);
}
export function inventoryPrices(p:Parameters<typeof listingRates>[0],transaction:string){
 return listingRates(p).filter(r=>transaction==='All'||r.transaction===transaction).map(r=>propertyPrice({priceLabel:r.label.split(' (calculated:')[0],transaction:r.transaction,area:p.area}).total).filter((n):n is number=>n!==undefined&&Number.isFinite(n));
}
