import test from 'node:test';
import assert from 'node:assert/strict';
import {projectInventoryGaps} from '../lib/market-demand.ts';
test('sourcing options account for every uncovered requirement and keep source specifications together',()=>{
 const gaps=projectInventoryGaps([],'overall');assert.ok(gaps.length);
 for(const g of gaps){assert.equal(g.unmet.length,g.uncovered);assert.equal(g.covered+g.uncovered,g.demand);assert.equal(new Set(g.unmet.map(r=>r.key)).size,g.unmet.length);for(const need of g.unmet){assert.ok(need.sources.length);assert.ok(need.record.projects.includes(g.project));assert.equal(need.record.transaction,g.transaction);assert.equal(need.record.segment,g.segment);assert.deepEqual(need.reasons,[]);}}
 assert.deepEqual(projectInventoryGaps([],{start:'2026-10-01',end:'2026-10-02'}),[]);
});
test('unmet options explain conflicts and disappear when a compatible option is uploaded',()=>{
 const gaps=projectInventoryGaps([],'overall');const target=gaps.find(g=>g.unmet.some(n=>n.record.budgetMax>0));const need=target.unmet.find(n=>n.record.budgetMax>0);
 const categories={'Condo':'Residential Condominium','House & Lot':'House and lot','Warehouse':'Warehouse','Office':'Office Space','Commercial':'Commercial','Lot / Land':'Lot Only'};
 const p={id:9922,title:target.project,projectName:target.project,location:need.record.places[0]||'',category:categories[target.segment],type:'',price:need.record.budgetMax*2,priceLabel:'₱'+need.record.budgetMax*2,area:0,transaction:target.transaction,status:'Active',image:''};
 const find=(stock)=>projectInventoryGaps(stock,'overall').find(g=>g.project===target.project&&g.segment===target.segment&&g.transaction===target.transaction);
 const conflict=find([p]);assert.equal(conflict.available,1);assert.ok(conflict.unmet.find(n=>n.key===need.key).reasons.some(r=>r.label==='Budget'&&r.count===1));
 const covered=find([{...p,price:need.record.budgetMax,priceLabel:'₱'+need.record.budgetMax}]);assert.ok(!covered.unmet.some(n=>n.key===need.key));assert.equal(covered.unmet.length,covered.uncovered);
});
