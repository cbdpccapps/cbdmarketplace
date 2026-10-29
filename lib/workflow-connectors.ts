type Box={x:number;y:number;w:number;h:number};
type Point=number[];
const inside=(p:Point,b:Box,pad=0)=>p[0]>=b.x-pad&&p[0]<=b.x+b.w+pad&&p[1]>=b.y-pad&&p[1]<=b.y+b.h+pad;
// PDF diamonds become accessible rounded decision boxes. Trim connectors to
// their visible boundaries so arrows never end underneath the larger boxes.
function trim(points:Point[],box?:Box):Point[]{
 if(!box||!inside(points[0],box))return points;
 for(let i=1;i<points.length;i++)if(!inside(points[i],box)){
  const a=points[i-1],b=points[i],dx=b[0]-a[0],dy=b[1]-a[1];
  const ts=[dx>0?(box.x+box.w-a[0])/dx:dx<0?(box.x-a[0])/dx:Infinity,dy>0?(box.y+box.h-a[1])/dy:dy<0?(box.y-a[1])/dy:Infinity].filter(t=>t>=0&&t<=1);
  const t=Math.min(...ts);return [[a[0]+dx*t,a[1]+dy*t],...points.slice(i)];
 }
 return points;
}
export function connectorPoints(points:Point[],from?:Box,to?:Box){return trim(trim(points,from).slice().reverse(),to).reverse();}
export function connectorLabel(points:Point[],nodes:Box[]){
 const candidates=points.slice(1).map((p,i)=>({x:(p[0]+points[i][0])/2,y:(p[1]+points[i][1])/2,length:Math.hypot(p[0]-points[i][0],p[1]-points[i][1])}));
 const clear=candidates.filter(p=>!nodes.some(n=>inside([p.x,p.y],n,16)));
 return (clear.length?clear:candidates).sort((a,b)=>b.length-a.length)[0]||{x:points[0][0],y:points[0][1],length:0};
}
export function layoutConnectorLabels(edges:{from:string;to:string;label:string;points:Point[]}[],nodes:(Box&{id:string})[]){
 const occupied:Box[]=[];
 return edges.filter(e=>e.label).map(e=>{
  const points=connectorPoints(e.points,nodes.find(n=>n.id===e.from),nodes.find(n=>n.id===e.to)),anchor=connectorLabel(points,nodes),width=Math.max(40,e.label.length*7+22);
  let pos={x:anchor.x,y:anchor.y};
  const overlaps=(b:Box,a:Box)=>b.x<a.x+a.w+3&&b.x+b.w>a.x-3&&b.y<a.y+a.h+3&&b.y+b.h>a.y-3;
  search:for(let radius=0;radius<=240;radius+=16){for(const [dx,dy] of radius?[[radius,0],[-radius,0],[0,radius],[0,-radius],[radius,radius],[-radius,radius],[radius,-radius],[-radius,-radius]]:[[0,0]]){
   const candidate={x:anchor.x+dx-width/2,y:anchor.y+dy-13,w:width,h:26};
   if(candidate.x>=0&&candidate.y>=0&&![...nodes,...occupied].some(n=>overlaps(candidate,n))){pos={x:anchor.x+dx,y:anchor.y+dy};break search;}
  }}
  occupied.push({x:pos.x-width/2,y:pos.y-13,w:width,h:26});return {edge:e,pos,anchor,width};
 });
}
