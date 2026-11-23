const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('public/cbd-studio/studio.js', 'utf8');
const loader = source.slice(source.indexOf('const PDFJS_URL'), source.indexOf('function pdfObj'));
function harness() {
  const scripts = [], timers = new Map(); let next = 0;
  const window = {};
  const document = {baseURI:'https://example.test/cbd-studio/index.html',
    createElement:()=>({remove(){this.removed=true;}}), head:{append:s=>scripts.push(s)}};
  const load = vm.runInNewContext(loader+';pdfLib', {window,document,URL,
    setTimeout:f=>{timers.set(++next,f);return next;},clearTimeout:id=>timers.delete(id)});
  return {load,scripts,timers,window};
}
test('PDF reader uses bundled scripts, shares load and resolves worker beside Studio',async()=>{
  const h=harness(), pending=h.load(); assert.equal(h.load(),pending);
  assert.equal(h.scripts[0].src,'vendor/pdfjs/pdf.min.js');
  h.window.pdfjsLib={GlobalWorkerOptions:{}}; h.scripts[0].onload();
  assert.equal(await pending,h.window.pdfjsLib);
  assert.equal(h.window.pdfjsLib.GlobalWorkerOptions.workerSrc,'https://example.test/cbd-studio/vendor/pdfjs/pdf.worker.min.js');
  assert.equal(h.timers.size,0);
});
for(const reason of ['timeout','network','missing library']) test('PDF reader recovers after '+reason,async()=>{
  const h=harness(), first=h.load();
  const rejected=assert.rejects(first,/Refresh Studio/);
  if(reason==='timeout') [...h.timers.values()][0]();
  else if(reason==='network') h.scripts[0].onerror();
  else h.scripts[0].onload();
  await rejected; assert.equal(h.scripts[0].removed,true); assert.equal(h.timers.size,0);
  const retry=h.load(); h.window.pdfjsLib={GlobalWorkerOptions:{}}; h.scripts[1].onload();
  await retry; assert.equal(h.scripts.length,2);
});
