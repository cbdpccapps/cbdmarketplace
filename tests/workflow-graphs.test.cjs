const {test}=require('node:test'),assert=require('node:assert/strict');const graphs=require('../lib/workflow-graphs.json');
test('all supplied service pages have valid native nodes, links and connections',()=>{
 assert.equal(graphs.length,23);for(const g of graphs){assert.ok(g.nodes.length);const ids=new Set(g.nodes.map(n=>n.id));for(const e of g.edges){assert.ok(ids.has(e.from)&&ids.has(e.to));assert.ok(e.points.length>=2);}for(const n of g.nodes){assert.ok(n.text.trim());assert.ok(n.x>=0&&n.y>=0&&n.x+n.w<=g.width+.1&&n.y+n.h<=g.height+.1);if(n.pageLink)assert.ok(n.pageLink>=1&&n.pageLink<=24);}}
});
test('registration decisions follow source Yes/No branches and preserve separate risk links',()=>{
 const g=graphs.find(g=>g.page===5);const n=g.nodes.find(n=>n.text==='Is it a Sole Proprietorship?');const out=g.edges.filter(e=>e.from===n.id);assert.equal(out.length,2);assert.match(g.nodes.find(n=>n.id===out.find(e=>e.label==='Yes').to).text,/Owner has a valid/);assert.match(g.nodes.find(n=>n.id===out.find(e=>e.label==='No').to).text,/incorporators/);assert.ok(g.edges.some(e=>e.kind==='risk'));assert.ok(g.nodes.some(n=>n.pageLink===6));
});
