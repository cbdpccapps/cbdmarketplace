const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const source = fs.readFileSync('public/cbd-studio/studio.js', 'utf8');
const ast = ts.createSourceFile('studio.js', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
let init = '';
for (const statement of ast.statements) {
  if (!ts.isVariableStatement(statement)) continue;
  const declaration = statement.declarationList.declarations.find(d => d.name.getText(ast) === 'reqPoster');
  if (declaration) init = declaration.initializer.getText(ast);
}
assert.ok(init, 'reqPoster declaration was not found');

const context = {
  CJK: /[\u3400-\u9fff]/,
  NONLATIN: /[\u3400-\u9fff]/,
  cleanText: value => String(value || '').normalize('NFKC').replace(/[\u200d\uFE0F]/g, ''),
  zhToEn: value => value,
  stripCJK: value => value,
  readChineseListing: () => ({}),
  num: value => { const n = parseFloat(String(value || '').replace(/[^\d.]/g, '')); return Number.isFinite(n) ? n : null; },
  area: value => Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 }),
  peso: value => '₱' + Math.round(value).toLocaleString('en-US'),
  capFirst: value => String(value || '').replace(/^./, c => c.toUpperCase()),
  nicePlace: value => String(value || '').toLowerCase().replace(/(^|[\s,(\-/])([a-zñ])/g, (m, a, b) => a + b.toUpperCase()),
  formal: value => String(value || '').trim().replace(/^./, c => c.toUpperCase()),
  kv(text) {
    const pairs = [];
    String(text).split(/\r?\n/).forEach(line => {
      const match = line.replace(/^[\s\-•*·◽️▪️🔹🔸✅✔️📍]+/u, '').match(/^([^:：]{2,40})[:：]\s*(.+)$/);
      if (match) pairs.push([match[1].trim(), match[2].trim()]);
    });
    return { pairs, rest: [] };
  },
  pick(pairs, re) { const i = pairs.findIndex(([key]) => re.test(key)); if (i < 0) return ''; return pairs.splice(i, 1)[0][1]; }
};
vm.runInNewContext(`const reqPoster=${init};globalThis.reqPoster=reqPoster;`, context);

test('requirement poster retains billion budget, restrictions and viewing date', () => {
  const raw = `WHERE TO BUY | DIRECT CLIENT REQUIREMENT
Looking For: House and Lot
Preferred Location: Dasmariñas Village only
Lot Area: Minimum 1,000 sqm
Property Condition: Must not be a tumbok property or located near a school
Budget: Open budget up to ₱1 Billion, must be fair market value
Viewing: This coming Saturday, November 28`;
  context.reqPoster.parse(raw);
  const state = context.reqPoster.state;
  assert.equal(state.tag, 'WHERE TO BUY?');
  assert.equal(state.budgetBig, '₱1B');
  assert.equal(state.budgetCap, 'budget');
  assert.equal(state.cols.find(x => x.label === 'Budget').value, 'Up to ₱1,000,000,000');
  assert.match(state.cols.find(x => x.label === 'Condition').value, /tumbok property.*near a school/i);
  assert.equal(state.cols.find(x => x.label === 'Viewing').value, 'Saturday, November 28');
  assert.equal(state.cols.find(x => x.label === 'Size').value, 'At least 1,000 sqm');
});
