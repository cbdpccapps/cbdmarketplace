const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const studio = fs.readFileSync('public/cbd-studio/studio.js', 'utf8');
const card = fs.readFileSync('app/one-pager-button.tsx', 'utf8');
const selected = fs.readFileSync('app/selected-pdf-download.tsx', 'utf8');

test('CBD Studio can load profile-visible Marketplace listings and their photos', () => {
  assert.match(studio, /fetch\('\/api\/listings'/);
  assert.match(studio, /\/api\/photos\?viewListingId=/);
  assert.match(studio, /credentials: 'same-origin'/);
  assert.match(studio, /Use listings from Marketplace/);
  assert.match(studio, /Search #515, project, title or location/);
});

test('Marketplace listing data is mapped to the accurate Studio parser', () => {
  for (const label of ['Listing number', 'Transaction', 'Building / project', 'Property type', 'Location', 'Floor area', 'Parking', 'Availability']) {
    assert.match(studio, new RegExp(`pair\\('${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'`));
  }
  assert.match(studio, /\? 'Selling price' : 'Monthly rent'/);
  assert.match(studio, /out\.push\(heading\)/);
  assert.match(studio, /filter\(l => !\/\^for \(lease\|sale\|rent\)/);
  assert.match(studio, /tool\.state\.items = data\.map/);
  assert.match(studio, /tool\.state\.photos = x\.photos\.slice\(0, 16\)/);
  assert.match(studio, /tool\.addPhotos\(x\.photos\.slice\(0, 7\)\)/);
});

test('single cards and multi-selection open the chosen listings in CBD Studio', () => {
  assert.match(card, /cbd-studio\/index\.html\?listing=\$\{property\.id\}&tool=one/);
  assert.match(selected, /cbd-studio\/index\.html\?listings=\$\{properties\.map\(p=>p\.id\)\.join\(','\)\}/);
  assert.match(studio, /qp\.get\('listings'\) \|\| qp\.get\('listing'\)/);
});
