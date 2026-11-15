import test from 'node:test';import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
const code=buildSync({stdin:{contents:"export * from './lib/property-post-template';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'cjs'}).outputFiles[0].text;
const module={exports:{}};new Function('module','exports',code)(module,module.exports);
const {propertyPostTemplate,templateExtractionText}=module.exports;
const raw=`FOR LEASE | OFFICE SPACE INSIDE UPTOWN BGC
Prime office space ideal for BPO, IT, corporate, and expanding business operations.
• Available Floor: 8th Floor
• Available Area: 2,229.4 sqm
• Can be subdivided depending on required space
• Rental Rate: ₱1,300/sqm/month + VAT
• CUSA: ₱189/sqm/month + VAT
• Handover: As-is-where-is condition
• 20-storey building, with lobby at the 4th floor
• 7 passenger elevators + 1 service elevator
• 100% backup power
• VRF air-conditioning system
• Telco Providers: PLDT, Globe, Eastern
• Standard fire sprinkler system
• PEZA Registered
• Year Built: 2015`;
const d={title:raw.split('\n')[0],transaction:'For Lease',type:'Office Space',location:'BGC',area:'2,229.4 sqm',priceLabel:'₱1,300/sqm/month + VAT'};
test('every supplied Uptown office fact survives preview and approval',()=>{
 const post=propertyPostTemplate(d,'For Lease',raw).normalize('NFKC');
 for(const line of raw.split('\n').slice(1))assert.ok(post.includes(line.replace(/^• /,'')),line);
 assert.match(post,/Location: UPTOWN BGC/);assert.match(post,/2,229\.4 SQM OFFICE/);
 const extracted=templateExtractionText(post);
 for(const value of ['2,229.4','₱1,300/sqm/month + VAT','₱189/sqm/month + VAT','4th floor','VRF','2015','PEZA'])assert.ok(extracted.includes(value),value);
 assert.ok(!extracted.includes('0917 109 2960'));assert.ok(!post.includes('premium'));
});
test('unrecognized facts are retained and private details are excluded',()=>{
 const post=propertyPostTemplate({...d,transaction:'For Sale'},'For Sale','FOR SALE | OFFICE\n• Custom fit-out warranty: 4 years\n• Commission: 3%\n• Owner contact: 09171234567').normalize('NFKC');
 assert.ok(post.includes('Custom fit-out warranty: 4 years'));assert.ok(!post.includes('3%'));assert.ok(!post.includes('09171234567'));assert.ok(!post.includes('#BGCOfficeForLease'));
});
