const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const source=fs.readFileSync('public/cbd-studio/studio.js','utf8');
const ast=ts.createSourceFile('studio.js',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const code=ast.statements.filter(s=>ts.isVariableStatement(s)&&s.declarationList.declarations.some(d=>['LP','LP_VARIANTS'].includes(d.name.getText(ast)))).map(s=>s.getText(ast)).join('\n');
const variants=vm.runInNewContext(code+';LP_VARIANTS',{lines:s=>String(s||'').split('\n').filter(Boolean),esc:s=>String(s),currencyText:s=>String(s).replace(/\$/g,'₱'),phd:s=>s,shortArea:s=>s,tx:s=>s,kit:()=>'',ic:()=>'',LOGO_N:'logo',LOGO_W:'logo'});
test('poster price uses centered container and three secondary photos precede glass panel',()=>{
 const s={hero:[{src:'main.jpg'}],tiles:[1,2,3].map(n=>({src:`tile-${n}.jpg`,label:`Photo ${n}`})),price:'₱50,000/month',project:'Test Project',area:'Makati',config:'Studio',transaction:'For Lease',chips:'35 sqm',showLogo:false};
 for(const height of [1080,1350]){
  const first=variants[0].fn(s,height),second=variants[1].fn(s,height);
  assert.match(first,/class="abs center"[^>]*><div[^>]*>₱50,000\/month<\/div>/);
  assert.ok(second.includes('main.jpg'));
  for(let n=1;n<=3;n++)assert.ok(second.indexOf(`tile-${n}.jpg`)>0&&second.indexOf(`tile-${n}.jpg`)<second.indexOf('class="glass"'));
  assert.equal((second.match(/class="tile"/g)||[]).length,3);
  assert.equal((variants[1].fn({...s,tiles:[...s.tiles,{src:'tile-4.jpg'}]},height).match(/class="tile"/g)||[]).length,3);
  assert.doesNotMatch(variants[1].fn({...s,tiles:[]},height),/class="tile"/);
 }
 assert.match(fs.readFileSync('public/cbd-studio/templates.css','utf8'),/\.po \.center\{[^}]*align-items:center/);
});
