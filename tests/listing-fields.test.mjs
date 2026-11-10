import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { detectProjectName } from '../lib/property-project.ts';
import { extractParkingSlots } from '../lib/parking.ts';
import { expandAreaLabels } from '../lib/property-area-labels.ts';
import { furnishingChoices, residentialFilters, moneyValue, frequentManagers } from '../lib/listing-fields.ts';

test('category-specific controls exclude irrelevant furnishing and bedroom filters', () => {
  assert.deepEqual(furnishingChoices('Lot Only'), []);
  assert.deepEqual(furnishingChoices('Island'), []);
  assert.equal(residentialFilters('Lot Only'), false);
  assert.equal(residentialFilters('Office Space'), false);
  assert.equal(furnishingChoices('Residential Condominium').includes('Fully fitted'), false);
  assert.equal(furnishingChoices('Office Space').includes('Fully furnished'), false);
});
test('manager suggestions include custom names, deduplicate and prioritize frequent usage', () => {
  assert.deepEqual(frequentManagers([{ manager: 'Nicole' }, { manager: ' nicole ' }, { manager: 'Jane' }], ['Alex', 'Nicole']), ['Nicole', 'Alex', 'Jane']);
});
test('currency suffixes preserve actual property prices', () => {
  assert.equal(moneyValue('₱27.5M NET'), 27500000);
  assert.equal(moneyValue('PHP 80k/month'), 80000);
  assert.equal(moneyValue('₱27,000,000'), 27000000);
});

const source = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const ast = ts.createSourceFile('page.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = new Set(['extractionLabels', 'propertyCategories', 'normalizeExtractionLabel', 'cleanExtractedValue', 'extractLabeledValues', 'pickExtracted', 'explicitMatch', 'organizeProperty']);
const helpers = ast.statements.filter((statement) => names.has(statement.name?.text) || (ts.isVariableStatement(statement) && statement.declarationList.declarations.some((d) => names.has(d.name.getText(ast)))))
  .map((statement) => statement.getText(ast)).join('\n');
const extract = vm.runInNewContext(ts.transpileModule(helpers + '\n;organizeProperty;', { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, { detectProjectName, extractParkingSlots, expandAreaLabels });
test('extracts pasted bold labels, room counts, project and full price suffix', () => {
  const draft = extract('FOR SALE | 2BR CONDOMINIUM — ADMIRAL BAYSUITES, MANILA\n𝗙𝗹𝗼𝗼𝗿 𝗔𝗿𝗲𝗮: 96.5 sqm\nPrice: ₱27.5M\nBedrooms: 2\nBathrooms: 2\nParking: 1\nFully furnished');
  assert.equal(draft.projectName, 'Admiral Baysuites');
  assert.equal(draft.area, '96.5 sqm');
  assert.equal(draft.priceLabel, '₱27.5M');
  assert.equal(draft.parking, '1');
  assert.equal(draft.beds, '2');
});
test('industrial lots are land, and negative facts are not converted to yes', () => {
  const draft = extract('FOR SALE | INDUSTRIAL LOT — MAGALLANES VILLAGE\nLot area: 400 sqm\nFlood-free: No\nFood use allowed: No');
  assert.equal(draft.category, 'Lot Only');
  assert.equal(draft.furnishing, 'Not applicable');
  assert.equal(draft.floodFree, 'false');
  assert.equal(draft.foodUseAllowed, 'false');
});
test('manual project names override automatic detection', () => {
  assert.equal(detectProjectName({ title: 'Park West', location: 'BGC', projectName: 'Corrected Project' }), 'Corrected Project');
});
