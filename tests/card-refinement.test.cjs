const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const code=buildSync({stdin:{contents:"export * from './lib/card-title'; export * from './lib/card-location'; export * from './lib/inventory-range';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'cjs'}).outputFiles[0].text;
const m={exports:{}};new Function('module','exports',code)(m,m.exports);const api=m.exports;
test('description pasted into title is not repeated in cards',()=>{
 const title=api.propertyCardTitle({title:'3-UNIT MULTI-LEVEL RESIDENTIAL PROPERTY – ARARO STREET, MAKATI CITY | 2 Ensuite Bedrooms; Clean Title; Agent Name',type:'Residential Property',location:'Makati City'});
 assert.match(title,/3-UNIT/);assert.doesNotMatch(title,/Ensuite|Clean Title|Agent Name/);
 assert.ok(api.propertyCardTitle({title:'description '.repeat(80),type:'House',location:'Makati'}).length<100);
});
test('sliders allow small ranges despite outliers and return rounded numbers',()=>{
 assert.ok(api.sliderAmount(100,1000000000,true)<100000);
 for(const value of [100,350,600,900]){assert.equal(api.sliderAmount(value,26000)%5,0);assert.equal(api.sliderAmount(value,1e9,true)%1000,0);}
 assert.equal(api.sliderAmount(1000,26000),26000);
});
test('sale and lease prices stay separate and per-sqm totals are not multiplied twice',()=>{
 const p={transaction:'For Sale',price:15000000,priceLabel:'15000000',rawText:'For Sale / Lease\nRental rate: ₱80,000/month'};
 assert.deepEqual(api.inventoryPrices(p,'For Lease'),[80000]);assert.deepEqual(api.inventoryPrices(p,'For Sale'),[15000000]);
 assert.deepEqual(api.inventoryPrices({transaction:'For Lease',priceLabel:'₱1000/sqm/month',area:100},'For Lease'),[100000]);
});

test('card titles separate bedroom, type, project, location and specifications',()=>{
 const title=api.propertyCardTitle({title:'FOR SALE | East Gallery Place',type:'Condominium Unit',projectName:'East Gallery Place',location:'East Gallery Place, BGC, Taguig',beds:3,area:207,furnishing:'Fully furnished',floorLevel:'43rd Floor',parking:2});
 assert.equal(title,'3-Bedroom | Condominium Unit | East Gallery Place | BGC | 207 sqm | Fully furnished | 43rd Floor | 2 Parking');
});


test('card locations omit streets, repeat project names and regional suffixes',()=>{
 const cases=[
  [{projectName:'One Serendra',location:'One Serendra, 11th Avenue, Bonifacio Global City, Taguig, Metro Manila'},'BGC'],
  [{projectName:'One Antonio Residences',location:'One Antonio Residences, 2 Sacred Heart Street, San Antonio, Makati City'},'Makati'],
  [{location:'123 Makati Avenue, Manila'},'Manila'],
  [{location:'123 Main Street, Quezon City, Metro Manila'},'Quezon City'],
  [{location:'Park District, Metro Manila'},'Park District'],
  [{location:'Not provided',title:'FOR SALE | Lot'},''],
  [{location:'Not provided',title:'Office in BGC'},'BGC'],
 ];
 for(const [property,expected] of cases)assert.equal(api.shortCardLocation(property),expected);
});

test('titles retain project and main location without changing stored full addresses',()=>{
 for(const [project,location,city] of [
  ['One Serendra','One Serendra, 11th Avenue, Bonifacio Global City, Taguig','BGC'],
  ['One Antonio Residences','One Antonio Residences, 2 Sacred Heart Street, San Antonio, Makati City','Makati']
 ]){
  const property=Object.freeze({title:'FOR SALE | 2BR Condo',type:'Condominium Unit',projectName:project,location,beds:2,area:80});
  const title=api.propertyCardTitle(property);
  assert.ok(title.includes(project+' | '+city));
  assert.doesNotMatch(title,/Avenue|Street|San Antonio|Taguig/);
  assert.equal(property.location,location);
 }
});

test('repeated sizes and bedroom descriptions from imported titles appear once',()=>{
 const title=api.propertyCardTitle({title:'152 SQM 152 SQM COMMERCIAL SPACE',type:'Commercial Space',location:'Pasay',area:152});
 assert.equal((title.match(/152 sqm/gi)||[]).length,1);
 const condo=api.propertyCardTitle({title:'2-BEDROOM CONDO',type:'2-BEDROOM CONDO',beds:2,projectName:'Sapphire Building',location:'BGC',area:42});
 assert.equal((condo.match(/2-bedroom/gi)||[]).length,1);
 const building=api.propertyCardTitle({title:'1,848.86 SQM 1,848.86 SQM 3-STOREY COMMERCIAL BUILDING',type:'Commercial Building',location:'Manila',area:1848.86});
 assert.equal((building.match(/1,848.86 sqm/gi)||[]).length,1);
 assert.doesNotMatch(api.propertyCardTitle({title:'Lot',furnishing:'Not applicable'}),/Not applicable/i);
});
