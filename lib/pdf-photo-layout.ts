type Size={width:number;height:number};
type Tile={index:number;x:number;y:number;width:number;height:number};
/** Balanced rows: every photo has the same displayed height, without cropping or letterboxing. */
export function pdfPhotoLayout(images:Size[],width:number,height:number,gap=7,preserveOrder=false):Tile[]{
 if(!images.length)return [];
 const ratios=images.map(i=>Math.max(.05,i.width/Math.max(1,i.height)));
 const landscape=preserveOrder?ratios.map((_,i)=>i):ratios.flatMap((r,i)=>r>=1?[i]:[]),portrait=preserveOrder?[]:ratios.flatMap((r,i)=>r<1?[i]:[]);
 function rows(group:number[],maxColumns:number){
  if(!group.length)return [];
  const count=Math.ceil(group.length/maxColumns),base=Math.floor(group.length/count),extra=group.length%count;
  let offset=0;
  return Array.from({length:count},(_,i)=>{const size=base+(i<extra?1:0);const row=group.slice(offset,offset+size);offset+=size;return row;});
 }
 let best:Tile[]=[],bestArea=-1;
 for(let l=1;l<=Math.max(1,Math.min(landscape.length,24));l++)for(let p=1;p<=Math.max(1,Math.min(portrait.length,24));p++){
  const groups=[...rows(landscape,l),...rows(portrait,p)];
  const heights=groups.map(row=>(width-gap*(row.length-1))/row.reduce((n,i)=>n+ratios[i],0));
  // A shared row height prevents a lone portrait from dwarfing a thumbnail strip.
  const rowHeight=Math.min(...heights,Math.max(0,height-gap*(groups.length-1))/groups.length);
  if(rowHeight<=0)continue;
  const tiles:Tile[]=[];let y=0,area=0;
  groups.forEach((row,r)=>{
   const h=rowHeight,rowWidth=row.reduce((n,i)=>n+ratios[i]*h,0)+gap*(row.length-1);let x=(width-rowWidth)/2;
   row.forEach(index=>{const w=ratios[index]*h;tiles.push({index,x,y,width:w,height:h});x+=w+gap;area+=w*h;});y+=h+gap;
  });
  if(area>bestArea){bestArea=area;best=tiles;}
 }
 return best;
}
