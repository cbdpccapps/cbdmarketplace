import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../lib/demand-oct14.json' with {type:'json'};
import {reportSelection,reportEvidence,rankMarketListings} from '../lib/market-demand.ts';
test('October report reconciles screening groups and only qualified anonymous evidence ranks',()=>{
 assert.equal(data.retainedGroups+data.repeatsCollapsed,data.sourceOccurrences);
 assert.equal(data.screening.reduce((n,r)=>n+r.count,0),260);
 assert.equal(data.rankingRequirements+data.heldGroups,260);
 assert.equal(reportEvidence('weekly').unique.length,data.rankingRequirements);
 assert.ok(data.report.records.every(r=>r.budgetMax>20000&&r.ref&&r.projects.length+r.places.length>0));
 for(const id of ['O14-07997','O14-05948','O14-05078','O14-08141'])assert.ok(!data.report.records.some(r=>r.ref===id));
 assert.ok(!JSON.stringify(data).includes('Client requirement text'));
});
test('latest window and partial calendar windows do not fabricate daily post dates',()=>{
 assert.deepEqual(reportSelection('weekly').range,{start:'2026-10-05',end:'2026-10-14'});
 assert.equal(reportSelection({start:'2026-10-05',end:'2026-10-13'}).reports.length,0);
 assert.equal(reportSelection('overall').reports.filter(r=>r.label==='Oct 14').length,1);
});
test('new matching inventory ranks dynamically; unavailable units never rank',()=>{
 const p={id:1,title:'Two Serendra',projectName:'Two Serendra',category:'Residential Condominium',type:'Condominium Unit',location:'BGC',transaction:'For Sale',price:18000000,priceLabel:'₱18,000,000',area:100,beds:2,status:'Active',image:''};
 const ranked=rankMarketListings([p]); assert.equal(ranked.length,1);assert.ok(ranked[0].evidence.compatible>0);
 assert.equal(rankMarketListings([{...p,status:'Leased'}]).length,0);
 assert.equal(rankMarketListings([{...p,status:'Sold'}]).length,0);
});
