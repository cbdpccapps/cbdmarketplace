type Draft={title:string;transaction:string;type:string;location:string;area:string;priceLabel:string;[key:string]:unknown};
const known=(value:unknown)=>typeof value==='string'&&value.trim()&&!/^(?:not provided|not applicable|n\/a)$/i.test(value.trim());
const safe=(value:unknown)=>known(value)&&! /commission|owner contact|internal note|https?:|@|\b09\d{9}\b/i.test(String(value));
function bold(value:string){return Array.from(value).map(c=>{const n=c.codePointAt(0)!;return n>=65&&n<=90?String.fromCodePoint(0x1d5d4+n-65):n>=97&&n<=122?String.fromCodePoint(0x1d5ee+n-97):n>=48&&n<=57?String.fromCodePoint(0x1d7ec+n-48):c;}).join('');}
export function propertyPostTemplate(d:Draft,transaction:string){
 const title=known(d.title)?d.title.replace(/^(?:for sale|for lease|for rent)(?:\s*\/\s*(?:for\s+)?(?:sale|lease|rent))?\s*[|:–—-]?\s*/i,''):d.type;
 const details:[string,string][]=[['Project','projectName'],['Location','location'],[/lot/i.test(d.type)?'Lot Area':'Floor Area','area'],['Bedrooms','beds'],['Bathrooms','baths'],['Parking','parking'],['Furnishing','furnishing'],['Floor Level','floorLevel'],['Intended Use','intendedUse'],['Ceiling Height','ceilingHeight'],['Truck Access','truckAccess'],['Loading Bays','loadingBays'],['Power','powerRequirement'],['Office Component','officeComponent'],['Workstations','workstations'],['Private Rooms','privateRooms'],['Meeting Rooms','meetingRooms'],['Frontage','frontage'],['Backup Power','backupPower'],['Operating Hours','operatingHours'],['Availability','availability']];
 const rows=details.filter(([,key])=>safe(d[key])).map(([label,key])=>`◽️ ${label}: ${d[key]}`);
 const highlights=['features','amenities'].flatMap(key=>safe(d[key])?String(d[key]).split(/[\n;]+/).map(v=>v.replace(/^[•◽️\s-]+/u,'').trim()).filter(Boolean):[]);
 const tags=[d.location,d.type].filter(known).map(v=>'#'+String(v).replace(/[^\p{L}\p{N}]/gu,''));
 return [bold(`${transaction.toUpperCase()} | ${title.toUpperCase()}`),`${known(d.type)?d.type:'Property'} available ${transaction.toLowerCase()}${known(d.location)?` in ${d.location}`:''}${known(d.area)?`, with a listed area of ${d.area}`:''}. Contact us for more details and viewing.`,
 `🔹 ${bold('Property Details')}\n${rows.join('\n')||'◽️ Details to be confirmed'}`,
 highlights.length?`🔹 ${bold('Property Highlights')}\n${[...new Set(highlights)].map(v=>'◽️ '+v).join('\n')}`:'',
 `🔹 ${bold(transaction.includes('Sale')&&transaction.includes('Lease')?'Price / Rental Rate':transaction.includes('Lease')?'Rental Rate':'Selling Price')}\n◽️ ${safe(d.priceLabel)?d.priceLabel:bold('PM FOR THE PRICE')}${safe(d.terms)?`\n◽️ Terms: ${d.terms}`:''}`,
 `📱 ${bold('Contact Us Today for More Details and Viewing')}\n${bold('0917 109 2960 | VIBER | WHATSAPP')}\n${bold('Licensed Real Estate Broker – PRC# 0000777')}`,
 [...new Set([...tags,'#CBDPropertyConsultancy'])].join(' ')].filter(Boolean).join('\n\n');
}
export function templateExtractionText(text:string){
 const normalized=text.split(/📱/)[0].normalize('NFKC').replace(/^#.*$/gm,'');
 return normalized.replace(/🔹\s*Property Highlights\s*\n([\s\S]*?)(?=🔹|$)/i,(_,body)=>`Features: ${body.replace(/◽️?/g,'').trim().split(/\n+/).join('; ')}\n`)
 .replace(/🔹\s*(Selling Price|Rental Rate|Price \/ Rental Rate)\s*\n\s*◽️?\s*([^\n]+)/gi,(_,label,value)=>`${label==='Price / Rental Rate'?'Price':label}: ${/PM FOR THE PRICE/i.test(value)?'Not provided':value}`)
 .trim();
}
