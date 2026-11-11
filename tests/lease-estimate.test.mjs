import test from 'node:test';
import assert from 'node:assert/strict';
import {estimatedLeasePricing} from '../lib/lease-estimate.ts';
const p={transaction:'For Lease',area:90,price:1000,priceLabel:'₱1,000/sqm/month',rawText:'Office\nGross Leasable Area: 100 sqm\nUsable Area: 90 sqm\nRental Rate: ₱1,000/sqm/month\nCUSA: ₱100/sqm/month'};
test('future listings calculate itemized subtotals without requiring a quoted estimate',()=>{
 const r=estimatedLeasePricing(p);assert.equal(r.amount,'₱110,000');assert.match(r.notes.join(' '),/subtotal/);assert.match(r.notes.join(' '),/100 sqm gross leasable area/);assert.match(r.notes.join(' '),/A\/C charge not specified/);assert.match(r.notes.join(' '),/require confirmation/);
});
test('future operating scenarios are computed rather than trusting inconsistent quoted totals',()=>{
 const r=estimatedLeasePricing({...p,rawText:p.rawText+'\nAir-Conditioning Charges\nRegular Operations (12/7): ₱50/sqm/month\n24/7 Operations: ₱100/sqm/month\nEstimated Monthly Cost\nRegular Operations: ₱1\n24/7 Operations: ₱120,000'});
 assert.equal(r.amount,'₱115,000');assert.match(r.notes.join(' '),/₱120,000/);assert.match(r.notes.join(' '),/Source quotes ₱1/);assert.match(r.notes.join(' '),/Confirm with the property manager/);
});
test('ambiguous or inclusive quotes do not produce invented or double-counted estimates',()=>{
 assert.equal(estimatedLeasePricing({...p,priceLabel:'₱1,000/sqm/month inclusive of CUSA'}),null);
 assert.equal(estimatedLeasePricing({...p,area:0,rawText:'Rental Rate: ₱1,000/sqm/month\nCUSA: ₱100/sqm/month'}),null);
 assert.equal(estimatedLeasePricing({...p,rawText:p.rawText.replace('₱100/sqm/month','₱100/sqm/month based on usable area')}),null);
 assert.equal(estimatedLeasePricing({...p,rawText:p.rawText.replace('₱100/sqm/month','Upon inquiry')}),null);
 const conflict=estimatedLeasePricing({...p,rawText:p.rawText+'\nMonthly Basic Rent: ₱90,000'});assert.match(conflict.amount,/confirmation/);
});
