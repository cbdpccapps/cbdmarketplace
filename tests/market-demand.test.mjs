import test from 'node:test';
import assert from 'node:assert/strict';
import { rankMarketListings, demandByType } from '../lib/market-demand.ts';
const listing = (id, changes = {}) => ({ id, title:'Condo', projectName:'Two Serendra', location:'BGC', category:'Residential Condominium', type:'Condominium Unit', price:150000, priceLabel:'₱150,000/month', area:100, transaction:'For Lease', status:'Active', image:'', ...changes });
test('source chart totals and maximum score reconcile', () => {
  assert.equal(demandByType.reduce((sum,x)=>sum+x.count,0),253);
  assert.equal(rankMarketListings([listing(1)])[0].score,100);
});
test('ranking excludes unavailable, private, sample, external and unknown status records', () => {
  const excluded = [{locked:true},{sample:true},{source:'Lamudi'},{status:'Sold'},{status:'Leased'},{status:'Reserved'},{status:'Inactive'},{status:''}];
  assert.deepEqual(rankMarketListings([listing(1),...excluded.map((x,i)=>listing(i+2,x))]).map(x=>x.property.id),[1]);
});
test('ranking changes with inventory and transaction, limits to five and breaks ties consistently', () => {
  const records = Array.from({length:7},(_,i)=>listing(8-i));
  assert.deepEqual(rankMarketListings(records).map(x=>x.property.id),[2,3,4,5,6]);
  assert.equal(rankMarketListings(records,'For Sale').length,0);
  records[0].status='Sold';
  assert.ok(!rankMarketListings(records).some(x=>x.property.id===8));
});
test('project evidence is not double counted and unrelated places do not earn location points', () => {
  const [one] = rankMarketListings([listing(1,{projectName:'One Serendra',location:'Taguig'})]);
  assert.equal(one.named.count,2);
  assert.equal(one.parts[2].points,0);
  const [other] = rankMarketListings([listing(2,{projectName:'Admiral Baysuites',location:'Manila',price:0,area:0})]);
  assert.equal(other.parts[1].points,0);
  assert.equal(other.parts[2].points,0);
  assert.equal(other.parts[4].points,5);
  assert.equal(other.gaps.length,2);
});
test('office is not fabricated into retail demand and price is not a client budget match', () => {
  assert.equal(rankMarketListings([listing(1,{category:'Office Space'})]).length,0);
  assert.equal(rankMarketListings([listing(1,{price:900000000})])[0].parts[4].points,15);
});
