import assert from 'node:assert/strict';
import test from 'node:test';
import { detectProjectName, matchesListingScope } from '../lib/property-project.ts';
const property = (title, rawText = '') => ({ title, rawText, location: 'BGC', description: '' });
test('detects condo projects from labeled text and common headline formats', () => {
  for (const [record, expected] of [
    [property('FOR SALE | 1BR CONDO – WEST GALLERY PLACE, BGC'), 'West Gallery Place'],
    [property('Two Serendra · 2BR'), 'Two Serendra'],
    [property('FOR LEASE | PARK TRIANGLE RESIDENCES'), 'Park Triangle Residences'],
    [property('Condominium', '🔹 𝗕𝘂𝗶𝗹𝗱𝗶𝗻𝗴: Two Serendra\nLocation: BGC'), 'Two Serendra'],
    [property('Condominium', 'Project name: Custom Development\nPrice: 100'), 'Custom Development'],
    [property('FOR SALE | 1BR at Infinity Tower'), 'Infinity Tower'],
  ]) assert.equal(detectProjectName(record), expected);
});
test('does not turn generic labels or nearby landmarks into project names', () => {
  assert.equal(detectProjectName(property('FOR SALE | CONDOMINIUM UNIT', 'Building: FOR SALE')), '');
  assert.equal(detectProjectName({ ...property('Condominium'), description: 'Near Park Triangle Residences' }), '');
  assert.equal(detectProjectName(property('Near Infinity Tower')), '');
});
test('management and ownership filters distinguish their respective criteria', () => {
  const own = { owner: 'Me', management: true };
  const other = { owner: 'Other', management: false };
  assert.equal(matchesListingScope(own, 'management', 'Me'), true);
  assert.equal(matchesListingScope(other, 'management', 'Me'), false);
  assert.equal(matchesListingScope(other, 'other-users', 'Me'), true);
  assert.equal(matchesListingScope(own, 'other-users', 'Me'), false);
  assert.equal(matchesListingScope(other, 'non-management', 'Me'), true);
  assert.equal(matchesListingScope(own, 'all', 'Me'), true);
});
