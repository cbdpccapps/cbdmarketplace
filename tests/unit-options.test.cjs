const test=require('node:test'),assert=require('node:assert/strict');
const code=require('esbuild').buildSync({entryPoints:['lib/unit-options.ts'],bundle:true,write:false,platform:'node',format:'cjs'}).outputFiles[0].text;
const m={exports:{}};new Function('module','exports',code)(m,m.exports);const detect=m.exports.listingUnitOptions;
test('bedroom choices and Unicode text',()=>{
 assert.equal(detect({rawText:'1 BR, 2 BR, 3 BR'}).details,'1BR · 2BR · 3BR');
 assert.equal(detect({rawText:'1, 2 and 3 bedrooms'}).details,'1BR · 2BR · 3BR');
 assert.equal(detect({rawText:'Studio / １ＢＲ'}).details,'Studio · 1BR');
 assert.equal(detect({rawText:'2BR\n2 bedrooms\n2 bathrooms'}),null);
});
test('commercial sizes exclude rates, totals and lot area',()=>{
 assert.equal(detect({type:'Office Space',rawText:'Unit A: 100 sqm\nUnit B: 250 sqm\nTotal: 350 sqm\nRate: 1300/sqm\nLot Area: 500 sqm'}).details,'100 sqm · 250 sqm');
 assert.equal(detect({type:'Commercial Space',rawText:'Floor area: 100 sqm\nLot Area: 200 sqm'}),null);
 assert.match(detect({type:'Office Space',rawText:'Can be subdivided depending on required space'}).details,/Subdivisible/);
 assert.equal(detect({type:'House and Lot',rawText:'Floor Area: 100 sqm\nLot Area: 200 sqm'}),null);
});
