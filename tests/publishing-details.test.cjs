const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const output=buildSync({stdin:{contents:"export * from './lib/listing-one-pager';export * from './lib/listing-rates';export * from './lib/edited-price';export * from './lib/google-photos-import';",resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;
const mod={exports:{}};new Function('module','exports',output)(mod,mod.exports);const api=mod.exports;
test('raw sections retain every feature and sale term without contacts or duplicate numeric loss',()=>{
 const facts=api.onePagerFacts({type:'House and Lot',category:'House and Lot',title:'Home',location:'Makati',beds:2,baths:2,parking:0,rawText:'Property Features:\n• High Ceilings\n• Natural Light\n• Kitchen with Island\n• Service Area\n• Solar Panels\n• Clean Title\nSale Terms:\n• Reason for Selling: Owner Migrating\n• Exclusive Listing\nContact: 09171234567\nCommission: 3%'});
 assert.equal(facts.find(([k])=>k==='Features')[1].split(';').length,6);
 assert.ok(facts.some(([k,v])=>k==='Bathrooms'&&v==='2'));
 assert.match(JSON.stringify(facts),/Owner Migrating/);assert.doesNotMatch(JSON.stringify(facts),/09171234567|Commission/);
 const pdf=Buffer.from(api.singlePagePdf(new Uint8Array([1,2]),2,2)).toString();assert.doesNotMatch(pdf,/\/Annots|\/URI/);
});
test('office raw bullets remain available without template headings',()=>{
 const facts=api.onePagerFacts({type:'Office',category:'Office',title:'Office',location:'BGC',rawText:'• 7 passenger elevators + 1 service elevator\n• 100% backup power\n• PEZA Registered\n• Year Built: 2015\n• Telco Providers: PLDT, Globe, Eastern',parking:0});
 for(const term of ['7 passenger','100% backup','PEZA','2015','PLDT'])assert.ok(JSON.stringify(facts).includes(term));
});
test('edited primary rate wins over old raw text; opposite transaction keeps its own quote',()=>{
 const p={transaction:'For Sale',title:'FOR SALE / LEASE',price:60000000,priceLabel:'₱60,000,000 NET',rawText:'Selling price: ₱55,000,000 NET\nRental rate: ₱180,000/month'};
 const rates=api.listingRates(p);assert.match(rates[0].label,/60,000,000/);assert.match(rates[1].label,/180,000/);
 assert.deepEqual(api.editedPrice({price:'55000000',priceLabel:'₱55M NET'},'price','60000000'),{price:'60000000',priceLabel:'₱60,000,000 NET'});
 assert.equal(api.editedPrice({price:'',priceLabel:''},'priceLabel','₱1,300/sqm/month + VAT').price,'1300');
 assert.equal(api.editedPrice({price:'1300',priceLabel:'₱1,300/sqm/month + VAT'},'price','1500').priceLabel,'₱1,500/sqm/month + VAT');
});
test('Google Photos extraction excludes avatars and deduplicates sizes',()=>{
 const result=api.googlePhotosImages('https://lh3.googleusercontent.com/pw/ABC=w100 https://lh3.googleusercontent.com/pw/ABC=w500 https://lh3.googleusercontent.com/a/avatar https://lh3.googleusercontent.com/pw/DEF');
 assert.equal(result.images.length,2);assert.ok(result.images.every(x=>x.endsWith('=w2048-h2048-no')));
 assert.equal(api.isGooglePhotosLink('https://photos.google.com.evil.test/share/x'),false);
 assert.equal(api.isGooglePhotosLink('https://photos.app.goo.gl/FU4zJ5GFpC3ePcfC8'),true);
});
test('Google Photos rejects off-domain redirects and reports empty albums',async()=>{
 await assert.rejects(()=>api.importGooglePhotos('https://photos.app.goo.gl/test',async()=>new Response(null,{status:302,headers:{location:'http://127.0.0.1'}})),/public Google Photos/);
 await assert.rejects(()=>api.importGooglePhotos('https://photos.google.com/share/test',async()=>new Response('<html>Sign in</html>')),/No accessible album/);
});

test('highlights are excluded while unit specifications and following terms remain',()=>{
 const facts=api.onePagerFacts({title:'Test unit',location:'BGC',type:'Condominium Unit',rawText:'Unit Details:\n• Kitchen with island\nProperty Highlights:\n• Premium kitchen investment opportunity\nSale Terms:\n• Exclusive Listing'});
 assert.ok(JSON.stringify(facts).includes('Kitchen with island'));
 assert.ok(JSON.stringify(facts).includes('Exclusive Listing'));
 assert.doesNotMatch(JSON.stringify(facts),/Premium kitchen|Highlights/);
});

test('alternate feature headings and unsectioned house specifications are retained',()=>{
 const f=api.onePagerFacts({title:'Home',type:'House and Lot',location:'Makati',rawText:'Unit / Property Features:\n• Swimming pool\n• Landscaped garden\n• Spacious den\nProperty Highlights:\n• Best investment in the city\nSale Terms:\n• Clean title'});
 const text=JSON.stringify(f);for(const term of ['Swimming pool','Landscaped garden','Spacious den','Clean title'])assert.ok(text.includes(term));assert.doesNotMatch(text,/Best investment/);
});

test('PDF highlights main amount and preserves qualifier, CUSA, VAT and taxes',()=>{
 const p=api.onePagerPricing({transaction:'For Lease',priceLabel:'₱1,300/sqm/month + VAT',area:100,rawText:'For Lease\nCUSA: ₱189/sqm/month + VAT\nTaxes: for lessee account\nCommission: 3%'});
 assert.equal(p.amount,'₱130,000');assert.match(p.notes.join(' '),/VAT/);assert.match(p.notes.join(' '),/189/);assert.match(p.notes.join(' '),/lessee account/);assert.doesNotMatch(p.notes.join(' '),/Commission/);
 const sale=api.onePagerPricing({transaction:'For Sale',priceLabel:'₱58,000,000 Gross'});assert.equal(sale.amount,'₱58,000,000');assert.match(sale.notes.join(' '),/Gross/);
});

test('SM Aura PDF distinguishes basic rent from 12/7 and 24/7 estimated monthly costs',()=>{
 const rawText='Semi-Fitted Rate: ₱1,200/sqm/month\nMonthly Basic Rent: ₱383,496\nCAMC: ₱200/sqm/month\nMonthly CAMC: ₱63,916\nParking Rental: ₱5,000/slot/month\nAir-Conditioning Charges\nRegular Operations (12/7): ₱130/sqm/month\n24/7 Operations: ₱200/sqm/month\n\nEstimated Monthly Cost\nRegular Operations: ₱488,957.40\n24/7 Operations: ₱511,328\n\nEstimated totals include basic rent, CAMC, and the applicable A/C charge. Excludes VAT, parking, electricity, and other applicable charges.\nCurrent Listing Indicates Lease Through December 2026\nPublished Rental Rate Is Negotiable';
 const p={transaction:'For Lease',area:319.58,price:383496,priceLabel:'₱383,496 + VAT + CUSA',rawText};
 const result=api.onePagerPricing(p),notes=result.notes.join('\n');
 assert.equal(result.amount,'₱488,957.40');
 for(const text of ['12/7','₱511,328','₱383,496','₱1,200/sqm/month','₱63,916','₱41,545.40','₱130/sqm','₱200/sqm','₱5,000/slot/month','Excludes VAT','December 2026','unconfirmed'])assert.ok(notes.includes(text),text);
 assert.equal(383496+63916+Math.round(319.58*130*100)/100,488957.4);
 assert.equal(383496+63916+63916,511328);
 assert.equal(api.onePagerPricing({...p,price:400000,priceLabel:'₱400,000/month'}).amount,'₱400,000');
 assert.notEqual(api.onePagerPricing({...p,transaction:'For Sale'}).amount,'₱488,957.40');
});
