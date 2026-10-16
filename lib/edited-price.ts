const amountPattern=/(?:₱|PHP\s*|P\s*)?\d[\d,]*(?:\.\d+)?\s*(?:billion|million|thousand|[bmk])?\b/i;
/** Keep the two editable price fields consistent; never rewrite original raw text. */
export function editedPrice(current:{price:string;priceLabel:string},key:'price'|'priceLabel',value:string){
 if(key==='priceLabel'){
  const m=value.normalize('NFKC').match(/(?:₱|PHP\s*|P\s*)?(\d[\d,]*(?:\.\d+)?)\s*(billion|million|thousand|[bmk])?\b/i);
  const scale:Record<string,number>={b:1e9,billion:1e9,m:1e6,million:1e6,k:1e3,thousand:1e3};
  return {priceLabel:value,price:m?String(Number(m[1].replaceAll(',',''))*(scale[m[2]?.toLowerCase()]||1)):''};
 }
 const n=Number(value);if(!value.trim()||!Number.isFinite(n)||n<=0)return {price:value,priceLabel:''};
 const quote=`₱${n.toLocaleString('en-US',{maximumFractionDigits:2})}`;
 const label=current.priceLabel;
 // A numeric edit replaces an entire range/compound quote, rather than keeping
 // an obsolete endpoint. Single-rate units and qualifiers remain intact.
 const complex=/\d.*[-–].*\d|\bsale\b.*\blease\b|\blease\b.*\bsale\b/i.test(label);
 return {price:value,priceLabel:!complex&&amountPattern.test(label)?label.replace(amountPattern,quote):quote};
}
