import {expandAreaLabels} from './property-area-labels';
type Draft={title:string;transaction:string;type:string;location:string;area:string;priceLabel:string;[key:string]:unknown};
const known=(value:unknown)=>typeof value==='string'&&value.trim()&&!/^(?:not provided|not applicable|n\/a)$/i.test(value.trim());
const safe=(value:unknown)=>known(value)&&! /commission|owner contact|internal note|https?:|@|\b09\d{9}\b/i.test(String(value));
function bold(value:string){return Array.from(value).map(c=>{const n=c.codePointAt(0)!;return n>=65&&n<=90?String.fromCodePoint(0x1d5d4+n-65):n>=97&&n<=122?String.fromCodePoint(0x1d5ee+n-97):n>=48&&n<=57?String.fromCodePoint(0x1d7ec+n-48):c;}).join('');}
export function propertyPostTemplate(d:Draft,transaction:string,raw=''){
 if(raw.trim())return completeRawTemplate(d,transaction,raw);
 const title=known(d.title)?stripOfferWords(d.title):d.type;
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
// Preserve source facts verbatim, including fields the structured extractor does not know.
/** "FOR SALE | FOR RENT | FOR LEASE | BGC" -> "BGC": every leading offer word goes, the offer is printed once. */
export function stripOfferWords(title:string){
 return title.normalize('NFKC').replace(/^(?:\s*(?:for\s+(?:sale|lease|rent)|sale|lease|rent)\s*(?:[/&|:–—-]|\band\b|\bor\b)?\s*)+/i,'').replace(/[\s|]+$/,'').trim();
}
// A line that only names a section. headingKind says where the lines under it belong.
const HEADING=/^(?:[\p{L}&/' -]{0,40}\s)?(?:details?|features?|highlights?|amenities|inclusions?|specifications?|overview|information|advantages?|accessibility|rates?|pricing|prices?|rent(?:al)?|terms?(?:\s*(?:and|&)\s*conditions?)?|conditions?|requirements?|inquiries|viewing)$|^(?:available|estimated|ideal|other|permitted)\s[\p{L}&/' -]{0,30}(?:uses|lots|units|options|prices)$/iu;
function headingKind(line:string){
 const t=line.normalize('NFKC').replace(/[\p{Extended_Pictographic}\uFE0F]/gu,'').replace(/^[\s◽◾▪◆◇•*-]+/u,'').replace(/[\s:.]+$/,'').trim();
 if(t.length<4||t.split(/\s+/).length>6||/\d|₱/.test(t)||!HEADING.test(t))return '';
 const k=t.toLowerCase();
 return /contact|inquir|viewing/.test(k)?'contact':/rate|pric|\brent|terms|payment|condition/.test(k)?'rates':/available .*(?:lots|units|options)|details|specification|overview|information|availability/.test(k)?'details':'highlights';
}
function completeRawTemplate(d:Draft,transaction:string,raw:string){
 const lines=expandAreaLabels(raw).normalize('NFKC').replace(/\*\*|__/g,'').split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
 const details:string[]=[],highlights:string[]=[],rates:string[]=[],intro:string[]=[],tags:string[]=[],closing:string[]=[];
 const title=stripOfferWords(known(d.title)?d.title:lines[0]||d.type);
 let privateSection=false,part='';
 for(let i=0;i<lines.length;i++){
  const original=lines[i],line=original.replace(/^(?:[•◽◾▪◆◇📌*\s-]|[\p{Extended_Pictographic}️])+/u,'').trim();
  if(!line)continue;
  if(/^(?:private (?:details|notes)|internal notes|owner contact|commission details)\s*:?$/i.test(line)){privateSection=true;continue;}
  if(/^(?:property details|office details|property highlights|features|amenities|leasing rate|rental rate|selling price|price and terms)\s*:?$/i.test(line)){privateSection=false;part=headingKind(line);continue;}
  if(privateSection)continue;
  const kind=headingKind(original);
  if(kind){part=kind;continue;}
  if(part==='contact')continue;
  if(/^#/.test(line)){tags.push(...line.match(/#[\p{L}\p{N}_]+/gu)||[]);continue;}
  if(/^(?:📱|☎|📞)/u.test(original)||/^(?:contact\b|call\b|message\b|licensed real estate|PRC\b|for (?:exclusive )?inquiries|inquiries\b)/i.test(line)||/\b(?:commission|owner contact|internal notes)\b|\b(?:09\d{2}|\+?63\s*9\d{2})[\s\d-]{7,}/i.test(line))continue;
  if(i===0&&(/\bfor (?:sale|lease|rent)\b/i.test(line)||line===d.title.normalize('NFKC')))continue;
  // The company line, closing taglines and footnotes are not property facts.
  if(/^cbd property consultancy(?: corp)?\.?$/i.test(line))continue;
  if(/^\*.+\*$/.test(original)){closing.push(original.replace(/^\*+|\*+$/g,''));continue;}
  if(!/[a-z]/.test(line)&&/[A-Z]{3}/.test(line)&&line.split(/\s+/).length>=3&&!/\d|:/.test(line)&&/[.!]$/.test(line)){closing.push(line);continue;}
  if(i>1&&!/^[•◽◾▪◆◇🔹🔸*-]/u.test(original)&&line.split(/\s+/).length>=12&&/[.!]$/.test(line)&&!/:/.test(line)){(details.length||highlights.length||rates.length?closing:intro).push(line);continue;}
  if(part==='rates'){rates.push(line);continue;}
  if(part==='details'&&!/^(?:monthly rent|rental|selling price|price)\b/i.test(line)){details.push(line);continue;}
  // A prose introduction stays intact; the remaining unclassified lines are highlights.
  if(i===1&&!/^[•◽◾▪◆◇🔹🔸*-]/u.test(original)&&!/:|\b(?:floor|area|price|rate|cusa|dues|year built)\b/i.test(line)){intro.push(line);continue;}
  if(/^(?:(?:selling|sale|rental|lease|leasing)\s*(?:price|rate)?|price|rent|cusa|association dues|monthly dues|dues|vat|deposit|security deposit|advance|payment terms|lease terms|terms|minimum lease|escalation)\s*[:=]|^[₱P]\s*[\d,]+(?:\.\d+)?/i.test(line))rates.push(line);
  else if(/^(?:(?:available\s+)?(?:floor|area)|floor area|lot area|unit size|location|address|project|building name|bedrooms?|bathrooms?|parking|furnishing|handover|condition|availability|intended use|property type|fully furnished|semi[- ]?furnished|furnished|unfurnished|bare)\b|^[^:]*\b\d[\d,.]*\s*sqm\b(?!.*[₱])|subdivid|subdivis|peza|direct to owner/i.test(line))details.push(line);
  else if(/^[\d,.]+\s*(?:sqm|sq\.?\s*m)\s*[:=]\s*[₱P]\s*\d/i.test(line)||/\d.*\b(?:advance|deposit|escalation|cusa)\b|\b(?:advance|deposit)\b.*\d/i.test(line))rates.push(line);
  else highlights.push(line);
 }
 const all=details.concat(highlights).join('\n');
 const specificLocation=title.match(/\b(?:inside|in|at)\s+(.+)$/i)?.[1];
 const location=specificLocation|| (known(d.location)?d.location:'');
 if(location&&!/^(?:location|address)\s*:/im.test(all))details.unshift(`Location: ${location}`);
 if(known(d.area)&&!/(?:area|sqm|sq\.?\s*m)/i.test(all))details.push(`${/lot/i.test(d.type)?'Lot Area':'Available Area'}: ${d.area}`);
 if(!rates.some(v=>/^(?:selling|sale|rental|lease|leasing|price|rent)\b|[₱]\s*\d|^P\s*\d/i.test(v)))rates.unshift(safe(d.priceLabel)?d.priceLabel:'PM FOR THE PRICE');
 // Never add a size when the headline already states one (floor area, lot area or hectares).
 const area=known(d.area)&&/\d/.test(String(d.area))&&!/[₱]/.test(String(d.area))&&!/\d\s*(?:sqm|sq\.?\s*m|m²|m2|hectares?|has?\b)/i.test(title)?`${d.area}${/\|/.test(title)?' |':''} `:'';
 const tag=(v:string)=>'#'+v.replace(/[^\p{L}\p{N}]/gu,'');
 if(location)tags.push(tag(location));
 if(known(d.type))tags.push(tag(`${d.type} ${transaction}`));
 if(/\bbgc\b/i.test(raw)&&/office/i.test(d.type)){tags.push('#OfficeSpaceBGC');if(transaction.includes('Lease'))tags.push('#BGCOfficeForLease');}
 if(/peza\s+registered/i.test(raw))tags.push('#PEZARegistered');
 tags.push('#CBDPropertyConsultancy');
 const section=(heading:string,rows:string[])=>rows.length?`🔹 ${bold(heading)}\n${[...new Set(rows)].map(v=>'◽️ '+v).join('\n')}`:'';
 return [bold(`${transaction.toUpperCase()} | ${area}${title}`.toUpperCase()),intro.join('\n\n')||`${known(d.type)?d.type:'Property'} available ${transaction.toLowerCase()}${location?' in '+location:''}. Contact us for details and viewing.`,section(/office/i.test(d.type)?'Office Details':'Property Details',details),section('Property Highlights',highlights),section(transaction.includes('Sale')&&transaction.includes('Lease')?'Price / Rental Rate':transaction.includes('Lease')?'Leasing Rate':'Selling Price',rates),closing.join('\n\n'),`📱 ${bold('Contact Us Today for More Details and Site Viewing')}\n${bold('0917 109 2960 | VIBER | WHATSAPP')}\n${bold('Licensed Real Estate Broker – PRC# 0000777')}`,[...new Set(tags)].join(' ')].filter(Boolean).join('\n\n');
}
export function templateExtractionText(text:string){
 const normalized=text.split(/📱/)[0].normalize('NFKC').replace(/^#.*$/gm,'');
 return normalized.replace(/🔹\s*Property Highlights\s*\n([\s\S]*?)(?=🔹|$)/i,(_,body)=>`Features: ${body.replace(/◽️?/g,'').trim().split(/\n+/).map((line:string)=>line.replace(/^(?:features|amenities|property features)\s*:\s*/i,'')).join('; ')}\n`)
 .replace(/🔹\s*(Selling Price|Rental Rate|Leasing Rate|Price \/ Rental Rate)\s*\n\s*◽️?\s*([^\n]+)/gi,(_,label,value)=>/^(?:rental rate|selling price|price|leasing rate)\s*:/i.test(value)?value:`${label==='Price / Rental Rate'?'Price':label==='Leasing Rate'?'Rental Rate':label}: ${/PM FOR THE PRICE/i.test(value)?'Not provided':value}`)
 .trim();
}
