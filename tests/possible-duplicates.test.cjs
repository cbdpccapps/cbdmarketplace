const {test}=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const code=buildSync({entryPoints:['lib/possible-duplicates.ts'],bundle:true,write:false,platform:'node',format:'cjs'}).outputFiles[0].text,m={exports:{}};new Function('module','exports',code)(m,m.exports);const {possibleDuplicates,mergeManagers}=m.exports;
test('advisory matching requires multiple signals and rejects conflicting unit sizes',()=>{const a={id:1,projectName:'Park West',area:100,price:150000,beds:2};assert.equal(possibleDuplicates(a,[{...a,id:2}]).length,1);assert.equal(possibleDuplicates(a,[{id:2,projectName:'Park West',price:150000}]).length,0);assert.equal(possibleDuplicates(a,[{...a,id:2,area:200}]).length,0);assert.equal(possibleDuplicates(a,[{...a,id:2,beds:3}]).length,0);assert.equal(possibleDuplicates(a,[a]).length,0);assert.equal(possibleDuplicates({},[{}]).length,0);});
test('manager merge preserves distinct managers without repeating names',()=>{assert.equal(mergeManagers('Jasper; Mae','mae; Nichole'),'Jasper; mae; Nichole');});

test('cached raw text comparisons update after edits',()=>{
 const raw='spacious corner residence balcony living dining kitchen foyer study storage ensuite windows garden terrace elevator parking furnished bedrooms bathrooms laundry available';
 const a={id:1,rawText:raw,projectName:'Park West'},b={id:2,rawText:raw,projectName:'Park West'};
 assert.equal(possibleDuplicates(a,[b]).length,1);
 b.rawText='Completely unrelated';assert.equal(possibleDuplicates(a,[b]).length,0);
});
