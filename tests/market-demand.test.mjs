import test from 'node:test';
import assert from 'node:assert/strict';
import {rankMarketListings,marketDashboard,reports,eligibleListings,marketSegment} from '../lib/market-demand.ts';
const listing=(id,changes={})=>({id,title:`Unit ${id}`,projectName:'Two Serendra',location:'BGC',category:'Residential Condominium',type:'Condominium Unit',price:150000,priceLabel:'150,000/month',area:100,transaction:'For Lease',status:'Active',image:'',...changes});
test('each report reconciles in its own unit; latest includes missing office and other categories',()=>{
 assert.deepEqual(reports.map(r=>r.chart.reduce((s,x)=>s+x.count,0)),[148,46,273]);
 assert.equal(reports.reduce((s,r)=>s+r.posts,0),680);
 assert.equal(reports[2].counts.Office,8);
 assert.equal(rankMarketListings([listing(1)])[0].score,100);
});
test('rankings exclude unavailable/private/sample/external records and deduplicate exact ads',()=>{
 const excluded=[{locked:true},{sample:true},{source:'Lamudi'},{status:'Sold'},{status:'Leased'},{status:'Reserved'},{status:'Inactive'},{status:''}];
 assert.deepEqual(eligibleListings([listing(1),listing(22,{title:'Unit 1'}),...excluded.map((v,i)=>listing(i+2,v))]).map(x=>x.id),[1]);
});
test('weekly and cumulative use different source evidence and can change order',()=>{
 const records=[listing(1,{projectName:'Garden Towers',location:'Makati'}),listing(2,{projectName:'Grand Hyatt',location:'BGC'})];
 assert.equal(rankMarketListings(records)[0].property.id,2);
 assert.equal(rankMarketListings(records,'All','overall')[0].property.id,1);
 for(const item of rankMarketListings(records,'All','overall'))assert.equal(item.score,item.parts.reduce((s,p)=>s+p.points,0));
});
test('separate shortlists preserve types and overall takes category leaders before additional condos',()=>{
 const records=[...Array.from({length:6},(_,i)=>listing(i+1)),listing(10,{category:'Warehouse',location:'Quezon City'}),listing(11,{category:'House and Lot',projectName:'Forbes Park',location:'Makati'}),listing(12,{category:'Office Space'}),listing(13,{category:'Lot Only',location:'Cavite'})];
 const d=marketDashboard(records);
 assert.equal(d.overall.length,5);assert.equal(new Set(d.overall.map(x=>x.segment)).size,5);
 assert.equal(d.groups.find(x=>x.segment==='Condo').ranked.length,5);
 assert.deepEqual(d.groups.find(x=>x.segment==='Warehouse').ranked.map(x=>x.property.id),[10]);
 assert.equal(d.groups.find(x=>x.segment==='Island').available,0);
});
test('top sale is sale-only and independent of the shortlist transaction filter',()=>{
 const records=[listing(1),listing(2,{transaction:'For Sale'}),listing(3,{category:'Warehouse',transaction:'For Sale',location:'Quezon City'})];
 const d=marketDashboard(records,'weekly','For Lease');
 assert.equal(d.topSale.property.id,2);assert.ok(d.overall.every(x=>x.property.transaction==='For Lease'));
 assert.equal(marketDashboard([listing(1)]).topSale,undefined);
});
test('no unsupported resort/island rank or Metro Manila false location credit',()=>{
 assert.equal(rankMarketListings([listing(1,{category:'Resort'})]).length,0);
 const p=listing(2,{category:'Warehouse',projectName:'',location:'Metro Manila'});
 assert.equal(rankMarketListings([p])[0].parts[1].points,0);
 assert.equal(marketSegment(listing(3,{category:'Office Space'})),'Office');
});
