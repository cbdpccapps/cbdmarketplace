import {duplicateEvidence,type DuplicateRecord} from './possible-duplicates';
export type DuplicateMatch={record:DuplicateRecord;score:number;reasons:string[]};
export type DuplicatePair={source:DuplicateRecord;match:DuplicateMatch};
export const duplicatePairKey=(a:number,b:number)=>[a,b].sort((x,y)=>x-y).join(':');
export const publishedDuplicateRecords=(records:DuplicateRecord[])=>records.filter(p=>p.id&&!p.sample&&!p.source);
export function matchesForListing(record:DuplicateRecord,pairs:DuplicatePair[]):DuplicateMatch[]{
 return pairs.flatMap(pair=>pair.source.id===record.id?[pair.match]:pair.match.record.id===record.id?[{...pair.match,record:pair.source}]:[]);
}
export async function scanDuplicatePairs(records:DuplicateRecord[],photoHash:(url:string)=>Promise<number[]|null>,publish:(pairs:DuplicatePair[],progress:string)=>void,cancelled:()=>boolean){
 const found:DuplicatePair[]=[],photoCandidates:DuplicatePair[]=[];
 for(let i=0;i<records.length;i++){
  if(cancelled())return;
  for(let j=i+1;j<records.length;j++){
   const evidence=duplicateEvidence(records[i],records[j]),pair={source:records[i],match:{record:records[j],...evidence}};
   if(evidence.score>=6&&evidence.reasons.length>=2)found.push(pair);
   else if(evidence.score>=2&&records[i].image&&records[j].image)photoCandidates.push(pair);
  }
  if(i%20===0)await new Promise(r=>setTimeout(r,0));
 }
 if(cancelled())return;
 publish([...found],'Checking cover photos…');
 const urls=[...new Set(photoCandidates.flatMap(p=>[p.source.image!,p.match.record.image!]))],loaded=new Map<string,number[]|null>();
 for(let i=0;i<urls.length;i+=6){
  if(cancelled())return;
  await Promise.all(urls.slice(i,i+6).map(async url=>loaded.set(url,await photoHash(url))));
  if(cancelled())return;
  publish([...found],`Comparing cover photos · ${Math.min(i+6,urls.length)} / ${urls.length}`);
 }
 if(cancelled())return;
 for(const pair of photoCandidates){const a=loaded.get(pair.source.image!),b=loaded.get(pair.match.record.image!);if(a&&b&&a.length===b.length&&a.reduce((n,v,i)=>n+Number(v!==b[i]),0)<=3)found.push({...pair,match:{...pair.match,score:pair.match.score+6,reasons:[...pair.match.reasons,'Very similar cover photo — verify visually']}});}
 publish(found.sort((a,b)=>b.match.score-a.match.score),`${records.length} published listings checked.`);
}
