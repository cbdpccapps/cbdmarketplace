import test from 'node:test';
import assert from 'node:assert/strict';
import {selectDemandEvidence,scoreDemandEvidence,evidenceRecords} from '../lib/demand-evidence.ts';
import {reportEvidence,reports,rankMarketListings} from '../lib/market-demand.ts';
const windows=[{label:'Early',end:'2026-08-01'},{label:'Late',end:'2026-09-29'}];
const record=(changes={})=>({key:'one',report:'Early',ref:'row 1',segment:'Condo',transaction:'For Sale',places:['Makati'],projects:['Park Terraces'],dedupBasis:'standalone',budgetMax:25000000,budgetBasis:'sale-total',beds:[1],areaMin:40,areaMax:80,furnishing:'Fully furnished',...changes});
const property={category:'Residential Condominium',transaction:'For Sale',projectName:'Park Terraces',location:'Makati',price:22000000,priceLabel:'â‚±22M',area:60,beds:1,furnishing:'Fully furnished'};
const score=(p=property,rows=[record()])=>scoreDemandEvidence(p,'Condo',selectDemandEvidence(windows,windows,rows),'2026-09-29');

test('a repost adds provenance but neither demand, match points nor fresh demand age',()=>{
 const original=record(),repeat=record({report:'Late',ref:'p3 priority 1'});
 const selected=selectDemandEvidence(windows,windows,[original,repeat]);
 assert.equal(selected.unique.length,1);assert.equal(selected.removed,1);assert.equal(selected.crossReportGroups,1);
 assert.equal(selected.unique[0].sources.length,2);
 assert.deepEqual(score(property,[original]).parts,score(property,[original,repeat]).parts);
 const lateOnly=selectDemandEvidence([windows[1]],windows,[original,repeat]);
 assert.equal(lateOnly.unique.length,1);assert.equal(lateOnly.unique[0].firstSeen,'2026-08-01');
 assert.equal(scoreDemandEvidence(property,'Condo',lateOnly,'2026-09-29').recent,0);
});
test('different requirements are not collapsed merely because specifications match',()=>{
 const selected=selectDemandEvidence(windows,windows,[record(),record({key:'two'})]);
 assert.equal(selected.unique.length,2);assert.equal(selected.removed,0);
});
test('specification criteria reward client compatibility, not presence or expensive asking prices',()=>{
 const matching=score();assert.equal(matching.compatible,1);assert.equal(matching.parts.length,8);
 for(const change of [{price:26000000,priceLabel:"₱26M"},{area:90},{beds:3},{furnishing:'Unfurnished'}]){
  const mismatch=score({...property,...change});assert.equal(mismatch.compatible,0);assert.equal(mismatch.conflicts,1);
  assert.ok(matching.score>mismatch.score);assert.ok(mismatch.parts.slice(1).every(p=>p.points===0));
 }
 const unknown=score({...property,price:0,area:0,beds:undefined,furnishing:'Not provided'});
 assert.equal(unknown.conflicts,0);assert.equal(unknown.compatible,1);
 assert.ok(unknown.parts.slice(3,7).every(p=>p.state==='Unconfirmed'&&p.points===0));
});
test('different-project requirements do not match only because the city agrees',()=>{
 assert.equal(score({...property,projectName:'Garden Towers'}).compatible,0);
 assert.equal(score(property,[record({projects:[]})]).parts[2].points,12);
 assert.equal(score().parts[2].points,20);
});
test('numeric matching never combines the budget from one request with the area from a conflicting one',()=>{
 const rows=[record({budgetMax:15000000,areaMin:40,areaMax:80}),record({key:'two',budgetMax:25000000,areaMin:100,areaMax:120})];
 const result=score(property,rows);assert.equal(result.compatible,0);assert.ok(result.parts.slice(1).every(p=>p.points===0));
});
test('sale and lease and incomparable price periods do not mix',()=>{
 assert.equal(score(property,[record({transaction:'For Lease'})]).supported,false);
 assert.equal(score({...property,priceLabel:'â‚±22M per year'}).parts[3].state,'Unconfirmed');
 const perSqm=score({...property,price:300000,priceLabel:'â‚±300,000/sqm'});
 assert.equal(perSqm.parts[3].points,15);
});
test('every source record is anonymous and includes traceable source references',()=>{
 const allowed=new Set(['key','report','ref','segment','transaction','places','projects','dedupBasis','budgetMax','budgetBasis','areaMin','areaMax','beds','furnishing']);
 assert.ok(evidenceRecords.length>900);
 for(const r of evidenceRecords){assert.ok(Object.keys(r).every(k=>allowed.has(k)));assert.match(r.key,/^[a-f0-9]{24}$/);assert.ok(r.ref&&reports.some(p=>p.label===r.report));}
 const selected=reportEvidence('overall');assert.equal(selected.observations,selected.unique.length+selected.removed);
 assert.ok(selected.crossReportGroups>0);assert.ok(selected.removed>0);assert.deepEqual(selected.summaryOnly,['Sep 14']);
});
test('summary-only reports do not add a second layer of buyers to detailed rankings',()=>{
 const p={...property,id:1,title:'Park Terraces',type:'Condominium Unit',status:'Active',image:''};
 const a=rankMarketListings([p],'All',{start:'2026-09-15',end:'2026-09-29'})[0];
 const b=rankMarketListings([p],'All',{start:'2026-09-08',end:'2026-09-29'})[0];
 assert.equal(a.score,b.score);assert.equal(a.evidence.typeCount,b.evidence.typeCount);
});
test('scores remain bounded and do not depend on listing upload dates',()=>{
 const result=score();assert.ok(result.score>=0&&result.score<=100);
 assert.equal(result.parts.reduce((n,p)=>n+p.max,0),100);
 assert.equal(score({...property,createdAt:'2026-10-01'}).score,result.score);
});
