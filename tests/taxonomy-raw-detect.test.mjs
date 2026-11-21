import test from 'node:test';
import assert from 'node:assert/strict';
import { standardType, standardizeListing } from '../lib/property-taxonomy.ts';
import { detectRates, detectBedrooms, detectSize } from '../lib/raw-detect.ts';
import { managerPool, completeManagers } from '../lib/listing-managers.ts';
import { zipFiles } from '../lib/simple-zip.ts';

test('property types collapse to one standard name', () => {
  for (const t of ['Condominium Unit', 'Residential Unit', '2-BEDROOM CONDO', '1-bedroom condominium unit', 'Luxury Residential Condominium', 'condominium']) assert.equal(standardType(t), 'Condominium');
  for (const t of ['PENTHOUSE', 'Bi-Level Penthouse', '4-BEDROOM PENTHOUSE', 'Ultra-Luxury Duplex Penthouse']) assert.equal(standardType(t), 'Penthouse');
  for (const t of ['Luxury House & Lot', 'Bungalow House & Lot', 'Two-Storey Detached House']) assert.equal(standardType(t), 'House and Lot');
  assert.equal(standardType('Industrial Warehouse'), 'Warehouse');
  assert.equal(standardType('Commercial & Mixed-Use Development Lots'), 'Commercial Lot');
  assert.equal(standardType('Retail / Commercial Space'), 'Commercial Space');
});

test('a condo saved under Commercial is moved to Residential Condominium', () => {
  const r = standardizeListing({ category: 'Commercial', type: 'Condominium Unit', title: 'FOR LEASE | 2-BEDROOM | Salcedo', rawText: '2 bedroom condo, 85 sqm' });
  assert.equal(r.category, 'Residential Condominium');
  assert.equal(r.type, 'Condominium');
});

test('a 3BR condo wrongly typed "Building" is corrected by its raw details', () => {
  const r = standardizeListing({ category: 'Residential Condominium', type: 'Building', title: 'FOR LEASE | 3BR FULLY FURNISHED – PARK WEST, BGC', rawText: '3 bedroom condo unit, high-floor unit, balcony, amenities, swimming pool, association dues ₱12,000' });
  assert.equal(r.category, 'Residential Condominium');
  assert.equal(r.type, 'Condominium');
});

test('an office condo stays Office Space', () => {
  const r = standardizeListing({ category: 'Office Space', type: 'Office Space', title: '60 SQM COMMERCIAL OFFICE CONDO – THE CURRENCY', rawText: 'Office condo unit for sale' });
  assert.equal(r.category, 'Office Space');
});

test('lease and selling rates are read separately', () => {
  assert.deepEqual(detectRates('Selling Price: ₱28M\nLease: 120k/mo'), { lease: '₱120,000 / month', sale: '₱28,000,000' });
  assert.deepEqual(detectRates('Monthly Rent: ₱85,000\nAssociation dues: ₱6,500'), { lease: '₱85,000 / month', sale: '' });
  assert.equal(detectRates('Office for lease 1,400/sqm, CUSA 220/sqm').lease, '₱1,400 / sqm');
  assert.equal(detectRates('Benta: 4.5M').sale, '₱4,500,000');
});

test('bedrooms and size', () => {
  assert.equal(detectBedrooms('2BR unit'), '2');
  assert.equal(detectBedrooms('five bedrooms'), '5');
  assert.equal(detectBedrooms('Studio unit for rent'), 'Studio');
  assert.equal(detectSize('Lot area: 1,001 sqm\nFloor area 650 sqm'), '650 sqm');
  assert.equal(detectSize('Lot area: 1,001 sqm\nFloor area 650 sqm', true), '1,001 sqm');
  assert.equal(detectSize('Agricultural lot 2.5 hectares'), '2.5 hectares');
});

test('listing managers use the complete name', () => {
  const pool = managerPool(['Zyra Marie Libiran', 'Zyra Marie Libiran', 'Zyra Libiran', 'cbd zyra libiran', 'Jay Delica', 'Jay Delica', 'Jy Delica']);
  assert.equal(completeManagers('Zyra Libiran', pool), 'Zyra Marie Libiran');
  assert.equal(completeManagers('cbd zyra libiran', pool), 'Zyra Marie Libiran');
  assert.equal(completeManagers('Zyra Marie Libiran; Zyra Libiran', pool), 'Zyra Marie Libiran');
  assert.equal(completeManagers('Jy Delica', pool), 'Jay Delica');
});

test('zip holds every file', () => {
  const z = zipFiles([{ name: 'a.png', bytes: new Uint8Array([1, 2, 3]) }, { name: 'a.png', bytes: new Uint8Array([4]) }]);
  assert.equal(new DataView(z.buffer).getUint32(0, true), 0x04034b50);
  assert.equal(new DataView(z.buffer).getUint16(z.length - 12, true), 2);
});
