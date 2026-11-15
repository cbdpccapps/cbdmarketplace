const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const code=buildSync({stdin:{contents:"export * from './lib/card-title'; export * from './lib/location-filter'; export * from './lib/property-post-template';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'cjs'}).outputFiles[0].text;
const m={exports:{}};new Function('module','exports',code)(m,m.exports);const api=m.exports;
test('new card title order and district filters',()=>{
 assert.equal(api.propertyCardTitle({title:'Studio',type:'Condominium',beds:0,location:'Makati',transaction:'For Lease'}),'FOR LEASE | STUDIO | MAKATI');
 assert.equal(api.propertyCardTitle({title:'2BR One Maridien',projectName:'One Maridien',type:'Condominium',beds:2,location:'BGC',transaction:'For Lease'}),'FOR LEASE | ONE MARIDIEN | 2 BEDROOM | BGC');
 for(const location of ['Salcedo Village','Legaspi Village','Dasmariñas Village'])assert.equal(api.matchesLocationFilter({location},'Makati'),true,location);
});
test('reader preview has one rental rate and retains CUSA',()=>{
 const raw='FOR LEASE | OFFICE – SM AURA TOWER, BGC\nBuilding: SM Aura Tower\nGross Leasable Area: 319.58 sqm\nRental Rate: ₱1,200/sqm/month\nCUSA: ₱200/sqm/month';
 const result=api.propertyPostTemplate({title:raw.split('\n')[0],transaction:'For Lease',type:'Office Space',location:'BGC',area:'319.58',priceLabel:'₱1,200/sqm/month'},'For Lease',raw).normalize('NFKC');
 assert.equal((result.match(/1,200/g)||[]).length,1,result);
 assert.match(result,/CUSA: ₱200\/sqm\/month/);
});
