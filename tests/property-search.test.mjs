import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import ts from 'typescript';
import { buildSync } from 'esbuild';
const bundled = buildSync({stdin:{contents:"export * from './lib/search-query'; export * from './lib/inventory-range'; export * from './lib/listing-availability';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'cjs'}).outputFiles[0].text;
const dependencies={exports:{}};
new Function('module','exports',bundled)(dependencies,dependencies.exports);

// Exercise the actual shared Home/Marketplace helpers without mounting the app.
const source = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
const ast = ts.createSourceFile('page.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const names = new Set(['recordTime', 'newestFirst', 'propertySearchStopWords', 'writtenSearchNumbers',
  'normalizePropertySearch', 'propertySearchEditDistance', 'propertySearchTokenMatches',
  'propertySearchTokenQuality', 'numericMatches', 'propertyBedroomCount', 'propertyBathroomCount',
  'searchScoreCache', 'searchDocumentCache', 'buildPropertySearchDocument', 'calculatePropertySearchScore', 'propertySearchIntent', 'propertySearchCategory', 'splitPropertySearchResults', 'propertySearchDocument', 'propertySearchScore', 'propertyMatchesSearch', 'sortPropertiesBySearchRelevance']);
const helpers = ast.statements.filter((statement) =>
  names.has(statement.name?.text) || (ts.isVariableStatement(statement) &&
    statement.declarationList.declarations.some((declaration) => names.has(declaration.name.getText(ast)))))
  .map((statement) => statement.getText(ast)).join('\n');
const { matches, rank, split } = vm.runInNewContext(ts.transpileModule(helpers +
  '\n;({ matches: propertyMatchesSearch, rank: sortPropertiesBySearchRelevance, split: splitPropertySearchResults });',
  { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, dependencies.exports);

const infinity = { id: 1, title: 'FOR LEASE | Infinity Tower', location: 'Bonifacio Global City',
  category: 'Residential Condominium', type: 'Condominium', beds: 2, baths: 1,
  description: 'Fully furnished', rawText: '', date: '2026-01-01' };
const unrelated = { ...infinity, id: 2, title: '4-bedroom luxury house', location: 'Parañaque',
  category: 'House and Lot', type: 'House', beds: 4,
  description: 'A home with a garden in the city. I recommend it.', date: '2026-09-23' };

test('Claude handoff search queries apply budgets, bedrooms, aliases and Filipino categories',()=>{
 const condo={...infinity,title:'Condo',location:'Salcedo Village',price:45000,priceLabel:'₱45,000/month',beds:3};
 assert.equal(matches(condo,'condo makati under 50k'),true);
 assert.equal(matches({...condo,price:60000,priceLabel:'₱60,000/month'},'condo makati under 50k'),false);
 assert.equal(matches(condo,'3+ br makati'),true);
 assert.equal(matches({...condo,beds:2},'3+ br makati'),false);
 assert.equal(matches(infinity,'taguig'),true);
 const office={...condo,type:'Office Space',category:'Office Space',price:2500000,priceLabel:'₱2,500,000/month'};
 assert.equal(matches(office,'office under 3m'),true);
 assert.equal(matches({...office,price:4000000,priceLabel:'₱4,000,000/month'},'office under 3m'),false);
 const house={...unrelated,type:'House and Lot'};
 assert.equal(matches(house,'bahay at lupa'),true);
 const lot={...house,type:'Commercial Lot',category:'Lot Only'};
 assert.equal(matches(lot,'lot'),true);
 assert.equal(matches(house,'lot'),false);
});

test('listing-number search matches the exact ID, not sizes or incidental text', () => {
  const listing = { ...infinity, id: 515 };
  const incidental = { ...unrelated, id: 1515, title: '515 sqm office', description: 'Near listing #515' };
  for (const query of ['#515', ' # 515 ', 'listing 515', 'Listing #515', 'listing number 515', 'listing no. 515']) {
    assert.equal(matches(listing, query), true, query);
    assert.equal(matches(incidental, query), false, query);
    assert.deepEqual(Array.from(split([incidental, listing], query).matches, p => p.id), [515]);
    assert.equal(split([incidental, listing], query).suggestions.length, 0);
  }
  assert.equal(split([listing, incidental], '#999').matches.length, 0);
  assert.equal(split([listing, incidental], '#999').suggestions.length, 0);
});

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


const commercial = {...infinity,id:10,title:'Commercial space BGC',category:'Commercial',type:'Retail Space'};
const office = {...commercial,id:11,title:'Office space BGC',category:'Office Space',type:'Office Space',description:'Commercial space for office use'};
test('explicit commercial and office intent never mix direct results',()=>{
 assert.equal(matches(commercial,'commercial space bgc'),true);
 assert.equal(matches(office,'commercial space bgc'),false);
 assert.equal(matches(commercial,'office space bgc'),false);
 assert.equal(matches(office,'office bgc'),true);
 const results=split([commercial,office],'commercial space bgc');
 assert.deepEqual(Array.from(results.matches,p=>p.id),[10]);
 assert.deepEqual(Array.from(results.suggestions,p=>p.id),[11]);
});
test('related suggestions preserve other terms and only appear for scarce results',()=>{
 assert.equal(split([office],'commercial space bgc').suggestions.length,1);
 assert.equal(split([{...office,location:'Makati',title:'Office Makati'}],'commercial space bgc').suggestions.length,0);
 assert.equal(split([office],'commercial space bgc infinity').suggestions.length,0);
 assert.equal(split([office],'').suggestions.length,0);
 const enough=Array.from({length:5},(_,i)=>({...commercial,id:100+i}));
 assert.equal(split([...enough,office],'commercial space bgc').suggestions.length,0);
});
test('property types stay distinct even when descriptions mention alternate uses',()=>{
 assert.equal(matches({...office,type:'Office Space',category:'Commercial'},'commercial space bgc'),false);
 assert.equal(matches({...commercial,type:'Commercial Lot',category:'Lot Only'},'commercial space bgc'),false);
 assert.equal(matches({...commercial,type:'Commercial Lot',category:'Lot Only'},'commercial lot bgc'),true);
});

test('edited listing objects refresh the search cache',()=>{
 const original={...infinity,title:'Park West',rawText:''};
 assert.equal(matches(original,'infinity'),false);
 const edited={...original,title:'Infinity Tower'};
 assert.equal(matches(edited,'infinity'),true);
 assert.equal(matches(original,'infinity'),false);
});

