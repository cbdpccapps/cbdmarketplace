import test from 'node:test';
import assert from 'node:assert/strict';
import {propertyPrice} from '../lib/property-price.ts';
import {projectInventoryGaps,reportEvidence} from '../lib/market-demand.ts';
test('peso shorthand expands and missing prices ask the manager',()=>{
 for(const [label,expected] of [['P10M','₱10,000,000'],['P1K','₱1,000'],['PHP 1.5 million','₱1,500,000'],['₱100,000,000','₱100,000,000']])assert.equal(propertyPrice({priceLabel:label}).label,expected);
 assert.equal(propertyPrice({priceLabel:'Not provided',price:0}).label,'Ask property manager for price');
 assert.equal(propertyPrice({priceLabel:'P0'}).total,undefined);
 assert.equal(propertyPrice({priceLabel:'P10–12M'}).label,'₱10,000,000–₱12,000,000');
 assert.equal(propertyPrice({priceLabel:'P10–12M'}).total,undefined);
});
test('per sqm totals use actual area and retain rate and tax basis',()=>{
 const p=propertyPrice({priceLabel:'P1,000 per sqm + VAT',price:1000,area:100,transaction:'For Lease'});
 assert.equal(p.total,100000);assert.equal(p.calculated,true);
 assert.equal(p.label,'₱100,000 / month + VAT (calculated: ₱1,000/sqm × 100 sqm)');
 assert.equal(propertyPrice({priceLabel:'P1K/sqm',area:0}).total,undefined);
 assert.match(propertyPrice({priceLabel:'P1K/sqm',area:0}).label,/ask property manager/);
 assert.equal(propertyPrice({priceLabel:'P1K/sqft',area:100}).total,undefined);
 assert.equal(propertyPrice({priceLabel:'USD 1000',area:100}).label,'USD 1000');
});
test('period labels and decimals remain accurate',()=>{
 assert.equal(propertyPrice({priceLabel:'P1,234.50 daily'}).label,'₱1,234.5 / day');
 assert.match(propertyPrice({priceLabel:'P1M NET'}).label,/₱1,000,000 NET/);
 assert.match(propertyPrice({priceLabel:'P1M VAT inclusive'}).label,/VAT inclusive/);
});
test('project gaps follow dates, eligibility and transaction rather than subtracting buyers from stock',()=>{
 const empty=projectInventoryGaps([],{start:'2026-09-24',end:'2026-09-29'});assert.ok(empty.length>0);assert.ok(empty.every(r=>r.available===0&&r.uncovered===r.demand));
 assert.equal(projectInventoryGaps([],{start:'2026-10-01',end:'2026-10-07'}).length,0);
 const target=empty.find(g=>g.project==='Park Terraces'&&g.transaction==='For Sale');assert.ok(target);
 const p={id:1,title:'Park Terraces',projectName:'Park Terraces',location:'Makati',category:'Residential Condominium',type:'Condominium Unit',price:0,priceLabel:'Not provided',area:0,transaction:'For Sale',status:'Active',image:''};
 const row=projectInventoryGaps([p],{start:'2026-09-24',end:'2026-09-29'}).find(g=>g.project===target.project&&g.transaction===target.transaction);
 assert.equal(row.available,1);assert.ok(row.covered>0);
 const leased=projectInventoryGaps([{...p,transaction:'For Lease'}],{start:'2026-09-24',end:'2026-09-29'}).find(g=>g.project===target.project&&g.transaction===target.transaction);
 assert.equal(leased.available,0);
 const sold=projectInventoryGaps([{...p,status:'Sold'}],{start:'2026-09-24',end:'2026-09-29'}).find(g=>g.project===target.project&&g.transaction===target.transaction);
 assert.equal(sold.available,0);
 const keys=new Set(reportEvidence({start:'2026-09-24',end:'2026-09-29'}).unique.filter(r=>r.record.projects.includes('Park Terraces')&&r.record.transaction==='For Sale').map(r=>r.key));
 assert.equal(row.demand,keys.size);
});
