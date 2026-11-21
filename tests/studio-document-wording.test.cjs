const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const source=fs.readFileSync('public/cbd-studio/studio.js','utf8');
const ast=ts.createSourceFile('studio.js',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const code=ast.statements.filter(s=>ts.isFunctionDeclaration(s)||ts.isVariableStatement(s)).map(s=>s.getText(ast)).join('\n');
const api=vm.runInNewContext(code+';({professionalDetail,documentDetailGroups})',{window:{},document:{},console,URL,Date,setTimeout,clearTimeout});
test('professional wording retains figures, qualifications and storage restrictions',()=>{
 assert.equal(api.professionalDetail('(Main road)'),'Located along the main road');
 assert.equal(api.professionalDetail('Ideal for storage only'),'Suitable for storage use only');
 assert.equal(api.professionalDetail('Updated docs'),'Property documentation: updated');
 for(const line of ['₱500,000 / month + VAT','1,040 sqm','Availability subject to confirmation','Not suitable for storage','Documents subject to verification'])assert.equal(api.professionalDetail(line),line);
});
test('warehouse details keep full address, separate documentation and remove duplicates',()=>{
 const details=['(Main road)','Ideal for storage only','@ 2235 Abad Santos Ave, Tondo, Manila','Updated docs','Updated docs'].map(api.professionalDetail);
 const groups=JSON.parse(JSON.stringify(api.documentDetailGroups({location:'Manila',details})));
 assert.ok(groups.find(([label,items])=>label==='Location and access'&&items.includes('Address: 2235 Abad Santos Ave, Tondo, Manila')));
 assert.ok(groups.find(([label,items])=>label==='Use restrictions'&&items.includes('Suitable for storage use only')));
 assert.deepEqual(groups.find(([label])=>label==='Documentation'),['Documentation',['Property documentation: updated']]);
});
