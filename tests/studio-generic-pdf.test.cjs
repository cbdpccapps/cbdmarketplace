const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function api(){
 const source=fs.readFileSync('public/cbd-studio/studio.js','utf8');
 const ast=ts.createSourceFile('studio.js',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
 const code=ast.statements.filter(s=>ts.isFunctionDeclaration(s)||ts.isVariableStatement(s)).map(s=>s.getText(ast)).join('\n');
 return vm.runInNewContext(code+';({pdfToReport,kindOfDoc,labelOptions,report,JF})',{window:{},console,URL,Date,setTimeout,clearTimeout});
}
test('report dropdown keeps machine values after labels change',()=>{
 const {labelOptions}=api();
 const option={textContent:'property',get value(){return this.explicit??this.textContent},set value(v){this.explicit=v}};
 labelOptions({options:[option]},{property:'Property report (one unit or property)'});
 assert.equal(option.value,'property');assert.equal(option.textContent,'Property report (one unit or property)');
});
test('single property creates an immediate preview without inventory rows or stale report fields',()=>{
 const {pdfToReport:t,report,kindOfDoc}=api();
 report.state.project='Unrelated previous property'; report.state.phone='private-source-contact';
 t.state.files=['sample.pdf']; t.state.raw='FOR LEASE | 67.10 SQM COMMERCIAL SPACE – SOUTH OF MARKET (SOMA), BGC\nMonthly Rent: #250,000 + VAT &\nCUSA\nLease term: 3 Years';
 t.state.type=kindOfDoc([{pages:[{text:t.state.raw}]}],[]);
 assert.equal(t.state.type,'property');
 const draft=t.genericTool();assert.equal(draft.state.price,'₱250,000 / month');assert.match(draft.state.rates,/VAT.*CUSA/);
 assert.equal(draft.state.phone,'');assert.equal(draft.state.email,'');
 const html=t.pages().map(p=>p.html).join('\n');assert.match(html,/67.10 sqm/);assert.match(html,/250,000/);assert.doesNotMatch(html,/Upload a PDF to start|Unrelated previous property/);
});
test('unclassified and image-only documents offer review instead of asking to upload again',()=>{
 const {pdfToReport:t}=api();t.state.files=['unknown.pdf'];t.state.type='pick';
 assert.match(t.pages()[0].html,/No readable text found/);
 t.state.raw='A building brochure with uncertain details';assert.match(t.pages()[0].html,/PDF read/);
 assert.doesNotMatch(t.pages()[0].html,/Upload a PDF to start/);
});
test('full scanned artwork is excluded from property photo reuse',()=>{
 const {pdfToReport:t}=api();t.state.raw='FOR LEASE\nBuilding: Example Tower\nArea: 100 sqm\nRent: PHP 50000/month';
 t.decks=[{pages:[{scanned:true,images:[{ph:{src:'scan-with-contacts',ar:1}}]}]}];
 assert.equal(t.genericTool('property').state.photos.length,0);
});
test('property report uses pesos and keeps up to 10 readable photos within two pages',()=>{
 const {report,JF}=api();
 Object.assign(report.state,{
  transaction:'FOR SALE',ptype:'House',project:'Ayala Alabang Village',location:'Muntinlupa City',
  price:'USD $250,000,000',rates:'Parking: $5,000 / slot / month',details:'Five bedrooms\nSwimming pool',
  highlights:'Corner lot',terms:'Subject to offer',phone:'0917 109 2960',email:'',plan:[],
  photos:Array.from({length:10},(_,i)=>({src:`photo-${i+1}`,ar:1.5}))
 });
 assert.equal(report.maxPhotos,10);
 const pages=report.pages();
 assert.equal(pages.length,2);
 const html=pages.map(p=>p.html).join('\n');
 assert.match(html,/₱250,000,000/);
 assert.match(html,/₱5,000 \/ slot \/ month/);
 assert.doesNotMatch(html,/\$250,000,000|\$5,000/);
 assert.equal((html.match(/class="r2-photo-grid/g)||[]).length,1);
 assert.match(pages.at(-1).html,/r2-photo-grid n9/);
 assert.equal(JF[0][0].src,'photo-1');
 for(let i=2;i<=10;i++) assert.match(html,new RegExp(`photo-${i}(?:"|\\b)`));
});
