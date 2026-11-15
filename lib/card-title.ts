import {shortCardLocation} from './card-location';
import {detectProjectName} from './property-project';
import {listingUnitOptions} from './unit-options';
import {listingTransactions} from './listing-transactions';

type CardSource={title:string;type?:string;category?:string;transaction?:string;location?:string;projectName?:string;rawText?:string;area?:number;beds?:number;furnishing?:string;floorLevel?:string;parking?:number};

// Same areas as CBD Studio's listing title, so cards, posts and one-pagers read alike.
const AREAS:[RegExp,string][]=[[/bonifacio|\bbgc\b|mckinley|uptown|high street/i,'BGC'],[/makati|legaspi|legazpi|salcedo|rockwell|poblacion|ayala ave|dasmari[ñn]as village|forbes park|bel[- ]air|urdaneta|san lorenzo village|magallanes/i,'Makati'],[/ortigas|kapitolyo|pasig/i,'Ortigas'],
 [/alabang|filinvest city|muntinlupa/i,'Alabang'],[/quezon city|\bqc\b|eastwood|cubao|katipunan|diliman|vertis/i,'Quezon City'],[/mandaluyong|shaw blvd/i,'Mandaluyong'],
 [/mall of asia|\bmoa\b|aseana|bay area/i,'Bay Area'],[/pasay/i,'Pasay'],[/para[ñn]aque/i,'Parañaque'],[/greenhills|san juan/i,'San Juan'],[/nuvali|santa rosa|sta\.? rosa/i,'Nuvali']];
function cardArea(p:CardSource,project:string){
 for(const [re,name] of AREAS)if(re.test(p.location||''))return name;
 return shortCardLocation({...p,projectName:project||undefined});
}

/** "Studio", "2 Bedroom", "Office Space", "4 Bedroom House and Lot", "Industrial Lot". The word "Condo" is left out, as in CBD Studio. */
function unitType(p:CardSource){
 const text=`${p.type||''} ${p.title||''}`.normalize('NFKC'),type=p.type||'',cat=p.category||'';
 // "BSA Mansion" is a condo building: mansion and villa count only in the property type.
 const house=/house\s*(?:&|and)\s*lot|bungalow|townhouse/i.test(text)||/\bvillas?\b|mansion/i.test(type)||cat==='House and Lot';
 const kind=/townhouse/i.test(text)?'Townhouse':house?'House and Lot':/penthouse/i.test(text)?'Penthouse':/\blofts?\b/i.test(text)?'Loft'
  :cat==='Office Space'||/\boffice\b/i.test(type)?'Office Space':cat==='Warehouse'&&!/\blots?\b/i.test(type)||/warehouse/i.test(type)?'Warehouse'
  :cat==='Lot Only'||/\blots?\b|\bland\b/i.test(type)?(/industrial/i.test(text)?'Industrial Lot':/commercial/i.test(text)?'Commercial Lot':'Lot')
  :cat==='Building'||/\bbuilding\b/i.test(type)?(/commercial/i.test(type)?'Commercial Building':/office/i.test(type)?'Office Building':/apartment/i.test(type)?'Apartment Building':'Building'):cat==='Resort'?'Resort':cat==='Island'?'Island'
  :cat==='Commercial'||/commercial|retail|showroom/i.test(type)?(/retail/i.test(text)?'Retail Space':/showroom/i.test(text)?'Showroom':'Commercial Space'):'Condo';
 if(kind==='Condo'){
  const multi=listingUnitOptions(p);
  if(multi?.label==='Multiple unit options')return multi.details.replaceAll(' · ',' / ');
 }
 const beds=p.beds==null||(p.beds as unknown)===''?(/\bstudio\b/i.test(text)?0:undefined):Number(p.beds);
 if(beds===0&&kind==='Condo')return 'Studio';
 if(beds&&beds>0&&kind==='Condo')return `${beds} Bedroom`;
 if(beds&&beds>0&&kind!=='Office Space'&&!/^(?:Industrial |Commercial )?Lot$|Warehouse|Building|Commercial|Retail|Showroom|Resort|Island/.test(kind))return `${beds} Bedroom ${kind}`;
 return kind;
}

/** Card headline in the agreed order: FOR LEASE | PROJECT | UNIT TYPE | AREA (the project is left out when unknown). */
export function propertyCardTitle(p:CardSource){
 const valid=(s?:string)=>s&&!/^(?:not provided|not applicable|none|n\/a|unknown|—)$/i.test(s)?s:'';
 const project=valid(detectProjectName({...p,location:p.location||''}));
 const offers=listingTransactions(p);
 const tx=offers.length>1?'FOR LEASE / FOR SALE':offers[0]==='For Lease'?'FOR LEASE':'FOR SALE';
 const parts=[tx,project,unitType(p),cardArea(p,project)].map(v=>String(v||'').trim()).filter(Boolean);
 return parts.filter((v,i)=>parts.findIndex(x=>x.toLowerCase()===v.toLowerCase())===i).join(' | ').toUpperCase();
}
