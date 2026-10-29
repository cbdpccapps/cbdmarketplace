export type DuplicateRecord={id?:number;title?:string;rawText?:string;projectName?:string;location?:string;area?:number|string;price?:number;priceLabel?:string;beds?:number|string;manager?:string;image?:string;owner?:string};
const clean=(s:unknown)=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const valid=(s:unknown)=>clean(s)&&!['not provided','unknown','n a'].includes(clean(s));
const numeric=(s:unknown)=>Number(String(s||'').replace(/,/g,'').match(/\d+(?:\.\d+)?/)?.[0]||0);
export function duplicateEvidence(a:DuplicateRecord,b:DuplicateRecord){
 const reasons:string[]=[];let score=0;
 if(a.id&&a.id===b.id)return {score:0,reasons};
 if(valid(a.projectName)&&valid(b.projectName)&&clean(a.projectName)!==clean(b.projectName))return {score:0,reasons:[]};
 const project=valid(a.projectName)&&clean(a.projectName)===clean(b.projectName);
 if(project){score+=3;reasons.push('Same project');}
 const area=numeric(a.area),other=numeric(b.area);
 if(area&&other&&Math.abs(area-other)<=Math.max(.5,area*.005)){score+=2;reasons.push('Matching unit size');}
 else if(area&&other&&Math.abs(area-other)>Math.max(5,area*.1))return {score:0,reasons:[]};
 if(a.beds!=null&&b.beds!=null&&numeric(a.beds)!==numeric(b.beds))return {score:0,reasons:[]};
 if(a.price&&b.price&&Math.abs(a.price-b.price)/Math.max(a.price,b.price)<.01){score+=1;reasons.push('Similar price');}
 const words=(s:unknown)=>new Set(clean(s).split(' ').filter(w=>w.length>2&&!['for','sale','lease','the','and','with','contact','cbd','property','consultancy','viewing','details'].includes(w)));
 const x=words(a.rawText),y=words(b.rawText),same=[...x].filter(w=>y.has(w)).length,similarity=same/Math.max(1,x.size+y.size-same);
 if(x.size>=18&&y.size>=18&&similarity>.78){score+=5;reasons.push('Very similar raw details');}
 if(valid(a.image)&&a.image===b.image){score+=6;reasons.push('Same photo reference');}
 return {score,reasons};
}
export function possibleDuplicates(a:DuplicateRecord,records:DuplicateRecord[]){return records.map(record=>({record,...duplicateEvidence(a,record)})).filter(m=>m.score>=6&&m.reasons.length>=2).sort((a,b)=>b.score-a.score).slice(0,8);}
export function mergeManagers(...values:unknown[]){const names=new Map<string,string>();for(const value of values)for(const name of String(value||'').split(/[;\n]+/)){const text=name.trim();if(text)names.set(text.toLowerCase(),text);}return [...names.values()].join('; ');}
