import imported from './demand-evidence.json' with { type: 'json' };
import october14 from './demand-oct14.json' with { type: 'json' };
import {propertyPrice} from './property-price.ts';

export type EvidenceRecord={key:string;report:string;ref:string;segment:string;transaction:string;places:string[];projects:string[];dedupBasis:string;budgetMax?:number;budgetBasis?:string;areaMin?:number;areaMax?:number;beds?:number[];furnishing?:string};
type ReportWindow={label:string;end?:string};
type Candidate={category:string;transaction:string;projectName?:string;location:string;price:number;priceLabel:string;area:number;beds?:number;furnishing?:string};
export const evidenceRecords:EvidenceRecord[]=[...imported.records,...october14.report.records];
const norm=(s:string)=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const placeKey=(s:string)=>norm(s).replace(/bonifacio global city/g,'bgc').replace(/\bqc\b/g,'quezon city');
const phrase=(text:string,name:string)=>!!name&&` ${placeKey(text)} `.includes(` ${placeKey(name)} `);
const completeness=(r:EvidenceRecord)=>Number(r.budgetMax!==undefined)+Number(r.areaMin!==undefined)+Number(r.beds!==undefined)+Number(r.furnishing!==undefined)+r.projects.length;

/** Deduplicate before all ranking calculations, within the selected calendar scope.
 * Preserve provenance; never sum separate report totals into unique-client counts.
 */
export function selectDemandEvidence(windows:ReportWindow[],allWindows:ReportWindow[],records=evidenceRecords){
 const selected=new Set(windows.map(r=>r.label)),dates=new Map(allWindows.map(r=>[r.label,r.end||'']));
 const firstSeen=new Map<string,string>();
 for(const r of records){const date=dates.get(r.report);if(date&&(!firstSeen.has(r.key)||date<firstSeen.get(r.key)!))firstSeen.set(r.key,date);}
 const observations=records.filter(r=>selected.has(r.report));
 const grouped=new Map<string,EvidenceRecord[]>();
 for(const r of observations)grouped.set(r.key,[...(grouped.get(r.key)||[]),r]);
 const unique=[...grouped.entries()].map(([key,rows])=>({key,record:[...rows].sort((a,b)=>completeness(b)-completeness(a)||a.ref.localeCompare(b.ref))[0],sources:rows.map(r=>({report:r.report,ref:r.ref})),firstSeen:firstSeen.get(key)||'',observations:rows.length}));
 return {unique,observations:observations.length,removed:observations.length-unique.length,crossReportGroups:unique.filter(r=>new Set(r.sources.map(s=>s.report)).size>1).length,summaryOnly:windows.filter(r=>!records.some(e=>e.report===r.label)).map(r=>r.label),excluded:imported.excluded.filter(r=>selected.has(r.report)).length};
}
export type EvidenceSelection=ReturnType<typeof selectDemandEvidence>;

function askingPrice(p:Candidate){
 if(!(p.price>0)||/per\s*(?:day|night|week|year)|\/(?:day|night|year)|annual/i.test(p.priceLabel))return undefined;
 return propertyPrice(p).total;
}
function furnish(value:string){return norm(value).replace(/semi furnished/,'semi furnished');}
export function scoreDemandEvidence(p:Candidate,segment:string,selection:EvidenceSelection,end:string){
 const transaction=selection.unique.filter(g=>g.record.transaction===p.transaction);
 const type=transaction.filter(g=>g.record.segment===segment);
 const counts=new Map<string,number>();for(const g of transaction)counts.set(g.record.segment,(counts.get(g.record.segment)||0)+1);
 const benchmark=Math.max(1,...counts.values());
 const price=askingPrice(p);
 const checks=type.map(group=>{
  const r=group.record;
  const project=!!p.projectName&&r.projects.some(n=>phrase(p.projectName!,n));
  const location=r.places.some(n=>phrase(p.location.replace(/metro\s+manila/ig,''),n));
  // Specific project requests cannot match a different project just because the city agrees.
  const geographic=project||(!r.projects.length&&location);
  const budget=r.budgetMax===undefined||price===undefined?null:price<=r.budgetMax;
  // Generic listing area does not distinguish land area from floor area for houses.
  const area=r.areaMin===undefined||!(p.area>0)||segment==='House & Lot'?null:p.area>=r.areaMin&&p.area<=(r.areaMax??Infinity);
  const beds=!r.beds||p.beds===undefined?null:r.beds.includes(p.beds);
  const furnishing=!r.furnishing||!p.furnishing||/not provided|not applicable|unknown/i.test(p.furnishing)?null:furnish(p.furnishing)===furnish(r.furnishing);
  const conflicts=[budget===false&&'Budget',area===false&&'Area',beds===false&&'Bedrooms',furnishing===false&&'Furnishing'].filter(Boolean) as string[];
  return {...group,project,location,geographic,budget,area,beds,furnishing,conflicts,compatible:geographic&&!conflicts.length};
 });
 const geographic=checks.filter(r=>r.geographic),compatible=checks.filter(r=>r.compatible);
 const matchedProjects=compatible.filter(r=>r.project).length;
 const recent=compatible.filter(r=>r.firstSeen&&Date.parse(end)-Date.parse(r.firstSeen)<=30*86400000&&r.firstSeen<=end).length;
 const specification=(field:'budget'|'area'|'beds'|'furnishing',label:string,max:number)=>{
  const assessable=geographic.filter(r=>r[field]!==null),matches=compatible.filter(r=>r[field]===true).length;
  return {label,max,points:assessable.length?Math.round(max*matches/assessable.length):0,evidence:`${matches} compatible matches / ${assessable.length} assessable requirements`,state:!assessable.length?'Unconfirmed':matches?'Supported':'No compatible match'};
 };
 const parts=[
  {label:'Deduplicated property-type demand',max:15,points:Math.round(15*type.length/benchmark),evidence:`${type.length} distinct ${segment} ${p.transaction.toLowerCase()} requirements; largest type: ${benchmark}`,state:type.length?'Supported':'No evidence'},
  {label:'Distinct matching requirements',max:20,points:Math.round(20*Math.min(compatible.length/5,1)),evidence:`${compatible.length} geographically matched requirements without known specification conflicts; full points at 5`,state:compatible.length?'Supported':'No compatible match'},
  {label:'Project / location specificity',max:20,points:matchedProjects?20:compatible.length?12:0,evidence:`${matchedProjects} project matches · ${compatible.length-matchedProjects} location-only matches`,state:compatible.length?'Supported':'No compatible match'},
  specification('budget','Budget compatibility',15),specification('area','Area compatibility',10),specification('beds','Bedroom compatibility',10),specification('furnishing','Furnishing compatibility',5),
  {label:'Recent first-seen evidence',max:5,points:compatible.length?Math.round(5*recent/compatible.length):0,evidence:`${recent}/${compatible.length} first appeared within 30 days of the selected end date; reposts do not refresh age`,state:compatible.length?'Report date only':'No evidence'}
 ];
 const supported=type.length>0;
 const coveredFields=parts.filter(r=>r.points>0).length;
 const confidence=compatible.length>=5&&coveredFields>=5?'Broader evidence':compatible.length>=2?'Moderate evidence':'Limited evidence';
 const matchingSources=new Set(compatible.flatMap(r=>r.sources.map(s=>s.report)));
 return {checks,parts,score:parts.reduce((n,r)=>n+r.points,0),supported,compatible:compatible.length,typeCount:type.length,geographicCount:geographic.length,conflicts:geographic.filter(r=>r.conflicts.length).length,confidence,matchingSources:[...matchingSources],recent,matchedProjects,
  examples:[...compatible].sort((a,b)=>Number(b.project)-Number(a.project)||b.firstSeen.localeCompare(a.firstSeen)||a.key.localeCompare(b.key)).slice(0,8).map(r=>({key:r.key,sources:r.sources,firstSeen:r.firstSeen,project:r.project,record:r.record,budget:r.budget,area:r.area,beds:r.beds,furnishing:r.furnishing})),
 };
}
