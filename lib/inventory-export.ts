import {zipSync,strToU8} from 'fflate';
import {listingLink} from './listing-links';
import {listingRates} from './listing-rates';
import {listingTransactionLabel} from './listing-transactions';
import {propertyCardTitle} from './card-title';
import {detectProjectName} from './property-project';
import {clientPrice,clientAvailability} from './client-copy';
import type {OnePagerProperty} from './listing-one-pager';

type InventoryProperty=OnePagerProperty&{management?:boolean;exportManager?:string;locked?:boolean;createdAt?:string};
const clean=(s:unknown)=>String(s??'').normalize('NFKC').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').trim();
const optional=(s:unknown)=>/^(?:not provided|n\/a|unknown|none)$/i.test(clean(s))?'':clean(s);
export function inventoryRows(properties:InventoryProperty[],origin:string){
 return properties.filter(p=>!p.sample&&!p.source&&!p.locked).map(p=>{
  const rates=listingRates(p);
  return {id:p.id,title:propertyCardTitle(p),project:optional(detectProjectName(p)),location:optional(p.location),type:optional(p.type)||optional(p.category),transaction:listingTransactionLabel(p),area:p.area>0?p.area:'',beds:p.beds??'',baths:p.baths??'',parking:p.parking>0?p.parking:'',furnishing:optional(p.furnishing),sale:rates.find(r=>r.transaction==='For Sale')?clientPrice(rates.find(r=>r.transaction==='For Sale')!.label):'',lease:rates.find(r=>r.transaction==='For Lease')?clientPrice(rates.find(r=>r.transaction==='For Lease')!.label):'',manager:p.management?'Management Listing':optional(p.exportManager)||'Unassigned',status:optional(p.status)||'Not specified',availability:clientAvailability(p.availability),url:listingLink(origin,p.id)};
 }).sort((a,b)=>a.manager.localeCompare(b.manager)||a.type.localeCompare(b.type)||a.project.localeCompare(b.project)||a.id-b.id);
}
type Row=ReturnType<typeof inventoryRows>[number];
const columns:[keyof Row,string,number][]=[['title','Property',60],['project','Project',28],['location','Location',32],['type','Property type',24],['transaction','Transaction',24],['area','Area (sqm)',16],['beds','Bedrooms',12],['baths','Bathrooms',12],['parking','Parking',12],['furnishing','Furnishing',22],['sale','Selling price',30],['lease','Lease rate',34],['availability','Availability',26],['manager','Property manager / source',30],['status','Status',18],['url','Open listing',52]];
const xml=(s:unknown)=>clean(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const col=(n:number)=>String.fromCharCode(65+n);
/** Small native OOXML workbook; data is stored as literal strings, never formulas. */
export function inventoryXlsx(rows:Row[],asOf:string){
 const cell=(ref:string,value:unknown,style=0)=>typeof value==='number'?`<c r="${ref}" s="${style}"><v>${value}</v></c>`:`<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
 const sheet=`<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0"><pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${columns.map((c,i)=>`<col min="${i+1}" max="${i+1}" width="${c[2]}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1" ht="30" customHeight="1">${cell('A1','CBD PROPERTY CONSULTANCY | Inventory Report',1)}</row><row r="2" ht="25" customHeight="1">${cell('A2',`${rows.length} listings • As of ${asOf} • All statuses • Excludes private and sample listings`,2)}</row><row r="4" ht="32" customHeight="1">${columns.map((c,i)=>cell(`${col(i)}4`,c[1],1)).join('')}</row>${rows.map((r,i)=>`<row r="${i+5}" ht="68" customHeight="1">${columns.map((c,j)=>cell(`${col(j)}${i+5}`,r[c[0]],c[0]==='url'?5:i%2?4:3)).join('')}</row>`).join('')}</sheetData><autoFilter ref="A4:P${rows.length+4}"/><mergeCells count="2"><mergeCell ref="A1:P1"/><mergeCell ref="A2:P2"/></mergeCells>${rows.length?`<hyperlinks>${rows.map((_,i)=>`<hyperlink ref="P${i+5}" r:id="link${i}"/>`).join('')}</hyperlinks>`:''}<pageMargins left="0.25" right="0.25" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
 const styles=`<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><name val="Calibri"/><color rgb="FF3A3F5C"/></font><font><b/><sz val="11"/><name val="Calibri"/><color rgb="FFFFFFFF"/></font><font><sz val="11"/><name val="Calibri"/><color rgb="FF1C2577"/><u/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1C2577"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF0F2F7"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6">${[[0,0],[1,2],[0,3],[0,0],[0,3],[2,0]].map(([font,fill])=>`<xf numFmtId="0" fontId="${font}" fillId="${fill}" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>`).join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
 const files:Record<string,string>={
  '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
  '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
  'xl/workbook.xml':'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="CBD Inventory" sheetId="1" r:id="rId1"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
  'xl/worksheets/sheet1.xml':sheet,'xl/styles.xml':styles,
  'xl/worksheets/_rels/sheet1.xml.rels':`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rows.map((r,i)=>`<Relationship Id="link${i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${xml(r.url)}" TargetMode="External"/>`).join('')}</Relationships>`
 };
 return zipSync(Object.fromEntries(Object.entries(files).map(([k,v])=>[k,strToU8(v)])));
}
export async function inventoryPdf(rows:Row[],asOf:string){
 const {jsPDF}=await import('jspdf');
 const pdf=new jsPDF({orientation:'landscape',unit:'mm',format:'a4',compress:true});
 // Reuse the site's brand font and preserve peso signs and accented names.
 const response=await fetch('/fonts/Poppins-Regular.ttf');if(!response.ok)throw Error('Unable to load PDF font. Please retry.');
 const bytes=new Uint8Array(await response.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
 pdf.addFileToVFS('Poppins.ttf',btoa(binary));pdf.addFont('Poppins.ttf','Poppins','normal');pdf.setFont('Poppins');
 pdf.setProperties({title:'CBD Property Inventory',author:'CBD Property Consultancy'});
 const widths=[76,30,28,33,34,38,34],labels=['Property / location','Type / offer','Unit details','Selling price','Lease rate','Manager / source','Status / listing'];
 let y=0,page=0;
 function header(){page++;pdf.setFillColor('#1C2577');pdf.rect(0,0,297,22,'F');pdf.setTextColor('#FFFFFF');pdf.setFontSize(14);pdf.text('CBD PROPERTY CONSULTANCY',12,10);pdf.setFontSize(9);pdf.text('Current Listing Inventory',12,17);pdf.setTextColor('#3A3F5C');pdf.setFontSize(8);pdf.text(`${rows.length} listings | As of ${asOf}`,12,29);pdf.text('All statuses • Private and sample listings excluded',12,34);pdf.setFillColor('#E8EBF2');pdf.rect(12,39,273,10,'F');let x=12;labels.forEach((l,i)=>{pdf.text(l,x+2,45);x+=widths[i];});y=49;}
 header();
 for(let index=0;index<rows.length;index++){
  const r=rows[index];const values=[`${r.title}\n${r.location}`,`${r.type}\n${r.transaction}`,[r.area?`${r.area} sqm`:'',r.beds!==''?`${r.beds} BR`:'',r.baths!==''?`${r.baths} bath`:'',r.parking?`${r.parking} parking`:'',r.furnishing].filter(Boolean).join('\n'),r.sale||'—',r.lease||'—',r.manager,`${r.status}\n${r.availability}`];
  pdf.setFontSize(7.5);const lines=values.map((v,i)=>pdf.splitTextToSize(clean(v).replace(/₱/g,'PHP '),widths[i]-4) as string[]);const height=Math.max(19,...lines.map(l=>l.length*3.7+7));
  if(y+height>195){pdf.addPage();header();pdf.setFontSize(7.5);}
  if(index%2===0){pdf.setFillColor('#F0F2F7');pdf.rect(12,y,273,height,'F');}
  let x=12;lines.forEach((l,i)=>{pdf.setTextColor('#3A3F5C');pdf.text(l,x+2,y+5,{lineHeightFactor:1.4});if(i===6){pdf.setTextColor('#1C2577');pdf.textWithLink('Open listing',x+2,y+height-2,{url:r.url});}x+=widths[i];});y+=height;
 }
 for(let i=1;i<=page;i++){pdf.setPage(i);pdf.setTextColor('#666B80');pdf.setFontSize(7);pdf.text('YOUR VISION. OUR EXPERTISE.',12,204);pdf.text(`${i} / ${page}`,285,204,{align:'right'});}
 return pdf.output('blob');
}
export async function exportInventory(properties:InventoryProperty[],format:'xlsx'|'pdf',origin:string){
 const rows=inventoryRows(properties,origin);if(!rows.length)throw Error('No shared listings available to download.');
 const date=new Date();const asOf=date.toLocaleString('en-PH',{timeZone:'Asia/Manila'})+' (Philippine time)';
 const blob=format==='xlsx'?new Blob([new Uint8Array(inventoryXlsx(rows,asOf)).buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}):await inventoryPdf(rows,asOf);
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`CBD-Inventory-${date.toISOString().slice(0,10)}.${format}`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}

