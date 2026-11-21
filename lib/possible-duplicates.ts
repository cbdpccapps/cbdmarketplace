import {managerNames} from './listing-managers';
export type DuplicateRecord={id?:number;sample?:boolean;source?:string;title?:string;rawText?:string;projectName?:string;location?:string;area?:number|string;price?:number;priceLabel?:string;beds?:number|string;manager?:string;image?:string;owner?:string;type?:string;transaction?:string;management?:boolean;status?:string;videoUrl?:string;baths?:number;parking?:number;furnishing?:string;floorLevel?:string};
const clean=(s:unknown)=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const valid=(s:unknown)=>clean(s)&&!['not provided','unknown','n a'].includes(clean(s));
const numeric=(s:unknown)=>Number(String(s||'').replace(/,/g,'').match(/\d+(?:\.\d+)?/)?.[0]||0);
const ignoredWords=new Set(['for','sale','lease','the','and','with','contact','cbd','property','consultancy','viewing','details']);
const wordCache=new WeakMap<DuplicateRecord,{raw:string|undefined;words:Set<string>}>();
function rawWords(record:DuplicateRecord){
 const cached=wordCache.get(record);
 if(cached&&cached.raw===record.rawText)return cached.words;
 const words=new Set(clean(record.rawText).split(' ').filter(w=>w.length>2&&!ignoredWords.has(w)));
 wordCache.set(record,{raw:record.rawText,words});return words;
}
/** Unit number written in the post ("Unit 12B", "Unit No. 1203", "Tower 2 - 1203"): the same project with a different unit is a different listing. */
export function unitNumber(r:DuplicateRecord){const t=String(r.rawText||r.title||'').normalize('NFKC');const m=t.match(/\bunit\s*(?:no\.?|number|#)?\s*[:#-]?\s*([a-z]?\d{1,4}[a-z]?)\b(?!\s*(?:sq|m2|m²|square|br\b|bed))/i)||t.match(/\b(?:tower|bldg|building)\s*[a-z0-9]+\s*[-–,]\s*(\d{3,4}[a-z]?)\b/i);return m?m[1].toUpperCase().replace(/[\s-]/g,''):'';}
export function duplicateEvidence(a:DuplicateRecord,b:DuplicateRecord){
 const reasons:string[]=[];let score=0;
 if(a.id&&a.id===b.id)return {score:0,reasons};
 if(valid(a.projectName)&&valid(b.projectName)&&clean(a.projectName)!==clean(b.projectName))return {score:0,reasons:[]};
 const project=valid(a.projectName)&&clean(a.projectName)===clean(b.projectName);
 if(project){score+=3;reasons.push('Same project');}
 const ua=unitNumber(a),ub=unitNumber(b);
 if(ua&&ub&&ua!==ub)return {score:0,reasons:[]};
 if(ua&&ua===ub&&(project||!valid(a.projectName)||!valid(b.projectName))){score+=4;reasons.push('Same unit number');}
 const area=numeric(a.area),other=numeric(b.area);
 if(area&&other&&Math.abs(area-other)<=Math.max(.5,area*.005)){score+=2;reasons.push('Matching unit size');}
 else if(area&&other&&Math.abs(area-other)>Math.max(5,area*.1))return {score:0,reasons:[]};
 if(a.beds!=null&&b.beds!=null&&numeric(a.beds)!==numeric(b.beds))return {score:0,reasons:[]};
 if(a.price&&b.price&&Math.abs(a.price-b.price)/Math.max(a.price,b.price)<.01){score+=1;reasons.push('Similar price');}
 const x=rawWords(a),y=rawWords(b);let same=0;
 for(const word of x)if(y.has(word))same++;
 const similarity=same/Math.max(1,x.size+y.size-same);
 if(x.size>=18&&y.size>=18&&similarity>.78){score+=5;reasons.push('Very similar raw details');}
 if(valid(a.image)&&a.image===b.image){score+=6;reasons.push('Same photo reference');}
 return {score,reasons};
}
export function possibleDuplicates(a:DuplicateRecord,records:DuplicateRecord[]){return records.map(record=>({record,...duplicateEvidence(a,record)})).filter(m=>m.score>=6&&m.reasons.length>=2).sort((a,b)=>b.score-a.score);}
export function mergeManagers(...values:unknown[]){return managerNames(...values).join('; ');}
