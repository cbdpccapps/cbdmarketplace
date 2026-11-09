const test=require('node:test'),assert=require('node:assert/strict');
const code=require('esbuild').buildSync({entryPoints:['lib/location-options.ts'],bundle:true,write:false,platform:'node',format:'cjs'}).outputFiles[0].text,m={exports:{}};new Function('module','exports',code)(m,m.exports);const detect=m.exports.listingLocationOptions;
test('distinct explicit location choices appear once',()=>{
 assert.equal(detect({location:'Makati | BGC | makati'}).details,'Makati · BGC');
 assert.equal(detect({location:'Makati / Pasig'}).details,'Makati · Pasig');
 assert.equal(detect({rawText:'Locations: Makati, BGC'}).details,'Makati · BGC');
 assert.equal(detect({rawText:'Location: Makati\nLocation: Pasig'}).details,'Makati · Pasig');
});
test('single addresses and nearby landmarks do not imply multiple locations',()=>{
 assert.equal(detect({location:'123 Ayala Ave, Makati, Metro Manila'}),null);
 assert.equal(detect({rawText:'Location: 123 Ayala Ave, Makati\nNear BGC and Pasay\nContact address: Cebu'}),null);
 assert.equal(detect({location:'Makati | MAKATI'}),null);
 assert.equal(detect({}),null);
});

test('generic multiple addresses still show the indicator and explicit names replace the placeholder',()=>{
 assert.equal(detect({location:'multiple'}).label,'Multiple locations');
 assert.equal(detect({location:'Multiple Locations',rawText:'Locations: Makati, BGC'}).details,'Makati · BGC');
 assert.equal(m.exports.cardAddress({location:'Makati | BGC'}),'Multiple locations — Makati · BGC');
});
