// Counts retain each source's units; no mixed-unit or cross-week client totals.
export const segments=['Condo','Warehouse','House & Lot','Lot / Land','Office','Commercial','Building','Resort','Island','Other'] as const;
export type Segment=typeof segments[number];
export type Period='weekly'|'overall';
export type MarketListing={id:number;title:string;location:string;category:string;type:string;projectName?:string;price:number;priceLabel:string;area:number;transaction:string;status?:string;locked?:boolean;sample?:boolean;source?:string;image:string};
type Signals=Partial<Record<Segment,string[]>>;
type Report={label:string;coverage:string;posts:number;opportunities:number;unit:string;counts:Partial<Record<Segment,number>>;chart:{label:string;count:number}[];places:Signals;projects:Signals};
export const reports:Report[]=[
 {label:'Sep 7',coverage:'Sep 1–7',posts:200,opportunities:148,unit:'Estimated unique requirements',counts:{Condo:55,Warehouse:34,'House & Lot':10,'Lot / Land':5,Office:5,Commercial:19,Other:20},chart:[{label:'Condo',count:55},{label:'Warehouse',count:34},{label:'Commercial',count:19},{label:'House & Lot',count:10},{label:'Lot / Land',count:5},{label:'Office',count:5},{label:'Other',count:20}],
 places:{Condo:['BGC','Bonifacio Global City','Makati'],Warehouse:['Bicutan','Marikina','Muntinlupa','San Pedro','Quezon City','Parañaque','Manila','Las Piñas','Bulacan','Bacoor'],'House & Lot':['Makati','Alabang'],'Lot / Land':['Quezon City','Rizal','Pangasinan'],Office:['Makati','BGC','Bonifacio Global City','Pasay'],Commercial:['Makati','Pasig','Taguig','Quezon City'],Building:['Quezon City']},projects:{Condo:['Two Serendra','The Suites','Garden Towers','One Serendra','West Gallery Place','East Gallery Place','Uptown Parksuites'],'House & Lot':['Bel Air','Dasmarinas Village','San Lorenzo','Magallanes Village','Forbes Park'],'Lot / Land':['Bel Air']}},
 {label:'Sep 14',coverage:'Sep 8–14',posts:46,opportunities:41,unit:'Demand posts (reposts included)',counts:{Condo:13,Warehouse:7,'House & Lot':1,'Lot / Land':1,Office:1,Commercial:3},chart:[{label:'House / Apartment',count:16},{label:'Condo',count:13},{label:'Warehouse',count:7},{label:'Commercial',count:3},{label:'Multi-asset Buy',count:3},{label:'Lot / Land',count:1},{label:'House & Lot',count:1},{label:'Office',count:1},{label:'Parking',count:1}],
 places:{Condo:['BGC','Bonifacio Global City','Makati','McKinley'],Warehouse:['Quezon City','Caloocan','CAMANAVA','Manila','Valenzuela','Cavite'],'House & Lot':['Quezon City'],'Lot / Land':['BGC','Bonifacio Global City','Navotas'],Office:['BGC','Bonifacio Global City'],Commercial:['Pasig','Rizal','Taguig','Mandaluyong','Quezon City','Caloocan'],Building:['Quezon City']},projects:{Condo:['Two Serendra','The Florence','Venice','Park Terraces','Garden Towers','Avida BGC','Serendra']}},
 {label:'Sep 21',coverage:'Sep 15–21',posts:434,opportunities:273,unit:'Unique opportunities',counts:{Condo:122,Warehouse:21,'House & Lot':18,'Lot / Land':14,Office:8,Commercial:15},chart:[{label:'Condo',count:122},{label:'Apartment',count:28},{label:'Residential Unit',count:25},{label:'Warehouse',count:21},{label:'House & Lot',count:18},{label:'Commercial',count:15},{label:'Lot / Land',count:14},{label:'Other Real Estate',count:10},{label:'Office',count:8},{label:'House',count:5},{label:'Parking',count:5},{label:'Staff House',count:2}],
 places:{Condo:['BGC','Bonifacio Global City','Makati','Rockwell'],Warehouse:['Quezon City','Bulacan','Alabang','Muntinlupa','Las Piñas','Pasay'],'House & Lot':['Makati','Alabang','Quezon City'],'Lot / Land':['Cavite','Laguna','Bulacan','Pasay','Manila'],Office:['BGC','Bonifacio Global City','Aseana','Makati','Manila','Pasay'],Commercial:['Pasig','Quezon City','Taguig','Makati','Manila'],Building:[]},projects:{Condo:['Two Serendra','Uptown Parksuites','Proscenium','Park Triangle','Grand Hyatt','One Serendra','Forbeswood Parklane'],'House & Lot':['Forbes Park','Bel Air','San Lorenzo','Ayala Alabang','Greenmeadows']}}
];
export const demandByType=reports[2].chart;
export const demandByProject=[{label:'Two Serendra',count:6},{label:'Uptown Parksuites',count:5},{label:'Serendra (unspecified)',count:5},{label:'Proscenium',count:4},{label:'Park Triangle',count:3},{label:'Grand Hyatt',count:3},{label:'One Serendra',count:2},{label:'Forbeswood Parklane',count:2}];
const projectCounts:Record<string,number>[]=[{'Two Serendra':3,'The Suites':3,'Garden Towers':2,'One Serendra':1,'West Gallery Place':1,'East Gallery Place':1},{'Two Serendra':2,'The Florence':1,Venice:1,'Park Terraces':1,'Garden Towers':1,Serendra:1},Object.fromEntries(demandByProject.filter(x=>x.label!=='Serendra (unspecified)').map(x=>[x.label,x.count]))];
const key=(s:string)=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const includes=(s:string,word:string)=>` ${key(s)} `.includes(` ${key(word)} `);
export function marketSegment(p:MarketListing):Segment{return ({'residential condominium':'Condo',warehouse:'Warehouse','house and lot':'House & Lot','lot only':'Lot / Land','office space':'Office',commercial:'Commercial',building:'Building',resort:'Resort',island:'Island'} as Record<string,Segment>)[key(p.category)]||'Other';}
export function eligibleListings<T extends MarketListing>(listings:T[],transaction='All'){
 const seen=new Set<string>();return [...listings].sort((a,b)=>a.id-b.id).filter(p=>{
  if(p.sample||p.source||p.locked||key(p.status||'')!=='active'||(transaction!=='All'&&p.transaction!==transaction))return false;
  const identity=[key(p.title),key(p.location),p.area,p.price,p.transaction].join('|');if(seen.has(identity))return false;seen.add(identity);return true;
 });
}
export function rankMarketListings<T extends MarketListing>(listings:T[],transaction='All',period:Period='weekly',segment?:Segment,limit=5){
 const windows=period==='weekly'?[2]:[0,1,2];
 return eligibleListings(listings,transaction).filter(p=>!segment||marketSegment(p)===segment).map(p=>{
  const type=marketSegment(p),location=p.location.replace(/metro\s+manila/ig,'');
  const validLocation=Boolean(location.trim()&&!/not provided|not stated|unknown/i.test(location));
  const details=(p.price>0?7:0)+(p.area>0?7:0)+(validLocation?6:0);
  const history=reports.map((report,reportIndex)=>{
   const count=report.counts[type],supported=count!==undefined||type==='Building';
   const project=(report.projects[type]||[]).find(name=>includes(p.projectName||'',name));
   const place=(report.places[type]||[]).find(name=>includes(location,name));
   const projectCount=project?projectCounts[reportIndex][project]:undefined;
   const demand=count===undefined?0:Math.round(count/Math.max(...report.chart.map(x=>x.count))*30);
   const focus=project?(type==='Condo'?(projectCount===undefined?35:25+Math.round(projectCount/Math.max(...Object.values(projectCounts[reportIndex]))*25)):50):place?25:0;
   return {label:report.label,count,unit:report.unit,supported,project,projectCount,place,demand,focus,details:supported?details:0,score:supported?demand+focus+details:0};
  });
  const selected=windows.map(i=>history[i]);
  const average=(field:'demand'|'focus'|'details')=>Math.round(selected.reduce((s,x)=>s+x[field],0)/selected.length);
  const parts=[{label:'Demand prominence',points:average('demand'),max:30},{label:'Project / location fit',points:average('focus'),max:50},{label:'Listing information',points:average('details'),max:20}];
  const supported=selected.some(x=>x.supported),score=supported?parts.reduce((sum,x)=>sum+x.points,0):0;
  const gaps=[!(p.price>0)&&'Price missing',!(p.area>0)&&'Area missing',!validLocation&&'Location missing'].filter(Boolean) as string[];
  return {property:p,segment:type,history,parts,score,supported,gaps,signalWeeks:selected.filter(x=>x.project||x.place).length,windowCount:selected.length};
 }).filter(x=>x.supported).sort((a,b)=>b.score-a.score||a.property.id-b.property.id).slice(0,limit);
}
export function marketDashboard<T extends MarketListing>(listings:T[],period:Period='weekly',transaction='All'){
 const eligible=eligibleListings(listings,transaction);
 const groups=segments.map(segment=>({segment,available:eligible.filter(p=>marketSegment(p)===segment).length,ranked:rankMarketListings(listings,transaction,period,segment)}));
 const pool=groups.flatMap(x=>x.ranked).sort((a,b)=>b.score-a.score||a.property.id-b.property.id);
 const leaders=groups.flatMap(x=>x.ranked.slice(0,1)).sort((a,b)=>b.score-a.score||a.property.id-b.property.id).slice(0,5);
 const ids=new Set(leaders.map(x=>x.property.id));
 const overall=[...leaders,...pool.filter(x=>!ids.has(x.property.id))].slice(0,5).sort((a,b)=>b.score-a.score||a.property.id-b.property.id);
 return {groups,overall,topSale:rankMarketListings(listings,'For Sale',period)[0],eligible:eligible.length};
}
