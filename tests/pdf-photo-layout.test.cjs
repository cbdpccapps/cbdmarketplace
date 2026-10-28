const {test}=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const result=buildSync({entryPoints:['lib/pdf-photo-layout.ts'],bundle:true,platform:'node',format:'cjs',write:false});const mod={exports:{}};new Function('module','exports',result.outputFiles[0].text)(mod,mod.exports);const {pdfPhotoLayout}=mod.exports;
test('mixed orientations use proportional, separate rows and fit one page',()=>{
 for(const sizes of [[{width:1600,height:900}],Array.from({length:13},(_,i)=>({width:i%4===0?1600:900,height:i%4===0?900:1600})),Array.from({length:40},()=>({width:900,height:1600}))]){
  const tiles=pdfPhotoLayout(sizes,711,566,6);assert.equal(new Set(tiles.map(t=>t.index)).size,sizes.length);
  tiles.forEach(t=>{assert.ok(t.x>=-0.001&&t.y>=0&&t.x+t.width<=711.001&&t.y+t.height<=566.001);assert.ok(Math.abs(t.width/t.height-sizes[t.index].width/sizes[t.index].height)<.001);});
  for(const a of tiles)for(const b of tiles){if(a.index>=b.index)continue;assert.ok(a.x+a.width<=b.x+.001||b.x+b.width<=a.x+.001||a.y+a.height<=b.y+.001||b.y+b.height<=a.y+.001);if(a.y===b.y)assert.equal(sizes[a.index].width>=sizes[a.index].height,sizes[b.index].width>=sizes[b.index].height);}
 }
});
