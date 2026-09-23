import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

// Exercise the actual shared Home/Marketplace helpers without mounting the app.
const source = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const ast = ts.createSourceFile('page.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = new Set(['recordTime', 'newestFirst', 'propertySearchStopWords', 'writtenSearchNumbers',
  'normalizePropertySearch', 'propertySearchEditDistance', 'propertySearchTokenMatches',
  'propertySearchTokenQuality', 'numericMatches', 'propertyBedroomCount', 'propertyBathroomCount',
  'propertySearchDocument', 'propertySearchScore', 'propertyMatchesSearch', 'sortPropertiesBySearchRelevance']);
const helpers = ast.statements.filter((statement) =>
  names.has(statement.name?.text) || (ts.isVariableStatement(statement) &&
    statement.declarationList.declarations.some((declaration) => names.has(declaration.name.getText(ast)))))
  .map((statement) => statement.getText(ast)).join('\n');
const { matches, rank } = vm.runInNewContext(ts.transpileModule(helpers +
  '\n;({ matches: propertyMatchesSearch, rank: sortPropertiesBySearchRelevance });',
  { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText);

const infinity = { id: 1, title: 'FOR LEASE | Infinity Tower', location: 'Bonifacio Global City',
  category: 'Residential Condominium', type: 'Condominium', beds: 2, baths: 1,
  description: 'Fully furnished', rawText: '', date: '2026-01-01' };
const unrelated = { ...infinity, id: 2, title: '4-bedroom luxury house', location: 'Parañaque',
  category: 'House and Lot', type: 'House', beds: 4,
  description: 'A home with a garden in the city. I recommend it.', date: '2026-09-23' };

test('partial building names, case, punctuation, word order and typos find Infinity Tower', () => {
  for (const query of ['infinity', 'infin', 'INFINITY', 'infinity tower', 'tower infinity',
    'Infinity-Tower', 'infnity', 'infiinty', 'infinity towr', 'infinity tower bgc', '2BR infinity']) {
    assert.equal(matches(infinity, query), true, query);
  }
});
test('short incidental words do not turn unrelated listings into keyword matches', () => {
  for (const query of ['infinity', 'infinity tower', 'infinity tower house', 'zzzzzzzz']) {
    assert.equal(matches(unrelated, query), false, query);
  }
  assert.equal(matches({ ...unrelated, description: 'Infinity pool' }, 'infinity tower'), false);
});
test('names in source text remain searchable, but private notes do not', () => {
  assert.equal(matches({ ...unrelated, rawText: 'Available at Infinity Tower' }, 'infinity'), true);
  assert.equal(matches({ ...unrelated, internalNotes: 'Infinity Tower' }, 'infinity'), false);
});
test('bedroom constraints, location aliases and accented names keep working', () => {
  assert.equal(matches(infinity, '3BR infinity'), false);
  assert.equal(matches(infinity, 'two bedrooms BGC'), true);
  assert.equal(matches(unrelated, 'paranaque'), true);
});
test('building-name matches outrank incidental description matches and empty search stays newest first', () => {
  const incidental = { ...unrelated, description: 'Near Infinity Tower' };
  assert.equal(rank([incidental, infinity], 'tower infiinty')[0].id, infinity.id);
  assert.equal(rank([incidental, infinity], '')[0].id, incidental.id);
  assert.equal(matches(infinity, '   '), true);
});
