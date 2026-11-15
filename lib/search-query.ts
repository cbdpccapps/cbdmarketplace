import {listingTransactions} from './listing-transactions';

/** Numbers, sizes and offers typed into the search box, read as filters instead of exact words. */
export type SearchFilters={priceMin?:number;priceMax?:number;areaMin?:number;areaMax?:number;bedsMin?:number;studio?:boolean;transaction?:'For Sale'|'For Lease';rest:string;labels:string[]};
type Listing={price?:number;priceLabel?:string;area?:number;beds?:number;type?:string;title?:string;rawText?:string;transaction?:string};

const NUM=String.raw`(\d[\d,]*(?:\.\d+)?)`;
const MONEY_SUFFIX=String.raw`(k|m|mil|million|thousand|milyon)`;
const AREA_UNIT=String.raw`(?:sq\.?\s*m\.?|sqm|square\s*meters?|m2|m²|sq\s*meters?)`;
const NOT_PRICE=String.raw`(?![\d.,]*\s*(?:br\b|bed|bath|t&b|tb\b|floor|flr|storey|slot|car|parking|pax|seat|work|${AREA_UNIT}))`;
const BELOW=String.raw`(?:under|below|less\s+than|max(?:imum)?|up\s+to|not\s+more\s+than|within|budget(?:\s+(?:of|is))?|hanggang)`;
const ABOVE=String.raw`(?:over|above|more\s+than|at\s+least|min(?:imum)?|from|starting(?:\s+at)?)`;
const AROUND=String.raw`(?:around|about|approx(?:imately|\.)?|mga|~)`;
const P=String.raw`(?:₱|php|p(?=\s*\d))?\s*`;

function amount(n:string,suffix?:string){
 let v=Number(n.replace(/,/g,''));const s=(suffix||'').toLowerCase();
 if(/^(?:m|mil|million|milyon)$/.test(s))v*=1e6;else if(/^(?:k|thousand)$/.test(s))v*=1e3;
 return v;
}
const peso=(v:number)=>v>=1e6?`₱${+(v/1e6).toFixed(2)}M`:v>=1e3?`₱${+(v/1e3).toFixed(1)}K`:`₱${v}`;

export function parseSearchQuery(query:string):SearchFilters{
 let q=` ${query.normalize('NFKC').toLowerCase().replace(/\s+/g,' ')} `;
 const f:SearchFilters={rest:'',labels:[]};
 const cut=(re:RegExp,fn:(...m:string[])=>boolean|void)=>{q=q.replace(re,(...m)=>fn(...(m as string[]))===false?m[0]:' ');};

 // Sizes: "100-200 sqm", "500+ sqm", "at least 300 sqm", "under 80 sqm", "100 sqm" (about 15% either way)
 cut(new RegExp(String.raw`${NUM}\s*(?:-|–|to)\s*${NUM}\s*${AREA_UNIT}`,'gi'),(_,a,b)=>{f.areaMin=amount(a);f.areaMax=amount(b);});
 cut(new RegExp(String.raw`${ABOVE}\s*${NUM}\s*${AREA_UNIT}|${NUM}\s*\+\s*${AREA_UNIT}|${NUM}\s*${AREA_UNIT}\s*(?:\+|and\s+(?:above|up)|or\s+more)`,'gi'),(_,a,b,c)=>{f.areaMin=amount(a||b||c);});
 cut(new RegExp(String.raw`${BELOW}\s*${NUM}\s*${AREA_UNIT}`,'gi'),(_,a)=>{f.areaMax=amount(a);});
 cut(new RegExp(String.raw`(?:${AROUND}\s*)?${NUM}\s*${AREA_UNIT}`,'gi'),(_,a)=>{const v=amount(a);f.areaMin=Math.floor(v*.85);f.areaMax=Math.ceil(v*1.15);});

 // Prices need a peso sign, a k/m suffix or a price word, so unit and floor numbers stay plain words.
 cut(new RegExp(String.raw`(₱|php)?\s*${NUM}\s*${MONEY_SUFFIX}?\s*(?:-|–|to)\s*${P}${NUM}\s*${MONEY_SUFFIX}?\b${NOT_PRICE}`,'gi'),(_,sign,a,s1,b,s2)=>{
  if(!(sign||s1||s2))return false;
  f.priceMin=amount(a,s1||s2);f.priceMax=amount(b,s2||s1);
 });
 cut(new RegExp(String.raw`${BELOW}\s*${P}${NUM}\s*${MONEY_SUFFIX}?\b${NOT_PRICE}`,'gi'),(_,a,s)=>{f.priceMax=amount(a,s);});
 cut(new RegExp(String.raw`${ABOVE}\s*${P}${NUM}\s*${MONEY_SUFFIX}?\b${NOT_PRICE}`,'gi'),(_,a,s)=>{if(!s&&amount(a)<1000)return false;f.priceMin=amount(a,s);});
 cut(new RegExp(String.raw`(?:${AROUND}\s*)?(₱|php)\s*${NUM}\s*${MONEY_SUFFIX}?\b|(?:${AROUND}\s*)?\b${NUM}\s*${MONEY_SUFFIX}\b${NOT_PRICE}`,'gi'),(_,sign,a,s,b,s2)=>{
  const v=sign?amount(a,s):amount(b,s2);f.priceMin=Math.floor(v*.8);f.priceMax=Math.ceil(v*1.2);
 });

 // Bedrooms: "3+ br", "3 bedrooms or more", "at least 2br". An exact "2br" stays with the word search.
 cut(/\b(\d+)\s*\+\s*(?:br|bed\s*rooms?|bedrooms?|beds?)\b|\b(\d+)\s*(?:br|bed\s*rooms?|bedrooms?|beds?)\s*(?:or\s+more|and\s+(?:above|up)|\+)|\bat\s+least\s+(\d+)\s*(?:br|bed\s*rooms?|bedrooms?|beds?)\b/gi,(_,a,b,c)=>{f.bedsMin=Number(a||b||c);});
 if(/\bstudios?\b/.test(q)&&!/\bstudios?\s+(?:city|tower|residences?)\b/.test(q)){f.studio=true;q=q.replace(/\bstudios?(?:\s+(?:unit|type))?\b/g,' ');}

 // Offer: sale or lease, in English or Filipino. Both words together means either.
 const SALE=/\b(?:for\s+sale|sale|selling|buy|benta|binebenta|ibinebenta|resale)\b/g;
 const LEASE=/\b(?:for\s+(?:lease|rent)|lease|leasing|rent|rental|paupahan|upa|uupahan|pa[- ]?rent)\b/g;
 const sale=SALE.test(q),lease=LEASE.test(q);
 if(sale!==lease)f.transaction=sale?'For Sale':'For Lease';
 if(sale||lease)q=q.replace(SALE,' ').replace(LEASE,' ');

 if(f.transaction)f.labels.push(f.transaction);
 if(f.priceMin!=null||f.priceMax!=null)f.labels.push(f.priceMin!=null&&f.priceMax!=null?`${peso(f.priceMin)}–${peso(f.priceMax)}`:f.priceMax!=null?`up to ${peso(f.priceMax)}`:`from ${peso(f.priceMin!)}`);
 if(f.areaMin!=null||f.areaMax!=null)f.labels.push(f.areaMin!=null&&f.areaMax!=null?`${f.areaMin}–${f.areaMax} sqm`:f.areaMax!=null?`up to ${f.areaMax} sqm`:`${f.areaMin}+ sqm`);
 if(f.bedsMin!=null)f.labels.push(`${f.bedsMin}+ bedrooms`);
 if(f.studio)f.labels.push('Studio');
 f.rest=q.replace(/\s+/g,' ').trim();
 return f;
}

/** The figure to compare with a budget: a per-sqm rate becomes the total for the listed area. */
export function comparablePrice(p:Listing){
 const price=Number(p.price)||0;if(price<=0)return undefined;
 const label=(p.priceLabel||'').normalize('NFKC');
 if(/(?:\/|per)\s*(?:sq\.?\s*m|sqm|m2|m²)/i.test(label)&&Number(p.area)>0)return price*Number(p.area);
 return price;
}

/** prices: every quoted total (sale and lease) when the caller can read them; one in range is enough. */
export function passesSearchFilters(p:Listing,f:SearchFilters,beds?:number,prices?:number[]){
 if(f.transaction&&!listingTransactions(p).includes(f.transaction))return false;
 if(f.priceMin!=null||f.priceMax!=null){
  const list=prices?.length?prices:[comparablePrice(p)].filter((n):n is number=>n!=null);
  if(!list.some(price=>(f.priceMin==null||price>=f.priceMin)&&(f.priceMax==null||price<=f.priceMax)))return false;
 }
 if(f.areaMin!=null||f.areaMax!=null){
  const area=Number(p.area)||0;if(area<=0)return false;
  if(f.areaMin!=null&&area<f.areaMin)return false;
  if(f.areaMax!=null&&area>f.areaMax)return false;
 }
 if(f.bedsMin!=null&&!(beds!=null&&beds>=f.bedsMin))return false;
 if(f.studio&&!(beds===0||/\bstudio\b/i.test(`${p.type||''} ${p.title||''}`)))return false;
 return true;
}

/** A city search also finds listings that only name a district inside it. Keys and values are normalized search text. */
export const searchPlaceAliases:Record<string,string[]>={
 makati:['salcedo','legaspi','rockwell','poblacion','circuit makati','dasmarinas village','forbes park','urdaneta','bel air','san lorenzo','magallanes','ayala avenue','greenbelt','glorietta','chino roces','pasong tamo','san antonio village','guadalupe','valero','paseo de roxas'],
 taguig:['bgc','mckinley','arca south','uptown bgc','high street','market market','ususan','signal village','fti'],
 pasig:['ortigas','kapitolyo','capitol commons','ugong','tiendesitas','bridgetowne'],
 quezon:['eastwood','cubao','diliman','katipunan','tomas morato','vertis','araneta','novaliches','fairview','commonwealth','timog','scout','new manila','libis'],
 mandaluyong:['shaw','greenfield','wack wack','megamall','highway hills','pioneer'],
 pasay:['moa','mall of asia','bay area','newport','resorts world','macapagal','roxas boulevard'],
 paranaque:['aseana','bf homes','sucat','multinational','merville','better living'],
 muntinlupa:['alabang','filinvest','ayala alabang','madrigal','tunasan','putatan'],
 manila:['binondo','malate','ermita','escolta','intramuros','sampaloc','santa mesa','tondo','quiapo','paco','pandacan'],
 laguna:['nuvali','santa rosa','calamba','binan','cabuyao','san pedro','los banos'],
 cavite:['bacoor','imus','general trias','silang','tagaytay','kawit','carmona'],
 cebu:['mandaue','lapu lapu','mactan','balamban','talisay','it park','cebu business park'],
 batangas:['lipa','malvar','lima estate','nasugbu','tanauan','santo tomas'],
 pampanga:['clark','angeles','san fernando','mabalacat'],
 bulacan:['malolos','meycauayan','marilao','baliuag','baliwag','bocaue','san jose del monte'],
 rizal:['antipolo','cainta','taytay','san mateo','rodriguez'],
};

/** Pasted contact blocks, broker lines and hashtags never decide a search match. */
export function searchableRawText(text?:string){
 return (text||'').normalize('NFKC').split(/\r?\n/)
  .filter(line=>!/(?:\b09\d{2}|\+?63\s*9\d{2})[\s\d-]{6,}|viber|whatsapp|licensed real estate|prc\s*#|cbd property consultancy|contact us|for (?:exclusive )?inquiries/i.test(line))
  .map(line=>line.replace(/#[\p{L}\p{N}_]+/gu,' '))
  .join('\n');
}
