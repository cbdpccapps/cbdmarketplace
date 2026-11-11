type Input={transaction:string;rawText?:string;price?:number;priceLabel?:string;area?:number};
const round=(n:number)=>Math.round((n+Number.EPSILON)*100)/100;
const money=(n:number)=>`₱${n.toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2})}`;
export function estimatedLeasePricing(p:Input){
 if(p.transaction!=='For Lease')return null;
 const lines=(p.rawText||'').normalize('NFKC').split(/\r?\n/).map(s=>s.replace(/^[^\p{L}\p{N}₱$]+/u,'').replace(/[\\*]+$/,'').trim());
 const value=(re:RegExp)=>lines.find(s=>re.test(s))?.split(/:\s*/).slice(1).join(': ').trim();
 const amount=(s?:string)=>{const m=s?.match(/(?:₱|PHP\s*)([\d,]+(?:\.\d+)?)/i);return m?Number(m[1].replaceAll(',','')):undefined;};
 const gross=value(/^(?:gross leasable area|gross floor area|GLA)\s*:/i)?.match(/([\d,.]+)\s*(?:sqm|sq\.?\s*m|m2)/i);
 const area=gross?Number(gross[1].replaceAll(',','')):p.area;
 const monthly=(s?:string)=>{
  if(!s||/\$|USD|\b(?:year|annum|annual|day|daily|week|weekly|hour|quarter|sqft|square feet|usable|net area|million|thousand)\b|\d\s*[mkb]\b|\d\s*[-–]\s*\d/i.test(s))return undefined;
  const n=amount(s);if(n===undefined)return undefined;
  return /(?:\/|per)\s*(?:sqm|sq\.?\s*m|m2)/i.test(s)?(area&&area>0?round(n*area):undefined):n;
 };
 const basicQuote=value(/^(?:monthly basic rent|basic (?:monthly )?rent|monthly rent)\s*:/i);
 // Specific fit-out rates must match this unit, not another space's quoted rate.
 const semi=/semi[- ]fitted/i.test(lines[0]||'');
 const rate=value(semi?/^semi[- ]fitted rate\s*:/i:/^(?:rental rate|lease rate|leasing rate|base rent)\s*:/i)||value(/^(?:rental rate|lease rate|leasing rate)\s*:/i);
 const basic=monthly(basicQuote)||monthly(rate);
 const commonQuote=value(/^(?:monthly (?:CAMC|CUSA)|monthly association dues)\s*:/i);
 const commonRate=value(/^(?:CAMC|CUSA|association dues|common area maintenance(?: charges)?)\s*:/i);
 const common=monthly(commonQuote)??monthly(commonRate);
 const commonLabel=lines.some(s=>/^(?:monthly )?CAMC\s*:/i.test(s))?'CAMC':lines.some(s=>/^(?:monthly )?CUSA\s*:/i.test(s))?'CUSA':'Association dues';
 const acStart=lines.findIndex(s=>/^air[- ]conditioning charges|^A\/C charges/i.test(s));
 const scenarios:{label:string;charge:number;quote:string}[]=[];
 let unresolvedAC=false;
 if(acStart>=0)for(const s of lines.slice(acStart+1)){
  if(!s)continue;
  const m=s.match(/^([^:]+):\s*((?:₱|PHP)[\d\s,.]+.*)$/i);if(!m)break;
  const charge=monthly(m[2]);if(charge===undefined){unresolvedAC=true;continue;}
  scenarios.push({label:m[1],charge,quote:m[2]});
 }
 const start=lines.findIndex(s=>/^estimated monthly (?:cost|total)s?\s*:?$/i.test(s));
 const quoted:{label:string;amount:number}[]=[];
 if(start>=0)for(const s of lines.slice(start+1)){
  if(!s)continue;const m=s.match(/^([^:]+):\s*((?:₱|PHP)[\d\s,.]+)(?:\/month)?\s*$/i);if(!m)break;
  const n=amount(m[2]);if(n!==undefined)quoted.push({label:m[1],amount:n});
 }
 if(p.price&&![basic,amount(rate),...quoted.map(t=>t.amount)].includes(p.price))return null;
 if(basic===undefined||common===undefined||unresolvedAC)return null;
 if(/\b(?:inclusive|included|all[- ]in)\b/i.test([basicQuote,rate,p.priceLabel].join(' ')))return null;
 const conflict=(basicQuote&&rate&&monthly(rate)!==undefined&&Math.abs(basic-monthly(rate)!)>.02)||(commonQuote&&commonRate&&monthly(commonRate)!==undefined&&Math.abs(common-monthly(commonRate)!)>.02);
 if(conflict)return {amount:'Monthly estimate needs confirmation',notes:[`Quoted basic rent: ${basicQuote||rate}`,`${commonLabel}: ${commonQuote||commonRate}`,'Quoted monthly amounts do not match the area × rate calculation. Confirm the billing basis with the property manager.']};
 const options=scenarios.length?scenarios:[{label:'Listed charges only',charge:0,quote:''}];
 const primary=options.find(s=>/^regular operations/i.test(s.label))||options[0];
 const total=(s:typeof primary)=>round(basic+common+s.charge);
 const notes=[`/ month · Estimated ${scenarios.length?'total':'subtotal'} · ${primary.label}`,
  ...options.filter(s=>s!==primary).map(s=>`${s.label}: ${money(total(s))}/month (estimated)`),
  `Basic rent: ${money(basic)}/month${rate?` (${rate})`:''}`,
  `${commonLabel}: ${money(common)}/month${commonRate?` (${commonRate})`:''}`];
 if(area&&[rate,commonRate,...scenarios.map(s=>s.quote)].some(s=>s&&/sqm|sq\.?\s*m/i.test(s)))notes.push(`Calculation basis: ${area.toLocaleString('en-US')} sqm${gross?' gross leasable area':''}.`);
 if(scenarios.length)notes.push(`A/C per month — ${scenarios.map(s=>`${s.label}: ${money(s.charge)} (${s.quote.replace(/\/month$/i,'')})`).join('; ')}`);
 const exclusions=lines.find(s=>/\bexcludes\b/i.test(s)&&/VAT|parking|electricity/i.test(s));
 notes.push(exclusions?exclusions.replace(/^.*?(Excludes\b)/i,'$1'):'Includes only the itemized rent and charges above. Taxes, parking, utilities and any other charges require confirmation.');
 if(!scenarios.length)notes.push('A/C charge not specified; not included in this subtotal.');
 const parking=value(/^parking (?:rental|fee|rate)\s*:/i);if(parking)notes.push(`Optional parking: ${parking}`);
 for(const q of quoted){const s=options.find(s=>s.label.replace(/\s*\([^)]*\)/g,'').toLowerCase()===q.label.toLowerCase());if(s&&Math.abs(q.amount-total(s))>.02)notes.push(`Source quotes ${money(q.amount)} for ${q.label}; itemized calculation gives ${money(total(s))}. Confirm with the property manager.`);}
 const lease=lines.find(s=>/lease(?:d)? through\s+/i.test(s))?.match(/lease(?:d)? through\s+([A-Za-z]+\s+\d{4})/i)?.[1];
 if(lease)notes.push(`Availability: listing indicates lease through ${lease}; later availability unconfirmed.`);
 if(lines.some(s=>/published rental rate is negotiable/i.test(s)))notes.push('Published rental rate negotiable, subject to landlord review.');
 return {amount:money(total(primary)),notes};
}
