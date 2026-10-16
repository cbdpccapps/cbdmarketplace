import historicalDemand from './demand-history.json' with { type: 'json' };
import october14 from './demand-oct14.json' with { type: 'json' };
export const octoberReview=october14;
import { selectDemandEvidence, scoreDemandEvidence } from './demand-evidence.ts';
import september29Data from './demand-sept29.json' with { type: 'json' };
const {report:september29,priorityProjects:september29PriorityProjects}=september29Data;
export const latestSummaryCharts=september29Data.summaryCharts;
import september25 from './demand-sept25.json' with { type: 'json' };
// Counts retain each source's units; no mixed-unit or cross-week client totals.
export const segments=['Condo','Warehouse','House & Lot','House / Apartment','Lot / Land','Office','Commercial','Building','Resort','Island','Other'] as const;
export type Segment=typeof segments[number];
export type DateRange={start:string;end:string};
export type Period='weekly'|'overall'|DateRange;
export type MarketListing={id:number;title:string;location:string;category:string;type:string;projectName?:string;price:number;priceLabel:string;area:number;beds?:number;furnishing?:string;transaction:string;status?:string;locked?:boolean;sample?:boolean;source?:string;image:string;videoUrl?:string};
type Signals=Partial<Record<Segment,string[]>>;
type DemandRecord={key?:string;segment:string;transaction:string;places:string[];projects:string[]};
type Report={source?:string;datasetKey?:string;dateBasis?:string;supersededBy?:string;records?:DemandRecord[];label:string;coverage:string;posts:number;opportunities:number;unit:string;counts:Partial<Record<Segment,number>>;chart:{label:string;count:number}[];places:Signals;projects:Signals;start?:string;end?:string;transactionCounts?:Record<string,Partial<Record<Segment,number>>>;transactionPlaces?:Record<string,Signals>;transactionProjects?:Record<string,Signals>};
export const reports:Report[]=[
 {label:'Sep 7',coverage:'Sep 1–7',posts:200,opportunities:148,unit:'Estimated unique requirements',counts:{Condo:55,Warehouse:34,'House & Lot':10,'Lot / Land':5,Office:5,Commercial:19,Other:20},chart:[{label:'Condo',count:55},{label:'Warehouse',count:34},{label:'Commercial',count:19},{label:'House & Lot',count:10},{label:'Lot / Land',count:5},{label:'Office',count:5},{label:'Other',count:20}],
 places:{Condo:['BGC','Bonifacio Global City','Makati'],Warehouse:['Bicutan','Marikina','Muntinlupa','San Pedro','Quezon City','Parañaque','Manila','Las Piñas','Bulacan','Bacoor'],'House & Lot':['Makati','Alabang'],'Lot / Land':['Quezon City','Rizal','Pangasinan'],Office:['Makati','BGC','Bonifacio Global City','Pasay'],Commercial:['Makati','Pasig','Taguig','Quezon City'],Building:['Quezon City']},projects:{Condo:['Two Serendra','The Suites','Garden Towers','One Serendra','West Gallery Place','East Gallery Place','Uptown Parksuites'],'House & Lot':['Bel Air','Dasmarinas Village','San Lorenzo','Magallanes Village','Forbes Park'],'Lot / Land':['Bel Air']}},
 {label:'Sep 14',coverage:'Sep 8–14',posts:46,opportunities:41,unit:'Demand posts (reposts included)',counts:{Condo:13,Warehouse:7,'House & Lot':1,'Lot / Land':1,Office:1,Commercial:3},chart:[{label:'House / Apartment',count:16},{label:'Condo',count:13},{label:'Warehouse',count:7},{label:'Commercial',count:3},{label:'Multi-asset Buy',count:3},{label:'Lot / Land',count:1},{label:'House & Lot',count:1},{label:'Office',count:1},{label:'Parking',count:1}],
 places:{Condo:['BGC','Bonifacio Global City','Makati','McKinley'],Warehouse:['Quezon City','Caloocan','CAMANAVA','Manila','Valenzuela','Cavite'],'House & Lot':['Quezon City'],'Lot / Land':['BGC','Bonifacio Global City','Navotas'],Office:['BGC','Bonifacio Global City'],Commercial:['Pasig','Rizal','Taguig','Mandaluyong','Quezon City','Caloocan'],Building:['Quezon City']},projects:{Condo:['Two Serendra','The Florence','Venice','Park Terraces','Garden Towers','Avida BGC','Serendra']}},
 {label:'Sep 21',coverage:'Sep 15–21',posts:434,opportunities:273,unit:'Unique opportunities',counts:{Condo:122,Warehouse:21,'House & Lot':18,'Lot / Land':14,Office:8,Commercial:15},chart:[{label:'Condo',count:122},{label:'Apartment',count:28},{label:'Residential Unit',count:25},{label:'Warehouse',count:21},{label:'House & Lot',count:18},{label:'Commercial',count:15},{label:'Lot / Land',count:14},{label:'Other Real Estate',count:10},{label:'Office',count:8},{label:'House',count:5},{label:'Parking',count:5},{label:'Staff House',count:2}],
 places:{Condo:['BGC','Bonifacio Global City','Makati','Rockwell'],Warehouse:['Quezon City','Bulacan','Alabang','Muntinlupa','Las Piñas','Pasay'],'House & Lot':['Makati','Alabang','Quezon City'],'Lot / Land':['Cavite','Laguna','Bulacan','Pasay','Manila'],Office:['BGC','Bonifacio Global City','Aseana','Makati','Manila','Pasay'],Commercial:['Pasig','Quezon City','Taguig','Makati','Manila'],Building:[]},projects:{Condo:['Two Serendra','Uptown Parksuites','Proscenium','Park Triangle','Grand Hyatt','One Serendra','Forbeswood Parklane'],'House & Lot':['Forbes Park','Bel Air','San Lorenzo','Ayala Alabang','Greenmeadows']}}
];
reports.forEach((r,i)=>{r.start=['2026-09-01','2026-09-08','2026-09-15'][i];r.end=['2026-09-07','2026-09-14','2026-09-21'][i];});
const reviewedCounts=Object.fromEntries([...new Set(september25.records.map(r=>r.segment))].map(segment=>[segment,september25.records.filter(r=>r.segment===segment).length]));
const newSignals=(field:'places'|'projects')=>Object.fromEntries(segments.map(segment=>[segment,[...new Set(september25.records.filter(r=>r.segment===segment&&r.transaction!=='Multiple').flatMap(r=>r[field]))]])) as Signals;
reports.push({label:'Sep 25',coverage:'Sep 21–25',start:'2026-09-21',end:'2026-09-25',posts:133,opportunities:90,unit:'Reviewed demand records (not unique clients)',counts:reviewedCounts,chart:Object.entries(reviewedCounts).map(([label,count])=>({label,count})),places:newSignals('places'),projects:newSignals('projects')});
reports.push({...september29,chart:Object.entries(september29.counts).map(([label,count])=>({label,count}))});
reports.push(october14.report);
export const latestReportIndex=reports.length-1;
reports.push(...historicalDemand.reports as Report[]);
export const earliestReportDate=reports.reduce((min,r)=>r.start!<min?r.start!:min,reports[0].start!);
export const reportSourceCatalog=[
 {file:october14.report.source,coverage:'Oct 5–14, 2026 (report window; post dates unavailable)',requirements:10496,retained:260,status:`340 retained occurrences → 260 post groups; 80 repeats collapsed. ${october14.rankingRequirements} individually qualified requirements used for rankings; ${october14.heldGroups} groups held for qualification. Not verified buyer counts.`},
 {file:'Weekly Client Demand Report September 21 to 29 2026.pdf',coverage:'Sep 24–29, 2026 (dates inside PDF)',requirements:377,retained:292,status:'Updated summary of the existing September 29 dataset; counted once'},
 {file:september25.source,coverage:'Sep 21–25, 2026',requirements:105,retained:90,status:'Previously imported; 15 unsuitable/repeated rows excluded'},
 {file:'CBD_Weekly_Real_Estate_Demand_Report_September_15-21_2026_FINAL.pdf',coverage:'Sep 15–21, 2026',requirements:434,retained:273,status:'Previously imported'},
 {file:'September_14_2026_Weekly_Real_Estate_Demand_Report.pdf',coverage:'Sep 8–14, 2026',requirements:46,retained:41,status:'Previously imported; chart retains demand-post units'},
 {file:'September_7_2026_Weekly_Sales_Opportunity_Report.xlsx',coverage:'Sep 1–7, 2026',requirements:200,retained:148,status:'Consolidated weekly report; takes precedence over September 1/2 snapshots and supporting extract'},
 ...historicalDemand.catalog
];
export const latestDemandReview={reported:105,retained:90,excluded:15,undated:105};
export function reportSelection(period:Period='weekly'){
 const range=typeof period==='object'?period:period==='weekly'?{start:reports[latestReportIndex].start!,end:reports[latestReportIndex].end!}:{start:earliestReportDate,end:reports[latestReportIndex].end!};
 const validDay=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
 const valid=validDay(range.start)&&validDay(range.end)&&range.start<=range.end;
 const candidates=valid?reports.flatMap((r,i)=>r.start!>=range.start&&r.end!<=range.end?[i]:[]):[];
 const excluded:{label:string;reason:string}[]=[];
 const seen=new Set<string>();
 const indices=candidates.sort((a,b)=>reports[a].end!.localeCompare(reports[b].end!)).filter(i=>{
  const r=reports[i];
  if(r.supersededBy&&candidates.some(j=>reports[j].label===r.supersededBy)) {excluded.push({label:r.coverage,reason:'Covered by consolidated '+r.supersededBy+' report'});return false;}
  if(r.datasetKey&&seen.has(r.datasetKey)) {excluded.push({label:r.coverage,reason:'Identical demand dataset already selected'});return false;}
  if(r.datasetKey)seen.add(r.datasetKey);
  return true;
 });
 const partial=valid?reports.filter((r,i)=>r.start!<=range.end&&r.end!>=range.start&&!candidates.includes(i)):[];
 return {range,valid,indices,partial,excluded,reports:indices.map(i=>reports[i])};
}
export const demandByType=reports[2].chart;
export const demandByProject=[{label:'Two Serendra',count:6},{label:'Uptown Parksuites',count:5},{label:'Serendra (unspecified)',count:5},{label:'Proscenium',count:4},{label:'Park Triangle',count:3},{label:'Grand Hyatt',count:3},{label:'One Serendra',count:2},{label:'Forbeswood Parklane',count:2}];
const projectCounts:Record<string,number>[]=[{'Two Serendra':3,'The Suites':3,'Garden Towers':2,'One Serendra':1,'West Gallery Place':1,'East Gallery Place':1},{'Two Serendra':2,'The Florence':1,Venice:1,'Park Terraces':1,'Garden Towers':1,Serendra:1},Object.fromEntries(demandByProject.filter(x=>x.label!=='Serendra (unspecified)').map(x=>[x.label,x.count]))];
projectCounts.push(Object.fromEntries((reports[3].projects.Condo||[]).map(name=>[name,september25.records.filter(r=>r.segment==='Condo'&&r.transaction!=='Multiple'&&r.projects.includes(name)).length])));
export function reportProjectChart(index:number){
 const records=reports[index]?.records;
 if(records){const counts:Record<string,number>={};for(const r of records)for(const p of r.projects)counts[p]=(counts[p]||0)+1;return Object.entries(counts).map(([label,count])=>({label,count})).sort((a,b)=>b.count-a.count).slice(0,8);}
 return index===4?september29PriorityProjects:index===2?demandByProject:Object.entries(projectCounts[index]||{}).map(([label,count])=>({label,count})).sort((a,b)=>b.count-a.count).slice(0,8);}
const key=(s:string)=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const includes=(s:string,word:string)=>` ${key(s)} `.includes(` ${key(word)} `);
export function marketSegment(p:MarketListing):Segment{if(/apartment|staff house/i.test(p.type))return 'House / Apartment';return ({'residential condominium':'Condo',warehouse:'Warehouse','house and lot':'House & Lot','lot only':'Lot / Land','office space':'Office',commercial:'Commercial',building:'Building',resort:'Resort',island:'Island'} as Record<string,Segment>)[key(p.category)]||'Other';}
export function eligibleListings<T extends MarketListing>(listings:T[],transaction='All'){
 const seen=new Set<string>();return [...listings].sort((a,b)=>a.id-b.id).filter(p=>{
  if(p.sample||p.source||p.locked||key(p.status||'')!=='active'||(transaction!=='All'&&p.transaction!==transaction))return false;
  const identity=[key(p.title),key(p.location),p.area,p.price,p.transaction].join('|');if(seen.has(identity))return false;seen.add(identity);return true;
 });
}
export function rankMarketListings<T extends MarketListing>(listings:T[],transaction='All',period:Period='weekly',segment?:Segment,limit=5){
 const windows=reportSelection(period).indices;
 if(!windows.length)return [];
 const evidenceSelection=reportEvidence(period);
 return eligibleListings(listings,transaction).filter(p=>!segment||marketSegment(p)===segment).map(p=>{
  const type=marketSegment(p),location=p.location.replace(/metro\s+manila/ig,'');
  const validLocation=Boolean(location.trim()&&!/not provided|not stated|unknown/i.test(location));
  const history=windows.map(reportIndex=>{
   const report=reports[reportIndex];
   const sourceRecords=report.records||(reportIndex===3?september25.records:undefined);
   // Ambiguous transaction intent cannot establish a sale or lease requirement.
   const transactionRecords=(sourceRecords||[]).filter(r=>r.transaction===p.transaction);
   const matchingRecords=transactionRecords.filter(r=>r.segment===type);
   const transactionSpecific=Boolean(report.transactionCounts||sourceRecords);
   const count=report.transactionCounts?report.transactionCounts[p.transaction]?.[type]:sourceRecords?matchingRecords.length:report.counts[type],supported=transactionSpecific?!!count:!!count||(reportIndex<3&&type==='Building'&&!!report.places.Building?.length);
   const scopedProjects=report.transactionProjects?report.transactionProjects[p.transaction]?.[type]||[]:sourceRecords?[...new Set(matchingRecords.filter(r=>r.transaction!=='Multiple').flatMap(r=>r.projects))]:report.projects[type]||[];
   const scopedPlaces=report.transactionPlaces?report.transactionPlaces[p.transaction]?.[type]||[]:sourceRecords?[...new Set(matchingRecords.filter(r=>r.transaction!=='Multiple').flatMap(r=>r.places))]:report.places[type]||[];
   // An unspecified Serendra request does not establish One or Two Serendra demand.
   const project=scopedProjects.find(name=>key(p.projectName||'')===key(name)||(!['serendra','avida','sm','dmci'].includes(key(name))&&includes(p.projectName||'',name)));
   const place=scopedPlaces.find(name=>includes(location,name));
   const projectCount=project?(sourceRecords?matchingRecords.filter(r=>r.transaction!=='Multiple'&&r.projects.includes(project)).length:projectCounts[reportIndex]?.[project]):undefined;
   const categoryCounts=report.transactionCounts?Object.values(report.transactionCounts[p.transaction]||{}):sourceRecords?segments.map(segment=>transactionRecords.filter(r=>r.segment===segment).length):report.chart.map(x=>x.count);
   const benchmark=Math.max(1,...categoryCounts);
   // Combined-transaction summaries are indirect evidence, with half weight.
   // Project mention counts are descriptive only: some sources cover just a subset.
   const evidenceWeight=transactionSpecific?1:0.5;
   const demand=supported?Math.round(Math.min(1,(count||0)/benchmark)*40*evidenceWeight):0;
   const focus=supported?Math.round((project?60:place?30:0)*evidenceWeight):0;
   return {label:report.label,count,unit:report.unit,supported,project,projectCount,place,transactionSpecific,evidenceWeight,benchmark,demand,focus,score:demand+focus};
  });
  const selected=history;
  const average=(field:'demand'|'focus')=>Math.round(selected.reduce((s,x)=>s+x[field],0)/selected.length);
  const summaryParts=[{label:'Property-type demand (summary only)',points:average('demand'),max:40,evidence:'Combined report totals; identities unavailable',state:'Indirect evidence'},{label:'Project / location demand match (summary only)',points:average('focus'),max:60,evidence:'Qualitative report signal; not a verified requirement match',state:'Indirect evidence'}];
  // When detailed evidence exists, summary counts never add a second layer of buyers.
  const evidence=evidenceSelection.unique.length?scoreDemandEvidence(p,type,evidenceSelection,reportSelection(period).range.end):null;
  const parts=evidence?.parts||summaryParts;
  const supported=evidence?evidence.supported:selected.some(x=>x.supported),score=supported?parts.reduce((sum,x)=>sum+x.points,0):0;
  const gaps=[!(p.price>0)&&'Price missing',!(p.area>0)&&'Area missing',!validLocation&&'Location missing'].filter(Boolean) as string[];
  return {property:p,segment:type,history:selected,parts,score,supported,gaps,evidence,signalWeeks:evidence?evidence.matchingSources.length:selected.filter(x=>x.project||x.place).length,windowCount:selected.length};
 }).filter(x=>x.supported).sort((a,b)=>b.score-a.score||a.property.id-b.property.id).slice(0,limit);
}
export function reportEvidence(period:Period='weekly'){
 return selectDemandEvidence(reportSelection(period).reports,reports);
}
export function projectInventoryGaps<T extends MarketListing>(listings:T[],period:Period='weekly',transaction='All'){
 const evidence=reportEvidence(period),available=eligibleListings(listings,transaction),end=reportSelection(period).range.end;
 const groups=new Map<string,{project:string;segment:string;transaction:string;requirements:typeof evidence.unique}>();
 for(const request of evidence.unique){
  if(transaction!=='All'&&request.record.transaction!==transaction)continue;
  for(const project of new Set(request.record.projects)){
   const id=[key(project),request.record.segment,request.record.transaction].join('|');
   if(!groups.has(id))groups.set(id,{project,segment:request.record.segment,transaction:request.record.transaction,requirements:[]});
   groups.get(id)!.requirements.push(request);
  }
 }
 return [...groups.values()].map(group=>{
  const inventory=available.filter(p=>marketSegment(p)===group.segment&&p.transaction===group.transaction&&includes(p.projectName||'',group.project));
  let covered=0;
  const unmet=[];
  for(const request of group.requirements){
   const scope={...evidence,unique:[{...request,record:{...request.record,projects:[group.project]}}]};
   const checks=inventory.map(p=>scoreDemandEvidence(p,group.segment,scope,end).checks[0]);
   if(checks.some(c=>c?.compatible))covered++;
   else unmet.push({key:request.key,record:request.record,sources:request.sources,
    reasons:inventory.length ? ['Budget','Area','Bedrooms','Furnishing'].flatMap(label=>{const count=checks.filter(c=>c?.conflicts.includes(label)).length;return count ? [{label,count}] : [];}) : [],
   });
  }
  return {project:group.project,segment:group.segment,transaction:group.transaction,demand:group.requirements.length,available:inventory.length,covered,uncovered:group.requirements.length-covered,unmet};
 }).sort((a,b)=>b.uncovered-a.uncovered||b.demand-a.demand||a.project.localeCompare(b.project));
}
export function marketDashboard<T extends MarketListing>(listings:T[],period:Period='weekly',transaction='All'){
 const eligible=eligibleListings(listings,transaction);
 const groups=segments.map(segment=>({segment,available:eligible.filter(p=>marketSegment(p)===segment).length,ranked:rankMarketListings(listings,transaction,period,segment)}));
 const pool=groups.flatMap(x=>x.ranked).sort((a,b)=>b.score-a.score||a.property.id-b.property.id);
 const leaders=groups.flatMap(x=>x.ranked.slice(0,1)).sort((a,b)=>b.score-a.score||a.property.id-b.property.id).slice(0,5);
 const ids=new Set(leaders.map(x=>x.property.id));
 const overall=[...leaders,...pool.filter(x=>!ids.has(x.property.id))].slice(0,5).sort((a,b)=>b.score-a.score||a.property.id-b.property.id);
 return {groups,overall,topSale:rankMarketListings(listings,'For Sale',period,undefined,Infinity).find(item=>item.signalWeeks>0),eligible:eligible.length};
}
