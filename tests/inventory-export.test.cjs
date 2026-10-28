const {test}=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild'),{unzipSync,strFromU8}=require('fflate');
const build=buildSync({stdin:{contents:"export * from './lib/inventory-export';export * from './lib/client-copy';export * from './lib/photo-thumbnail';export * from './lib/card-photo';",resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',write:false});
const mod={exports:{}};new Function('module','exports','require',build.outputFiles[0].text)(mod,mod.exports,require);const api=mod.exports;
test('export separates management, never falls back to uploader and excludes private/sample rows',()=>{
 const rows=api.inventoryRows([{id:1,title:'Condo',location:'BGC',manager:'Uploader',exportManager:'',price:500,transaction:'For Sale'},{id:2,title:'Office',location:'BGC',management:true,exportManager:'Uploader',transaction:'For Lease'},{id:3,title:'Hidden',locked:true},{id:4,title:'Demo',sample:true}],'https://example.com');
 assert.equal(rows.length,2);assert.equal(rows[0].manager,'Management Listing');assert.equal(rows[1].manager,'Unassigned');assert.ok(!JSON.stringify(rows).includes('Uploader'));
 const zip=unzipSync(api.inventoryXlsx(rows,'Today'));const sheet=strFromU8(zip['xl/worksheets/sheet1.xml']);assert.match(sheet,/state="frozen"/);assert.match(sheet,/autoFilter/);assert.match(strFromU8(zip['xl/worksheets/_rels/sheet1.xml.rels']),/listing=2/);
});
test('client copies remove manager instructions while keeping known charges',()=>{
 assert.equal(api.clientPrice('₱450,000 / month — confirm dues with manager'),'₱450,000 / month');assert.equal(api.clientPrice('Please ask property manager'),'Price upon request');assert.equal(api.clientPrice('₱1,300/sqm + VAT'),'₱1,300/sqm + VAT');assert.equal(api.clientAvailability('Please confirm'),'');
});
test('card URLs use thumbnail variant; full-size inputs remain unchanged',()=>{
 assert.equal(api.cardPhotoUrl('/api/photos?id=3'),'/api/photos?id=3&size=card');assert.equal(api.cardPhotoUrl('https://example.com/a.jpg'),'https://example.com/a.jpg');assert.equal(api.createCardThumbnail(new Uint8Array([1,2]),'image/jpeg'),null);
});
