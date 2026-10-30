type Size={width:number;height:number};
type Tile={index:number;x:number;y:number;width:number;height:number};
/** Balanced rows: every photo has the same displayed height, without cropping or letterboxing. */
export function pdfPhotoLayout(images:Size[],width:number,height:number,gap=7,preserveOrder=false):Tile[]{
 if(!images.length)return [];
 const ratios=images.map(i=>Math.max(.05,i.width/Math.max(1,i.height)));
 // Mix orientations in the same row, keeping cover/editor order.
 const indices=ratios.map((_,i)=>i);
 function rows(group:number[],maxColumns:number){
  if(!group.length)return [];
  const count=Math.ceil(group.length/maxColumns),base=Math.floor(group.length/count),extra=group.length%count;
  let offset=0;
  return Array.from({length:count},(_,i)=>{const size=base+(i<extra?1:0);const row=group.slice(offset,offset+size);offset+=size;return row;});
 }
 let best:Tile[]=[],bestArea=-1;
 for(let columns=1;columns<=Math.min(images.length,24);columns++){
  const groups=rows(indices,columns);
  const heights=groups.map(row=>(width-gap*(row.length-1))/row.reduce((n,i)=>n+ratios[i],0));
  // A shared row height prevents a lone portrait from dwarfing a thumbnail strip.
  const rowHeight=Math.min(...heights,Math.max(0,height-gap*(groups.length-1))/groups.length);
  if(rowHeight<=0)continue;
  const tiles:Tile[]=[];let y=0,area=0;
  groups.forEach((row,r)=>{
   const h=rowHeight;let x=0;
   row.forEach(index=>{const w=ratios[index]*h;tiles.push({index,x,y,width:w,height:h});x+=w+gap;area+=w*h;});y+=h+gap;
  });
  if(area>bestArea){bestArea=area;best=tiles;}
 }
 return best;
}
