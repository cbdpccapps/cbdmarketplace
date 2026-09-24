import assert from 'node:assert/strict';
import test from 'node:test';
import { detectProjectName, matchesListingScope } from '../lib/property-project.ts';
import { projectNames } from '../lib/project-names.js';
const property = (title, rawText = '') => ({ title, rawText, location: 'BGC', description: '' });
test('every reference name is recognized in a listing headline', () => {
  for (const name of projectNames) assert.equal(detectProjectName(property(`FOR SALE | 2BR — ${name.toUpperCase()}, METRO MANILA`)), name, name);
});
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
test('recognizes the reported missing names directly from titles', () => {
  for (const [title, expected] of [
    ['FOR SALE | 2BR CONDOMINIUM — ADMIRAL BAYSUITES, MANILA', 'Admiral Baysuites'],
    ['FOR SALE | 2BR ADMIRAL BAY SUITES', 'Admiral Baysuites'],
    ['FOR SALE | HOUSE AND LOT — MAGALLANES VILLAGE, MAKATI', 'Magallanes Village'],
    ['FOR LEASE | 1BR CONDO PARK WEST BGC', 'Park West'],
    ['FOR SALE | MADISON PARK WEST', 'Madison Park West'],
    ['FOR SALE | THE SUITES AT ONE SERENDRA', 'The Suites at One Serendra'],
    ['FOR SALE | UPTOWN PARKSUITES', 'Uptown Parksuites'],
    ['FOR LEASE | NET CUBE', 'Net Cube'],
    ['FOR SALE | 8 ADRIATICO', '8 Adriatico'],
    ['FOR SALE | CUSTOM VILLAGE', 'Custom Village'],
  ]) assert.equal(detectProjectName(property(title, 'Building: FOR SALE')), expected, title);
});
test('nearby master-list names do not become the project name', () => {
  assert.equal(detectProjectName(property('Condominium near Park West')), '');
  assert.equal(detectProjectName(property('FOR SALE | Admiral Baysuites, near The Admiral Hotel Residences')), 'Admiral Baysuites');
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
