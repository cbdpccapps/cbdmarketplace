import test from 'node:test';
import assert from 'node:assert/strict';
import reviewed from '../lib/demand-sept25.json' with { type: 'json' };
import {rankMarketListings as rankCurrent,marketDashboard as dashboardCurrent,reports,eligibleListings,marketSegment,reportSelection,latestDemandReview,reportSourceCatalog,earliestReportDate,latestSummaryCharts} from '../lib/market-demand.ts';
// September regression fixtures remain pinned when the latest report changes.
const snapshot={start:'2026-09-24',end:'2026-09-29'};
const rankMarketListings=(rows,txn='All',period=snapshot,...rest)=>rankCurrent(rows,txn,period,...rest);
const marketDashboard=(rows,period=snapshot,...rest)=>dashboardCurrent(rows,period,...rest);
const september25={start:'2026-09-21',end:'2026-09-25'};
const priorWeek={start:'2026-09-15',end:'2026-09-21'};
const firstThree={start:'2026-09-01',end:'2026-09-21'};
const listing=(id,changes={})=>({id,title:`Unit ${id}`,projectName:'Two Serendra',location:'BGC',category:'Residential Condominium',type:'Condominium Unit',price:150000,priceLabel:'150,000/month',area:100,transaction:'For Lease',status:'Active',image:'',...changes});

test('field completeness never earns points; numeric values require demand compatibility',()=>{
 const base=listing(1,{transaction:'For Sale',projectName:'Park Terraces',location:'Makati'});
 const score=p=>rankMarketListings([p])[0].score;
 assert.equal(score(base),score({...base,image:'photo.jpg'}));
 assert.equal(rankMarketListings([base])[0].parts[0].points,rankMarketListings([{...base,price:0,area:0}])[0].parts[0].points);
 assert.ok(score(base)>score({...base,price:999999999,priceLabel:"₱999,999,999",area:99999}));
 const unmatched={...base,projectName:'',location:'Unknown'};
 assert.equal(score(unmatched),score({...unmatched,location:'Unmatched City'}));
 assert.ok(rankMarketListings([base])[0].parts.every(p=>!/information|completeness/i.test(p.label)));
});

test('sale benchmarks exclude lease demand and source transaction ambiguity is explicit',()=>{
 const p=listing(1,{category:'Warehouse',projectName:'',transaction:'For Sale',location:'Caloocan'});
 const h=rankMarketListings([p])[0].history[0];
 assert.equal(h.count,10);assert.equal(h.benchmark,18);
 assert.equal(h.demand,Math.round(10/18*40));assert.equal(h.focus,30);
 const combined=rankMarketListings([listing(2)],'All',priorWeek)[0].history[0];
 assert.equal(combined.transactionSpecific,false);assert.equal(combined.evidenceWeight,0.5);
 assert.equal(combined.score,50);
});

test('project matches use the same rule across condos and villages; geography is not double counted',()=>{
 const [condo]=rankMarketListings([listing(1)],'All',priorWeek);
 const [house]=rankMarketListings([listing(2,{category:'House and Lot',projectName:'Forbes Park',location:'Makati'})],'All',priorWeek);
 assert.equal(condo.parts[2].max,20);assert.equal(house.parts[2].max,20);
 assert.equal(rankMarketListings([listing(3,{location:'Unknown'})],'All',priorWeek)[0].parts[2].points,condo.parts[2].points);
});

test('type-only demand remains a broad candidate but cannot become the main sale highlight',()=>{
 const broad=listing(1,{transaction:'For Sale',projectName:'',location:'Unknown'});
 assert.ok(rankMarketListings([broad])[0].score>0);
 assert.equal(marketDashboard([broad]).topSale,undefined);
 const match=listing(2,{category:'Warehouse',transaction:'For Sale',projectName:'',location:'Caloocan'});
 assert.equal(marketDashboard([broad,match]).topSale.property.id,2);
});

test('an unspecified project signal cannot claim a specific Serendra development',()=>{
 const period={start:'2026-09-08',end:'2026-09-14'};
 const item=rankMarketListings([listing(1,{projectName:'One Serendra'})],'All',period)[0];
 assert.equal(item.history[0].project,undefined);
 assert.equal(item.history[0].place,'BGC');
});
test('calendar includes only complete report windows with explicit partial exclusions',()=>{
 assert.deepEqual(reportSelection({start:'2026-09-01',end:'2026-09-07'}).indices,[0]);
 assert.deepEqual(reportSelection(firstThree).indices,[0,1,2]);
 assert.deepEqual(reportSelection('weekly').indices,[5]);
 assert.equal(reportSelection('overall').indices.length,19);
 const partial=reportSelection({start:'2026-09-22',end:'2026-09-25'});
 assert.equal(partial.indices.length,0);assert.equal(partial.partial.length,2);
 assert.equal(reportSelection({start:'2026-09-31',end:'2026-10-01'}).valid,false);
 assert.equal(rankMarketListings([listing(1)],'All',{start:'2026-10-01',end:'2026-10-07'}).length,0);
 assert.equal(reportSelection({start:'2026-09-25',end:'2026-09-01'}).valid,false);
});
test('reviewed import reconciles, keeps no private raw text, and corrects obvious classification errors',()=>{
 assert.equal(latestDemandReview.reported,reviewed.records.length+reviewed.excluded.length);
 assert.equal(reviewed.records.length,90);assert.equal(reviewed.undatedRows,105);
 assert.equal(reviewed.records.find(r=>r.id==='REQ-0096').segment,'Commercial');
 assert.equal(reviewed.records.find(r=>r.id==='REQ-0078').segment,'Building');
 assert.equal(reviewed.records.find(r=>r.id==='REQ-0048').segment,'Multi-asset demand');
 assert.ok(!reviewed.records.some(r=>r.id==='REQ-0076'));
 assert.ok(reviewed.records.every(r=>!('text' in r)&&!('Original Post' in r)));
});
test('latest sale and lease evidence is separated and all categories remain eligible',()=>{
 const warehouse=listing(8,{category:'Warehouse',type:'Warehouse',location:'Quezon City',projectName:''});
 assert.equal(rankMarketListings([{...warehouse,transaction:'For Sale'}],'All',september25).length,0);
 assert.equal(rankMarketListings([warehouse]).length,1);
 const building=listing(9,{category:'Building',type:'Office Building',location:'Quezon City',transaction:'For Sale'});
 assert.equal(rankMarketListings([building],'All',september25).length,1);
 const all=rankMarketListings([listing(1),warehouse,building],'All','overall');
 assert.ok(all.every(r=>r.history.length===19&&r.score===r.parts.reduce((s,x)=>s+x.points,0)));
});
test('each report reconciles in its own unit; latest includes missing office and other categories',()=>{
 assert.deepEqual(reports.slice(0,5).map(r=>r.chart.reduce((s,x)=>s+x.count,0)),[148,46,273,90,292]);
 assert.equal(reports.slice(0,5).reduce((s,r)=>s+r.posts,0),1190);
 assert.equal(reports[2].counts.Office,8);
 assert.equal(rankMarketListings([listing(1)],"All",priorWeek)[0].parts.length,8);
});
test('rankings exclude unavailable/private/sample/external records and deduplicate exact ads',()=>{
 const excluded=[{locked:true},{sample:true},{source:'Lamudi'},{status:'Sold'},{status:'Leased'},{status:'Reserved'},{status:'Inactive'},{status:''}];
 assert.deepEqual(eligibleListings([listing(1),listing(22,{title:'Unit 1'}),...excluded.map((v,i)=>listing(i+2,v))]).map(x=>x.id),[1]);
});
test('weekly and cumulative use different source evidence and can change order',()=>{
 const records=[listing(1,{projectName:'Garden Towers',location:'Makati'}),listing(2,{projectName:'Grand Hyatt',location:'BGC'})];
 assert.notEqual(rankMarketListings(records,'All',priorWeek)[0].evidence.typeCount,rankMarketListings(records,'All',firstThree)[0].evidence.typeCount);
 assert.equal(rankMarketListings(records,'All',firstThree)[0].property.id,1);
 for(const item of rankMarketListings(records,'All',firstThree))assert.equal(item.score,item.parts.reduce((s,p)=>s+p.points,0));
});
test('separate shortlists preserve types and overall takes category leaders before additional condos',()=>{
 const records=[...Array.from({length:6},(_,i)=>listing(i+1)),listing(10,{category:'Warehouse',location:'Quezon City'}),listing(11,{category:'House and Lot',projectName:'Forbes Park',location:'Makati'}),listing(12,{category:'Office Space'}),listing(13,{category:'Lot Only',location:'Cavite'})];
 const d=marketDashboard(records,priorWeek);
 assert.equal(d.overall.length,5);assert.equal(new Set(d.overall.map(x=>x.segment)).size,5);
 assert.equal(d.groups.find(x=>x.segment==='Condo').ranked.length,5);
 assert.deepEqual(d.groups.find(x=>x.segment==='Warehouse').ranked.map(x=>x.property.id),[10]);
 assert.equal(d.groups.find(x=>x.segment==='Island').available,0);
});
test('top sale is sale-only and independent of the shortlist transaction filter',()=>{
 const records=[listing(1),listing(2,{transaction:'For Sale'}),listing(3,{category:'Warehouse',transaction:'For Sale',location:'Quezon City'})];
 const d=marketDashboard(records,priorWeek,'For Lease');
 assert.equal(d.topSale.property.id,2);assert.ok(d.overall.every(x=>x.property.transaction==='For Lease'));
 assert.equal(marketDashboard([listing(1)]).topSale,undefined);
});
test('no unsupported resort/island rank or Metro Manila false location credit',()=>{
 assert.equal(rankMarketListings([listing(1,{category:'Resort'})]).length,0);
 const p=listing(2,{category:'Warehouse',projectName:'',location:'Metro Manila'});
 assert.equal(rankMarketListings([p])[0].parts[1].points,0);
 assert.equal(marketSegment(listing(3,{category:'Office Space'})),'Office');
});


test('September 29 reconciles every type and sale/lease without excluding warehouses',()=>{
 const r=reports[4];
 assert.equal(r.start,'2026-09-24');assert.equal(r.end,'2026-09-29');
 assert.equal(Object.values(r.transactionCounts['For Sale']).reduce((a,b)=>a+b,0),49);
 assert.equal(Object.values(r.transactionCounts['For Lease']).reduce((a,b)=>a+b,0),243);
 for(const [type,count] of Object.entries(r.counts))assert.equal(r.transactionCounts['For Sale'][type]+r.transactionCounts['For Lease'][type],count);
 const sale=listing(30,{category:'Warehouse',transaction:'For Sale',location:'Caloocan',projectName:''});
 assert.equal(rankMarketListings([sale])[0].history[0].count,10);
 assert.equal(rankMarketListings([sale])[0].history[0].place,'Caloocan');
 assert.equal(rankMarketListings([listing(31,{category:'Commercial',transaction:'For Sale'})]).length,0);
});

test('new eligible uploads rerank immediately and sold listings leave the shortlist',()=>{
 const existing=listing(1,{projectName:'',location:'Unknown'});
 const uploaded=listing(2,{transaction:'For Sale',projectName:'Park Terraces',location:'Makati'});
 assert.equal(marketDashboard([existing]).topSale,undefined);
 const updated=marketDashboard([existing,uploaded]);
 assert.equal(updated.topSale.property.id,2);
 assert.equal(updated.overall[0].property.id,2);
 assert.equal(marketDashboard([existing,{...uploaded,status:'Sold'}]).topSale,undefined);
});


test('all 24 supplied reports are accounted for and history starts June 10',()=>{
 assert.equal(reportSourceCatalog.length,24);
 assert.equal(new Set(reportSourceCatalog.map(r=>r.file)).size,24);
 assert.equal(earliestReportDate,'2026-06-10');
 assert.equal(reportSelection('overall').range.start,'2026-06-10');
 assert.deepEqual(reportSelection('weekly').indices,[5]);
 assert.equal(reports.length,22);
 for(const r of reports.filter(r=>r.records&&r.label!=='Oct 14')) {
  assert.equal(r.chart.reduce((n,x)=>n+x.count,0),r.records.length);
  assert.equal(new Set(r.records.map(x=>x.key)).size,r.records.length);
  assert.ok(r.records.every(x=>Object.keys(x).every(k=>['key','segment','transaction','places','projects'].includes(k))));
 }
});
test('identical June/July snapshots and contained September snapshots count once',()=>{
 const combined=reportSelection({start:'2026-06-29',end:'2026-07-01'});
 assert.equal(combined.reports.length,1);
 assert.ok(combined.excluded.some(x=>x.label==='Jul 1'));
 assert.equal(reportSelection({start:'2026-07-01',end:'2026-07-01'}).reports[0].label,'Jul 1');
 const september=reportSelection({start:'2026-09-01',end:'2026-09-07'});
 assert.deepEqual(september.indices,[0]);assert.equal(september.excluded.length,2);
 assert.equal(reportSelection({start:'2026-09-02',end:'2026-09-02'}).reports[0].label,'Sep 2');
});
test('historical reporting gaps and multi-day snapshots do not fabricate coverage',()=>{
 assert.equal(reportSelection({start:'2026-07-15',end:'2026-07-20'}).indices.length,0);
 assert.equal(reportSelection({start:'2026-08-26',end:'2026-08-26'}).indices.length,0);
 const r=reportSelection({start:'2026-08-26',end:'2026-08-27'}).reports[0];
 assert.equal(r.opportunities,102);
 assert.equal(latestSummaryCharts[0].rows.find(r=>r.label==='2BR').count,44);
});
test('historic sale rankings use explicit intent and bounded source scores',()=>{
 const range={start:'2026-06-10',end:'2026-06-10'};
 assert.equal(rankMarketListings([listing(1,{category:'Resort',transaction:'For Sale'})],'All',range).length,0);
 const rows=rankMarketListings([listing(2,{transaction:'For Sale',projectName:'One Serendra'})],'All',range);
 assert.equal(rows.length,1);assert.equal(rows[0].history[0].label,'Jun 10');
 assert.ok(rows[0].score>=0&&rows[0].score<=100);
});

