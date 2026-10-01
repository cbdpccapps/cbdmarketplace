type PriceInput={price?:number;priceLabel?:string;area?:number;transaction?:string};
export const peso=(value:number)=>`₱${value.toLocaleString('en-US',{maximumFractionDigits:2})}`;
export function propertyPrice(p:PriceInput){
 const raw=(p.priceLabel||'').normalize('NFKC').trim();
 const missing={label:'Ask property manager for price',total:undefined as number|undefined,calculated:false};
 if(/\b(?:USD|US\$|dollars?)\b|\$/.test(raw))return {...missing,label:raw};
 const match=raw.match(/(?:₱|PHP\s*|P\s*)?(\d[\d,]*(?:\.\d+)?)\s*(billion|million|thousand|[bmk])?\b/i);
 const amount=match?Number(match[1].replaceAll(',',''))*({b:1e9,billion:1e9,m:1e6,million:1e6,k:1e3,thousand:1e3}[match[2]?.toLowerCase()||'']||1):p.price;
 if(!amount||!Number.isFinite(amount)||amount<0||/^\s*-/.test(raw))return missing;
 // Multiple quoted prices never silently become one endpoint or a midpoint.
 const range=raw.match(/(?:₱|PHP\s*|P\s*)?(\d[\d,]*(?:\.\d+)?)\s*([bmk])?\s*[-–]\s*(?:₱|PHP\s*|P\s*)?(\d[\d,]*(?:\.\d+)?)\s*([bmk])?\b/i);
 if(range){const scale=(u:string)=>({b:1e9,m:1e6,k:1e3}[u.toLowerCase()]||1);return {...missing,label:raw.replace(range[0],`${peso(Number(range[1].replaceAll(',',''))*scale(range[2]||range[4]||''))}–${peso(Number(range[3].replaceAll(',',''))*scale(range[4]||range[2]||''))}`)};}
 if(/\b(?:sale|lease)\b.*\b(?:sale|lease)\b/i.test(raw))return {...missing,label:raw};
 const perArea=/(?:\/|per)\s*(?:sq\.?\s*m\.?|sqm|m[²2]|square\s*met(?:er|re)s?)/i.test(raw);
 const time=/\b(?:day|night|week|year|annum|annual|daily|nightly|weekly|yearly)\b/i.exec(raw)?.[0];
 const period=time?` / ${/annual|annum|year/i.test(time)?'year':/day|daily/i.test(time)?'day':/night/i.test(time)?'night':'week'}`:/month|monthly|mo\b/i.test(raw)||p.transaction==='For Lease'?' / month':'';
 const qualifiers=[/\+\s*VAT|exclusive\s+of\s+VAT|excl\.?\s*VAT/i.test(raw)&&'+ VAT',/VAT\s*inclusive|inclusive\s*(?:of\s*)?VAT/i.test(raw)&&'VAT inclusive',/\bNET\b/i.test(raw)&&'NET',/\bGROSS\b/i.test(raw)&&'Gross',/negotiable/i.test(raw)&&'negotiable',/CUSA|association dues/i.test(raw)&&'— confirm dues with manager'].filter(Boolean).join(' ');
 if(/sq\.?\s*ft|square\s*feet/i.test(raw))return {...missing,label:`${peso(amount)}/sqft${period} · Total: ask property manager`};
 const calculated=perArea&&!!p.area&&p.area>0&&Number.isFinite(p.area);
 const total=perArea?(calculated?amount*p.area!:undefined):amount;
 const label=calculated?`${peso(total!)}${period}${qualifiers?' '+qualifiers:''} (calculated: ${peso(amount)}/sqm × ${p.area!.toLocaleString('en-US')} sqm)`: `${peso(amount)}${perArea?'/sqm':''}${period}${qualifiers?' '+qualifiers:''}${perArea?' · Total: ask property manager':''}`;
 return {label,total,calculated};
}
export const formatPropertyPrice=(p:PriceInput)=>propertyPrice(p).label;
