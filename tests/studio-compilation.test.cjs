const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const source=fs.readFileSync('public/cbd-studio/studio.js','utf8');
const ast=ts.createSourceFile('studio.js',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const code=ast.statements.filter(s=>ts.isFunctionDeclaration(s)||ts.isVariableStatement(s)).map(s=>s.getText(ast)).join('\n');
const api=vm.runInNewContext(code+';({readListing,compilation,newItem,compMixed,compTitle})',{window:{},document:{},console,URL,Date,setTimeout,clearTimeout});
const condo=`FOR LEASE | CONDO – TEST TOWER, BGC
Building: Test Tower
Location: BGC, Taguig
Floor Area: 80 sqm
Bedrooms: 2
Bathrooms: 2
Rental Rate: ₱50,000/month
Expected Availability: December 2026`;
const house=`FOR LEASE | HOUSE AND LOT – TEST VILLAGE, MAKATI
Location: Makati
Floor Area: 240 sqm
Bedrooms: 4
Bathrooms: 3
Maid's quarters with own toilet and bath
Driver's quarters with own toilet and bath
Rental Rate: ₱150,000/month
Expected Availability: January 2027`;
test('two raw listings produce distinct priced cards and a mixed Homes compilation',()=>{
 const c=api.compilation;
 c.state.items=[Object.assign(api.newItem(c.state.ptype),{raw:condo}),Object.assign(api.newItem(c.state.ptype),{raw:house})];
 c.fillAll();
 assert.equal(c.state.items.length,2);
 assert.equal(c.state.items[0].price,50000);
 assert.equal(c.state.items[1].price,150000);
 assert.equal(c.state.items[1].baths,3);
 assert.match(c.state.items[0].avail,/December 2026/i);
 assert.equal(api.compMixed(c.state.items),'Homes');
 const rendered=c.pages().map(x=>x.html).join('\n');
 assert.match(rendered,/50,000/);assert.match(rendered,/150,000/);assert.doesNotMatch(rendered,/Price on request/);
});
test('bold Facebook labels and expected availability are retained',()=>{
 const raw=condo.replace('FOR LEASE','𝗙𝗢𝗥 𝗟𝗘𝗔𝗦𝗘').replace('Floor Area','𝗙𝗹𝗼𝗼𝗿 𝗔𝗿𝗲𝗮');
 const item=api.readListing(raw)[0];assert.match(item.size,/80/);assert.match(item.avail,/December 2026/i);
});
