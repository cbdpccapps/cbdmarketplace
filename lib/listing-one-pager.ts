import {listingTransactionLabel} from './listing-transactions';
import {expandAreaLabels} from './property-area-labels';
import {formatPropertyPrice} from './property-price';
import {detectProjectName} from './property-project';
import {videoThumbnail} from './video-thumbnail';

// Fonts load only for PDF generation; the inventory page does not fetch them.
let brandFonts: Promise<string> | undefined;
function loadBrandFonts() {
 return brandFonts ||= Promise.all([['400','Regular'],['600','SemiBold']].map(async ([weight,name])=>{
  const face=new FontFace('CBD Poppins',`url(/fonts/Poppins-${name}.ttf)`,{weight});
  await face.load();document.fonts.add(face);
 })).then(()=> '"CBD Poppins", Arial').catch(()=>{brandFonts=undefined;return 'Arial';});
}

export type OnePagerProperty = {
 id:number;title:string;location:string;category:string;type:string;transaction:string;
 price:number;priceLabel:string;area:number;beds?:number;baths?:number;parking:number;
 furnishing:string;availability:string;owner:string;manager?:string;status?:string;
 image:string;videoUrl?:string;sample?:boolean;source?:string;description:string;rawText?:string;projectName?:string;
 ceilingHeight?:number|null;truckAccess?:string;loadingBays?:number|null;powerRequirement?:string;
 officeComponent?:string;workstations?:number|null;privateRooms?:number|null;meetingRooms?:number|null;
 operatingHours?:string;backupPower?:string;frontage?:string;floorLevel?:string;intendedUse?:string;
 foodUseAllowed?:boolean|null;floodFree?:boolean|null;
};
const clean=(v:unknown)=>String(v??'').normalize('NFKC').replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim();
const present=(v:unknown)=>!!clean(v)&&! /^(?:not provided|n\/a|none|unknown|—|-)$/i.test(clean(v));
const privateDetail=/commission|owner|contact|viber|whatsapp|https?:|@|\+?63\s*9\d|\b09[\d\s-]{9,}\b/i;
// These non-identifying property facts may mention the owner; names and contacts may not.
const safeDetail=(v:string)=>!privateDetail.test(v.replace(/owner[- ]occupied|owner(?:'s)?\s+(?:relocation|relocating|migrating)/gi,''));
export function onePagerProject(p:OnePagerProperty){
 const name=detectProjectName(p);
 if(!/^(?:suite|suites|unit|residence|tower)$/i.test(name))return name;
 // A unit descriptor such as "2BR Suite" is not a building name.
 return p.title.normalize('NFKC').split(/[|–—,]/).map(clean).find(part=>/\b(?:tower|residences|baysuites|village)\b/i.test(part)&&! /for sale|for lease|\b\d+\s*br\b/i.test(part))||'';
}

// Only allow property facts into the shareable PDF, never export entire raw/private records.
export function onePagerFacts(p:OnePagerProperty){
 const raw=expandAreaLabels([p.rawText,p.description].filter(Boolean).join('\n')).replace(/\*\*|__/g,'');
 const labelled=(names:string)=>raw.match(new RegExp(`(?:^|[\\n\\r])[^\\p{L}\\p{N}\\n\\r]{0,5}(?:${names})[^\\S\\n\\r]*[:=][^\\S\\n\\r]*([^\\n\\r]+)`,'iu'))?.[1]?.trim()||'';
 const numeric=(names:string)=>labelled(names).match(/\d[\d,]*(?:\.\d+)?/)?.[0]||'';
 const text=(value:unknown,names:string)=>{
  const v=present(value)?clean(value):clean(labelled(names));
  return safeDetail(v)?v:'';
 };
 const facts:[string,string][]=[];
 const add=(label:string,v:unknown)=>{if(present(v))facts.push([label,clean(v)]);};
 const section=(names:string)=>{
  const lines=raw.split(/[\n\r]/);const collected:string[]=[];let active=false;
  for(const original of lines){
   const line=original.replace(/^[^\p{L}\p{N}]+/u,'').trim();
   if(new RegExp(`^(?:${names})\\s*:?$`,'i').test(line)){active=true;continue;}
   if(!active)continue;
   if(!line)continue;
   if(/^(?:contact|owner|commission|private|internal|lease terms?|payment terms|rental terms|selling price|rental rate|leasing rate|association dues|availability|location|amenities|inclusions)\s*:/i.test(line))break;
   if(/^(?:for sale|for lease|contact us|licensed real estate|original raw)/i.test(line)||/^\s*#/.test(original))break;
   if(/^(?:property details|office details|warehouse details|property features|unit features|features and amenities|property highlights|highlights|property type|property size|location|amenities|building amenities|features|inclusions|appliances|sale terms|payment terms|rental terms|lease terms|selling price|rental rate|leasing rate|price|private details|internal details|contact|owner|commission)\s*:?$/i.test(line))break;
   if(!safeDetail(line))continue;
   collected.push(clean(line));
  }
  return [...new Set(collected)].join('; ');
 };
 const land=numeric('lot area|lot size|land area|LA'),floor=numeric('floor area|unit size|unit area|FA');
 add('Property type',p.type||p.category);
 add('Project',text(onePagerProject(p),'project name|building name|development'));
 add('Location',text(p.location,'location|address|city'));
 if(land)add('Land area',`${land} sqm`);if(floor)add('Floor area',`${floor} sqm`);
 if(!land&&!floor&&p.area>0)add('Listed area',`${p.area.toLocaleString('en-US')} sqm`);
 const kind=`${p.category} ${p.type}`;
 const residential=/condo|residential|penthouse|townhouse|house and lot|apartment/i.test(kind)&&! /warehouse|lot only|vacant lot/i.test(kind);
 if(residential){
  const beds=p.beds&&p.beds>0?String(p.beds):numeric('bedrooms?|beds?|BR')||raw.match(/(?:^|\n)[^\p{L}\p{N}]*([0-9]+)\s*(?:bedrooms?|BR)\b/iu)?.[1];
  add('Bedrooms',beds||(/\bstudio\b/i.test(p.title)?'Studio':''));
  add('Bathrooms',p.baths&&p.baths>0?p.baths:numeric('bathrooms?|toilet(?: and| &)? bath|T&B'));
 }
 if(p.parking>0)add('Parking',`${p.parking} slot${p.parking===1?'':'s'}`);
 else {const parking=numeric('parking(?: slots?| spaces?)?');if(parking)add('Parking',`${parking} slot(s)`);}
 if(!/lot only|vacant lot|agricultural|island/i.test(kind))add('Condition',text(p.furnishing,'furnishing|furnished|condition|unit condition'));
 add('Floor level',text(p.floorLevel,'floor level|floor'));
 if(/warehouse/i.test(kind)){
  add('Clear height',p.ceilingHeight?`${p.ceilingHeight} m`:numeric('ceiling height|clear height')?`${numeric('ceiling height|clear height')} m`:'');
  add('Truck access',text(p.truckAccess,'truck access'));add('Loading bays',p.loadingBays);add('Power',text(p.powerRequirement,'power|power supply'));add('Office component',text(p.officeComponent,'office component'));
 }
 if(/office/i.test(kind)){add('Workstations',p.workstations);add('Private rooms',p.privateRooms);add('Meeting rooms',p.meetingRooms);}
 add('Frontage',text(p.frontage,'frontage|road frontage'));add('Intended use',text(p.intendedUse,'intended use|best use'));
 add('Backup power',text(p.backupPower,'backup power'));add('Operating hours',text(p.operatingHours,'operating hours'));
 if(p.floodFree!=null)add('Flood-free',p.floodFree?'Yes':'No');
 if(p.foodUseAllowed!=null)add('Food use allowed',p.foodUseAllowed?'Yes':'No');
 add('Facing / view',text('', 'facing|orientation|view|views'));
 add('Balcony',text('', 'balcony|balconies'));
 add('Maid / utility',text('', 'maid.?s? room|utility room|service area'));
 add('Design / layout',section('property type'));
 add('Features',[text('', 'features|unit features|property features'),section('features|unit features|property features|features and amenities')].filter(Boolean).join('; '));
 add('Highlights',section('property highlights|highlights'));
 add('Additional details',section('property details|office details|warehouse details'));
 add('Inclusions',text('', 'inclusions|included|appliances')||section('inclusions|appliances'));
 add('Amenities',text('', 'amenities|building amenities')||section('amenities|building amenities'));
 add('Lease term',text('', 'lease term|minimum lease|minimum lease term'));
 add('Payment terms',text('', 'payment terms|rental terms|lease terms')||section('payment terms|rental terms|lease terms'));
 add('Advance / deposit',text('', 'advance and deposit|advance|deposit|security deposit'));
 add('Association dues',text('', 'association dues|monthly dues|dues'));
 add('Occupancy',text('', 'occupancy|occupancy status|tenancy status'));
 add('Pet policy',text('', 'pets|pet policy'));
 add('Title / tenure',text('', 'title status|title type|ownership type|tenure'));
 add('Sale terms',section('sale terms'));
 add('Building specifications',section('building specifications|building features|building facilities'));
 add('Availability',text(p.availability,'availability|available from|turnover'));
 // Unsectioned raw messages are common for offices, warehouses and land.
 // Retain explicit feature bullets instead of requiring a particular template.
 const already=facts.map(([,v])=>v.toLowerCase()).join('; ');
 const extra=raw.split(/\r?\n/).map(line=>line.replace(/^[^\p{L}\p{N}]+/u,'').trim()).filter(line=>{
  if(!line||!safeDetail(line)||already.includes(line.toLowerCase()))return false;
  if(/^(?:lot area|floor area|unit area|location|address|price|selling price|rental rate|for sale|for lease|budget|availability)\b/i.test(line))return false;
  return /\b(?:ceiling|natural light|family room|balcon(?:y|ies)|kitchen|lanai|gazebo|solar panels?|creek|clean title|storey|story|design|subdivid|subdivisible|handover|elevators?|backup power|air.condition|telco|sprinkler|PEZA|year built|CUSA|truck access|loading bay|three.phase|3.phase|road access|frontage|fenced|gated|flood.free|zoning)\b/i.test(line)&&line.length<240;
 });
 add('Other specifications',[...new Set(extra)].join('; '));
 // Remove repeated facts from raw/format sections without losing complementary details.
 const seen=new Set<string>();
 return facts.flatMap(([label,value])=>{
  const items=value.split(';').map(v=>v.trim()).filter(v=>{
   const key=(/^(?:Features|Highlights|Additional details|Inclusions|Amenities|Design \/ layout|Sale terms|Building specifications)$/.test(label)?'':label+' ')+v.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
   if(!key||seen.has(key))return false;seen.add(key);return true;
  });
  return items.length?[[label,items.join('; ')] as [string,string]]:[];
 });
}

type Photo={url:string;isCover?:boolean};
async function loadImage(url:string){
 return new Promise<HTMLImageElement>((resolve,reject)=>{
  const image=new Image();image.crossOrigin='anonymous';const timer=setTimeout(()=>{image.src='';reject(Error('Image loading timed out.'));},15000);
  image.onload=()=>{clearTimeout(timer);resolve(image);};image.onerror=()=>{clearTimeout(timer);reject(Error('Image unavailable.'));};image.src=url;
 });
}

// A single, high-resolution PDF page without internal website links.
export function singlePagePdf(jpeg:Uint8Array,width:number,height:number){
 const encoder=new TextEncoder(),chunks:Uint8Array[]=[];let length=0;const offsets=[0];
 const put=(v:string|Uint8Array)=>{const bytes=typeof v==='string'?encoder.encode(v):v;chunks.push(bytes);length+=bytes.length;};
 const obj=(n:number,s:string)=>{offsets[n]=length;put(`${n} 0 obj\n${s}\nendobj\n`);};
 const w=841.89,h=595.28;
 put('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
 obj(3,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Image 4 0 R >> >> /Contents 5 0 R >>`);
 offsets[4]=length;put(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);put(jpeg);put('\nendstream\nendobj\n');
 const content=`q ${w} 0 0 ${h} 0 0 cm /Image Do Q`;
 obj(5,`<< /Length ${encoder.encode(content).length} >>\nstream\n${content}\nendstream`);
 const xref=length;put('xref\n0 6\n0000000000 65535 f \n');for(let i=1;i<=5;i++)put(`${String(offsets[i]).padStart(10,'0')} 00000 n \n`);
 put(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
 const bytes=new Uint8Array(length);let cursor=0;for(const chunk of chunks){bytes.set(chunk,cursor);cursor+=chunk.length;}return bytes;
}

export async function createListingOnePager(p:OnePagerProperty){
 let photos:Photo[]=[];
 if(!p.sample&&!p.source){
  const response=await fetch(`/api/photos?viewListingId=${p.id}`,{signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Could not load this listing’s photos. Please retry.');
  const body=await response.json();photos=(body.photos||[]).sort((a:Photo,b:Photo)=>Number(!!b.isCover)-Number(!!a.isCover));
 }
 const urls=[...new Set(photos.map(x=>x.url))].slice(0,4);
 if(!urls.length&&p.image&&!p.image.startsWith('/api/videos?'))urls.push(p.image);
 let videoStill=false;
 if(!urls.length&&(p.videoUrl||p.image.startsWith('/api/videos?'))){
  try{urls.push(await videoThumbnail(p.videoUrl||p.image));videoStill=true;}catch{throw Error('The video thumbnail is not ready. Please retry or add a listing photo.');}
 }
 const fontFamily=await loadBrandFonts();
 const logo=await loadImage('/cbd-logo-blue.png');
 const loaded=await Promise.all(urls.map(loadImage));
 const canvas=document.createElement('canvas');canvas.width=2526;canvas.height=1786;
 const context=canvas.getContext('2d');if(!context)throw Error('PDF generation is not supported in this browser.');const ctx=context;
 // Landscape A4, drawn at approximately 216 dpi; all image tiles have equal dimensions.
 ctx.scale(2,2);const W=1263,H=893;
 const navy='#1C2577',gray='#C9CCD6',paper='#F4F5F8',ink='#3A3F5C';
 ctx.fillStyle='white';ctx.fillRect(0,0,W,H);ctx.fillStyle=paper;ctx.fillRect(775,0,W-775,H);
 const navyGradient=ctx.createLinearGradient(0,0,W,100);navyGradient.addColorStop(0,navy);navyGradient.addColorStop(1,'#141B5E');
 ctx.fillStyle=navyGradient;ctx.fillRect(0,0,W,10);ctx.fillRect(775,10,W-775,65);
 const silverLine=ctx.createLinearGradient(0,0,W,0);silverLine.addColorStop(0,'#7F8498');silverLine.addColorStop(.5,'#E3E5EB');silverLine.addColorStop(1,'#9EA3B5');
 ctx.fillStyle=silverLine;ctx.fillRect(0,10,775,3);ctx.fillRect(775,75,W-775,3);
 const rect=(x:number,y:number,w:number,h:number,fill:string)=>{ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);};
 function fit(text:string,x:number,y:number,width:number,size:number,maxLines=1,color=ink,bold=false,centered=false){
  text=clean(text);ctx.fillStyle=color;ctx.font=`${bold?'600':'400'} ${size}px ${fontFamily}`;
  const words=text.split(' '),lines:string[]=[];let current='';
  for(const word of words){const trial=current?`${current} ${word}`:word;if(ctx.measureText(trial).width>width&&current){lines.push(current);current=word;}else current=trial;}if(current)lines.push(current);
  const shown=lines.slice(0,maxLines);if(lines.length>maxLines){let last=shown[maxLines-1]||'';while(last&&ctx.measureText(last+'…').width>width)last=last.slice(0,-1);shown[maxLines-1]=last+'…';}
  const baseline=centered?y-(shown.length-1)*size*0.65:y;
  shown.forEach((line,i)=>{if(ctx.measureText(line).width>width){while(line&&ctx.measureText(line+'…').width>width)line=line.slice(0,-1);line+='…';}ctx.fillText(line,x,baseline+i*size*1.3);});return shown.length*size*1.3;
 }
 function imageIn(image:HTMLImageElement,x:number,y:number,w:number,h:number,background='#F4F5F8'){
  rect(x,y,w,h,background);const scale=Math.min(w/image.naturalWidth,h/image.naturalHeight);
  const iw=image.naturalWidth*scale,ih=image.naturalHeight*scale;ctx.drawImage(image,x+(w-iw)/2,y+(h-ih)/2,iw,ih);
 }
 imageIn(logo,64,43,190,62,'white');
 fit(listingTransactionLabel(p),460,55,280,17,1,navy,true);fit(p.status||'Active',540,80,200,13,1,ink);
 const project=onePagerProject(p);fit(project||p.title,32,150,706,29,project?1:2,navy,true);
 const location=onePagerFacts(p).find(([label])=>label==='Location')?.[1]||'Location: please ask the property manager';
 fit(location,32,218,706,16,2,ink);
 if(project)fit(p.title,32,186,706,15,1,ink);
 const count=loaded.length,cols=count===1?1:2,rows=count>2?2:1;
 const grid={x:32,y:248,w:711,h:368},gap=12,tileW=(grid.w-gap*(cols-1))/cols,tileH=(grid.h-gap*(rows-1))/rows;
 loaded.forEach((img,i)=>imageIn(img,grid.x+(i%cols)*(tileW+gap),grid.y+Math.floor(i/cols)*(tileH+gap),tileW,tileH));
 if(!count){rect(grid.x,grid.y,grid.w,grid.h,paper);fit('Photos not provided',grid.x+235,grid.y+185,300,19,1,'#3A3F5C');}
 fit(videoStill?'VIDEO THUMBNAIL':'PROPERTY PHOTOS',32,638,710,12,1,mutedColor());
 rect(32,657,711,153,paper);rect(32,657,711,35,gray);fit('PRICE & AVAILABILITY',48,681,680,15,1,navy,true);
 const price=formatPropertyPrice(p);fit(price,48,724,678,price.length>65?18:25,2,navy,true);
 fit(present(p.availability)?`Availability: ${p.availability}`:'Availability: please confirm with property manager',48,785,680,14,1,ink);
 fit('PROPERTY DETAILS',804,49,430,25,1,'white',true);
 rect(804,67,64,2,gray);
 // Project and location already appear in the heading; use the row budget for other facts.
 const facts=onePagerFacts(p).filter(([label])=>label!=='Project'&&label!=='Location');let y=91;
 const grouped=/^(?:Features|Highlights|Additional details|Inclusions|Amenities|Design \/ layout|Sale terms|Building specifications|Payment terms|Other specifications)$/;
 function wrap(value:string,width:number,size:number){
  ctx.font=`400 ${size}px ${fontFamily}`;let line='';const lines:string[]=[];
  for(const word of clean(value).split(' ')){const trial=line?`${line} ${word}`:word;if(line&&ctx.measureText(trial).width>width){lines.push(line);line=word;}else line=trial;}if(line)lines.push(line);return lines;
 }
 const layout=(size:number)=>facts.map(([label,value])=>{const block=grouped.test(label)||value.length>75;const lines=wrap(value,block?400:244,size);return {label,value,block,lines,height:block?32+lines.length*size*1.25:Math.max(36,14+lines.length*size*1.25)};});
 let size=20,entries=layout(size);
 while(size>16&&entries.reduce((n,r)=>n+r.height+5,0)>760){size--;entries=layout(size);}
 let omitted=0;
 for(const entry of entries){
  const {label,block}=entry;let lines=entry.lines;let height=entry.height;
  if(y+height>851){
   const available=Math.floor((851-y-(block?32:14))/(size*1.25));
   if(available<1){omitted++;continue;}
   lines=lines.slice(0,available);height=block?32+lines.length*size*1.25:14+lines.length*size*1.25;omitted++;
  }
  ctx.save();ctx.shadowColor='rgba(28,37,119,0.08)';ctx.shadowBlur=8;ctx.shadowOffsetY=2;
  ctx.beginPath();ctx.roundRect(804,y,428,height,8);ctx.fillStyle='white';ctx.fill();ctx.shadowColor='transparent';ctx.strokeStyle='#E6E8EE';ctx.lineWidth=1;ctx.stroke();ctx.restore();
  fit(label,817,block?y+19:y+height/2+5,block?400:143,14,2,ink,true,!block);
  lines.forEach((line,i)=>fit(line,block?817:975,block?y+41+i*size*1.25:y+height/2+size*.35-(lines.length-1)*size*.625+i*size*1.25,block?400:244,size,1,ink,!block));
  y+=height+5;
 }
 const visible=entries;
 if(!visible.length){rect(804,y,428,88,'white');fit('Please ask the property manager for specifications.',820,y+29,393,17,2);}
 if(omitted)fit('Additional property details available on request.',804,878,426,11,1,ink);
 fit('YOUR VISION. OUR EXPERTISE.',32,858,710,14,1,navy,true);
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Could not generate PDF page.')),'image/jpeg',0.94));
 const pdf=singlePagePdf(new Uint8Array(await blob.arrayBuffer()),canvas.width,canvas.height);
 return {bytes:pdf,filename:`CBD-${(project||p.title).normalize('NFKD').replace(/[^a-zA-Z0-9]+/g,'-').slice(0,70)}.pdf`};
}
function mutedColor(){return '#3A3F5C';}
