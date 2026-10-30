const {test}=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const result=buildSync({entryPoints:['lib/pdf-photo-layout.ts'],bundle:true,platform:'node',format:'cjs',write:false});const mod={exports:{}};new Function('module','exports',result.outputFiles[0].text)(mod,mod.exports);const {pdfPhotoLayout}=mod.exports;
test('mixed orientations use proportional, aligned rows and fit one page',()=>{
 for(const sizes of [[{width:1600,height:900}],Array.from({length:13},(_,i)=>({width:i%4===0?1600:900,height:i%4===0?900:1600})),Array.from({length:40},()=>({width:900,height:1600}))]){
  const tiles=pdfPhotoLayout(sizes,711,566,6);assert.equal(new Set(tiles.map(t=>t.index)).size,sizes.length);
  tiles.forEach(t=>{assert.ok(t.x>=-0.001&&t.y>=0&&t.x+t.width<=711.001&&t.y+t.height<=566.001);assert.ok(Math.abs(t.width/t.height-sizes[t.index].width/sizes[t.index].height)<.001);});
  for(const a of tiles)for(const b of tiles){if(a.index>=b.index)continue;assert.ok(a.x+a.width<=b.x+.001||b.x+b.width<=a.x+.001||a.y+a.height<=b.y+.001||b.y+b.height<=a.y+.001);}
 }
});
test('a portrait never dominates a strip of landscape thumbnails',()=>{
 const photos=[...Array.from({length:8},()=>({width:1600,height:900})),{width:900,height:1600}];
 for(const preserve of [false,true]){
  const tiles=pdfPhotoLayout(photos,711,566,10,preserve);
  const heights=tiles.map(t=>t.height);
  assert.ok(Math.max(...heights)/Math.min(...heights)<=2);
  assert.ok(Math.min(...heights)>100,'All nine photos should be large enough to see');
 }
});
test('all photo counts and orientation mixes fit, keep every photo and preserve editing order',()=>{
 for(let count=1;count<=80;count++)for(const mix of ['landscape','portrait','square','onePortrait','oneLandscape','mixed'])for(const preserve of [false,true]){
  const sizes=Array.from({length:count},(_,i)=>{let r=mix==='landscape'?16/9:mix==='portrait'?9/16:mix==='square'?1:mix==='onePortrait'?(i===count-1?9/16:16/9):mix==='oneLandscape'?(i===0?16/9:9/16):[16/9,9/16,1,4/3,3/4][i%5];return {width:900*r,height:900};});
  const tiles=pdfPhotoLayout(sizes,711,566,6,preserve);
  assert.equal(tiles.length,count,`${count} ${mix}`);
  assert.equal(new Set(tiles.map(t=>t.index)).size,count);
  if(preserve)assert.deepEqual(tiles.map(t=>t.index),sizes.map((_,i)=>i));
  for(const t of tiles){assert.ok(t.width>0&&t.height>0);assert.ok(t.x>=-.001&&t.y>=0&&t.x+t.width<=711.001&&t.y+t.height<=566.001);assert.ok(Math.abs(t.width/t.height-sizes[t.index].width/sizes[t.index].height)<.001);}
  const rows=[...new Set(tiles.map(t=>t.y))].map(y=>tiles.filter(t=>t.y===y));
  const edges=rows.map(row=>row.at(-1).x+row.at(-1).width);
  assert.ok(Math.max(...edges)-Math.min(...edges)<.001,'Row right edges align');
  rows.forEach(row=>assert.equal(row[0].x,0));
  if(count>=3){const w=Math.max(...edges),h=Math.max(...tiles.map(t=>t.y+t.height));assert.ok(w>=h*1.2-.001,'Overall collage is landscape');}
  for(let i=0;i<tiles.length;i++)for(let j=i+1;j<tiles.length;j++){const a=tiles[i],b=tiles[j];assert.ok(a.x+a.width<=b.x+.001||b.x+b.width<=a.x+.001||a.y+a.height<=b.y+.001||b.y+b.height<=a.y+.001);}
 }
});

test('nine mixed photos occupy three aligned rows, including the portrait in row three',()=>{
 const photos=[...Array.from({length:8},()=>({width:1600,height:1200})),{width:900,height:1600}];
 const tiles=pdfPhotoLayout(photos,711,566,10);
 assert.equal(new Set(tiles.map(t=>t.y)).size,3);
 assert.equal(tiles[8].y,tiles[6].y);assert.equal(tiles[8].y,tiles[7].y);
 assert.equal(tiles[0].x,0);assert.equal(tiles[3].x,0);assert.equal(tiles[6].x,0);
});

test('one landscape plus nine portraits forms a wide rectangle with full rows',()=>{
 const sizes=[{width:1600,height:900},...Array.from({length:9},()=>({width:900,height:1600}))];
 const tiles=pdfPhotoLayout(sizes,711,566,10);
 const rows=[...new Set(tiles.map(t=>t.y))].map(y=>tiles.filter(t=>t.y===y));
 assert.equal(rows.length,2);
 for(const row of rows){assert.equal(row[0].x,0);assert.ok(Math.abs(row.at(-1).x+row.at(-1).width-711)<.001);}
 assert.ok(Math.max(...tiles.map(t=>t.y+t.height))<711/1.2);
 assert.ok(Math.max(...tiles.map(t=>t.height))/Math.min(...tiles.map(t=>t.height))<1.3);
});
