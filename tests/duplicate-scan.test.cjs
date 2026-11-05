const {test}=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const out=buildSync({entryPoints:['lib/duplicate-scan.ts'],bundle:true,write:false,platform:'node',format:'cjs'}),m={exports:{}};new Function('module','exports',out.outputFiles[0].text)(m,m.exports);
const {scanDuplicatePairs,matchesForListing,duplicatePairKey,publishedDuplicateRecords}=m.exports;
test('inventory and badges use all pairs, including more than eight matches',async()=>{
 const records=Array.from({length:15},(_,i)=>({id:i+1,projectName:'Park West',area:100,price:150000,beds:2}));let pairs=[];
 await scanDuplicatePairs(records,async()=>null,p=>pairs=p,()=>false);
 assert.equal(pairs.length,105);assert.equal(matchesForListing(records[0],pairs).length,14);
 for(const record of records)for(const match of matchesForListing(record,pairs))assert(pairs.some(p=>duplicatePairKey(p.source.id,p.match.record.id)===duplicatePairKey(record.id,match.record.id)));
 assert.equal(duplicatePairKey(2,1),duplicatePairKey(1,2));
});
test('photo-only matches share results in both directions and exclude non-published records',async()=>{
 const records=publishedDuplicateRecords([{id:1,area:100,image:'a'},{id:2,area:100,image:'b'},{id:3,area:100,image:'c',sample:true},{id:4,area:100,image:'d',source:'external'}]);let pairs=[];
 await scanDuplicatePairs(records,async()=>Array(64).fill(1),p=>pairs=p,()=>false);
 assert.equal(pairs.length,1);assert.equal(matchesForListing(records[0],pairs)[0].record.id,2);assert.equal(matchesForListing(records[1],pairs)[0].record.id,1);
});
