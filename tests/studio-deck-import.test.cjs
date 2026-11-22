// Optional integration tests against the user's source decks; no PDFs enter the repository.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const root=process.env.CBD_DECK_ROOT;
test('source decks retain inventory totals, rates, warnings and report pagination',{skip:!root,timeout:240000},async()=>{
 const canvas=require('@napi-rs/canvas');
 const pdf=await import('pdfjs-dist/legacy/build/pdf.mjs');
 const source=fs.readFileSync('public/cbd-studio/studio.js','utf8');
 const ast=ts.createSourceFile('studio.js',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
 const code=ast.statements.filter(s=>ts.isFunctionDeclaration(s)||ts.isVariableStatement(s)).map(s=>s.getText(ast)).join('\n').replace(/const toast\b/,'let toast').replace(/const toPreview\b/,'let toPreview');
 const ctx={window:{},document:{createElement:tag=>{assert.equal(tag,'canvas');return canvas.createCanvas(1,1)}},console,URL,Date,setTimeout,clearTimeout,Uint8Array,pdf};
 const api=vm.runInNewContext(code+';pdfLib=async()=>pdf;rebuild=()=>{};refresh=()=>{};toast=()=>{};toPreview=()=>{};({readDeck,parseDecks,pdfToReport,DECK_DOCS})',ctx);
 const read=async relative=>{const file=path.join(root,relative),buf=fs.readFileSync(file);return api.readDeck({name:path.basename(file),lastModified:fs.statSync(file).mtimeMs,arrayBuffer:async()=>buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)})};
 try {
  for(const fixture of [
   {name:'CDT',files:['2026-11/CDT Availability Deck New - Low Zone _compressed.pdf'],count:11,total:23064.32,unit:'Whole floor',floor:'19th floor',size:2060.05,rates:[650,750]},
   {name:'Eastfield',files:['2026-09/Eastfield Center September(1).pdf','2026-09/EASTFIELD CENTER_1..pdf','2026-09/Eastfield_Center_Availability_Sept2026.pdf'],count:13,total:15394.99,unit:'608',floor:'6th floor',size:350.02,rates:[1500,600,700]}
  ]) {
   const decks=[];for(const file of fixture.files)decks.push(await read(file));
   const d=await api.parseDecks(decks);
   assert.equal(d.units.length,fixture.count,fixture.name+' unit count');
   assert.equal(Math.round(d.units.reduce((s,u)=>s+u.sqm,0)*100)/100,fixture.total,fixture.name+' area');
   assert.equal(d.units.find(u=>u.floor===fixture.floor&&u.unit===fixture.unit)?.sqm,fixture.size);
   assert.ok(d.warnings.some(x=>x.includes(fixture.unit==='608'?'608':'19th')));
   api.pdfToReport.decks=decks;await api.pdfToReport.reparse(0);
   const pages=api.pdfToReport.pages();assert.equal(pages.length,11,fixture.name+' report pages');
   for(const rate of fixture.rates)assert.ok(pages[0].html.includes(rate.toLocaleString('en-US')),fixture.name+' cover rate '+rate);
   console.log(JSON.stringify({fixture:fixture.name,units:d.units.length,total:fixture.total,pages:pages.length,photos:api.pdfToReport.deck.pool.length,plans:api.pdfToReport.deck.plans.length,warnings:d.warnings}));
  }
 } finally {for(const doc of api.DECK_DOCS)await doc.destroy?.();}
});
