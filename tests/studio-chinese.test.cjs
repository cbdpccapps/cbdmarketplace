const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const source=fs.readFileSync('public/cbd-studio/studio.js','utf8');
const ast=ts.createSourceFile('studio.js',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const code=ast.statements.filter(s=>ts.isFunctionDeclaration(s)||ts.isVariableStatement(s)).map(s=>s.getText(ast)).join('\n');
const api=vm.runInNewContext(code+';({readListing,onePager,listPoster,compilation,newItem,chineseLabel,aiPrompt,parseUnits,availability})',{window:{},document:{},console,URL,Date,setTimeout,clearTimeout});
const raw=`出租 | 2房公寓
楼盘：翡翠大厦
地址：BGC，塔吉格
面积：80平方米
户型：2房公寓
租金：50000比索/月
全家具
带阳台，可养宠物
物业费：已包含
租期：1年
预计可用：2026年12月
联系人：王先生 09171234567
微信：private-contact`;
test('Availability groups units by floor and preserves the quoted rate',()=>{
 const raw='Phoenix Appleland\nRetail D 160.65\n3A 381.99\n3B 182.35\n1203 | 182.97 sqm | ₱95,000';
 const parsed=api.parseUnits(raw);assert.equal(parsed.units.length,4);
 assert.equal(Math.round(parsed.units.reduce((sum,u)=>sum+u.area,0)*100)/100,907.96);
 assert.deepEqual(Array.from(new Set(parsed.units.map(u=>u.group))),['RETAIL','3RD FLOOR','12TH FLOOR']);
 api.availability.state.raw=raw;api.availability.parse(raw);const html=api.availability.pages().map(p=>p.html).join('');
 assert.match(html,/907\.96/);assert.match(html,/95,000/);
});
test('Chinese mode preserves Chinese facts and excludes private contacts',()=>{
 const o=api.readListing(raw,false,true)[0];
 assert.equal(o.project,'翡翠大厦');assert.match(o.location,/塔吉格/);
 assert.match(o.price,/50,000/);assert.match(o.size,/80/);
 assert.match(o.details.join(' '),/带阳台[,，]可养宠物/);
 assert.match(o.otherRates.join(' '),/物业费/);assert.equal(o.avail,'2026年12月');
 assert.doesNotMatch(JSON.stringify(o),/王先生|09171234567|private-contact/);
 const p=api.onePager;p.state.chinese=true;p.parse(raw);
 assert.match(p.pages()[0].html,/翡翠大厦/);assert.match(p.pages()[0].html,/带阳台/);
 const poster=api.listPoster;poster.state.chinese=true;poster.parse(raw);
 assert.match(poster.state.chips,/全家具/);assert.match(poster.pages()[0].html,/翡翠大厦/);
});
test('English mode is unchanged and Chinese compilation retains separate listings',()=>{
 assert.deepEqual(api.readListing(raw),api.readListing(raw,false,false));
 const c=api.compilation;c.state.chinese=true;
 c.state.items=[Object.assign(api.newItem(),{raw}),Object.assign(api.newItem(),{raw:raw.replace('翡翠大厦','海景大厦').replace('50000','65000')})];
 c.fillAll();assert.equal(c.state.items.length,2);assert.equal(c.state.items[0].price,50000);assert.equal(c.state.items[1].price,65000);
 assert.match(c.state.items[0].facts,/物业费/);assert.match(c.state.items[1].building,/海景/);
});
test('Chinese labels, traditional input, and assistant instructions keep source language',()=>{
 assert.equal(api.chineseLabel('Price & availability'),'价格与可用日期');
 assert.equal(api.chineseLabel('80 sqm / month'),'80 平方米 /月');
 const o=api.readListing('出租\n項目：海景大樓\n地址：馬尼拉\n面積：80平方米\n租金：5萬比索/月\n全家具',false,true)[0];
 assert.equal(o.project,'海景大樓');assert.match(o.price,/50,000/);
 assert.match(api.aiPrompt('{}',raw,'','',true),/professional Chinese/);
 assert.doesNotMatch(api.aiPrompt('{}',raw,'','',true),/translate everything into professional English/);
});
