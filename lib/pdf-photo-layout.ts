type Size={width:number;height:number};
type Tile={index:number;x:number;y:number;width:number;height:number};

/** Justified landscape collage. Every row shares its edges; photos retain their aspect ratio. */
export function pdfPhotoLayout(images:Size[],width:number,height:number,gap=7,_preserveOrder=false):Tile[]{
 if(!images.length||width<=0||height<=0)return [];
 const ratios=images.map(i=>Math.max(1,i.width)/Math.max(1,i.height)),n=ratios.length;
 const prefix=[0];for(const ratio of ratios)prefix.push(prefix.at(-1)!+ratio);
 const maxRows=Math.min(n,32),cost=Array.from({length:maxRows+1},()=>Array(n+1).fill(Infinity)),split=Array.from({length:maxRows+1},()=>Array(n+1).fill(0));
 cost[0][0]=0;
 let best:Tile[]=[],bestScore=-Infinity,bestWide:Tile[]=[],bestWideScore=-Infinity;
 for(let rows=1;rows<=maxRows;rows++){
  // Balance summed aspect ratios, not photo counts: wide images use more row space.
  for(let end=rows;end<=n;end++)for(let start=rows-1;start<end;start++){
   if(width-gap*(end-start-1)<=0)continue;
   const weight=prefix[end]-prefix[start],candidate=cost[rows-1][start]+weight*weight;
   if(candidate<cost[rows][end]){cost[rows][end]=candidate;split[rows][end]=start;}
  }
  if(!Number.isFinite(cost[rows][n]))continue;
  const groups:{start:number;end:number;height:number}[]=[];let end=n;
  for(let row=rows;row>0;row--){const start=split[row][end];groups.unshift({start,end,height:(width-gap*(end-start-1))/(prefix[end]-prefix[start])});end=start;}
  const naturalHeight=groups.reduce((sum,row)=>sum+row.height,0)+gap*(rows-1);
  const scale=Math.min(1,height/naturalHeight),blockWidth=width*scale,blockHeight=naturalHeight*scale;
  const tiles:Tile[]=[];let y=0,area=0;
  for(const row of groups){let x=0;const h=row.height*scale;
   for(let index=row.start;index<row.end;index++){const w=ratios[index]*h;tiles.push({index,x,y,width:w,height:h});x+=w+gap*scale;area+=w*h;}
   y+=h+gap*scale;
  }
  // Prefer large, evenly sized rows in a wide block, rather than a tall column.
  const rowHeights=groups.map(row=>row.height),balance=Math.min(...rowHeights)/Math.max(...rowHeights);
  const score=area*Math.pow(balance,.2);
  if(score>bestScore){bestScore=score;best=tiles;}
  if(blockWidth>=blockHeight*1.2&&score>bestWideScore){bestWideScore=score;bestWide=tiles;}
 }
 // A single portrait or unusually narrow sources cannot form a wide block without distortion.
 return bestWide.length?bestWide:best;
}
