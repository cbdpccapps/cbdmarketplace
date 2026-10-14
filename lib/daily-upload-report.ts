import {listingTransactions} from './listing-transactions';
type Row={id?:number;manager?:string;management?:boolean;title?:string;location?:string;transaction?:string;rawText?:string};
const managerName=(row:Row)=>(row.manager||'').trim().replace(/\s+/g,' ')||'Unassigned';
function totals(rows:Row[]){
 const management=rows.filter(row=>row.management);
 const sale=(items:Row[])=>items.filter(row=>listingTransactions(row).includes('For Sale')).length;
 const lease=(items:Row[])=>items.filter(row=>listingTransactions(row).includes('For Lease')).length;
 return [rows.length,sale(rows),lease(rows),management.length,sale(management),lease(management)];
}
export function dailyUploadReport(rows:Row[],date:string,scope:string){
 const groups=new Map<string,{name:string;rows:Row[]}>();
 for(const row of rows){const name=managerName(row),key=name.toLowerCase();const group=groups.get(key)||{name,rows:[]};group.rows.push(row);groups.set(key,group);}
 const table:(string|number)[][]=[
  ['CBD Property Consultancy — Daily listing upload report'],
  ['Activity date',date],['Time zone','Asia/Manila'],['Listing manager filter',scope],
  ['Scope','Existing listings available to your profile; sample and deleted listings excluded. Original upload date, not edit date.'],
  ['Counting','Unique listings are counted once in Total. Sale-and-lease listings appear in both transaction columns. Management listings are a subset, not additional uploads.'],[],
  ['SUMMARY BY LISTING MANAGER'],
  ['Listing manager','Total unique listings','For Sale','For Lease','Management unique listings','Management For Sale','Management For Lease'],
  ...[...groups.values()].sort((a,b)=>a.name.localeCompare(b.name)).map(group=>[group.name,...totals(group.rows)]),
  ['TOTAL',...totals(rows)],[],['LISTING DETAILS'],
  ['Listing ID','Listing manager','Management listing','Transaction','Title','Location'],
  ...rows.map(row=>[row.id??'',managerName(row),row.management?'Yes':'No',listingTransactions(row).join(' / '),row.title||'',row.location||''])
 ];
 // Prevent spreadsheet formula execution in names, titles and other uploaded text.
 const cell=(value:string|number)=>{let text=String(value);if(typeof value==='string'&&/^[\s]*[=+@-]|^[\t\r\n]/.test(text))text="'"+text;return '"'+text.replaceAll('"','""')+'"';};
 return '\uFEFF'+table.map(row=>row.map(cell).join(',')).join('\r\n');
}
