import {cities} from './card-location';

/** Districts and villages with the city they belong to. Used to read locations, filter by city and tell places from project names. */
export const DISTRICTS:[string,string][]=[
 ['Bonifacio Global City','Taguig'],['BGC','Taguig'],['McKinley Hill','Taguig'],['McKinley West','Taguig'],['Arca South','Taguig'],['Uptown Bonifacio','Taguig'],
 ['Salcedo Village','Makati'],['Legaspi Village','Makati'],['Legazpi Village','Makati'],['Rockwell Center','Makati'],['Poblacion','Makati'],['Circuit Makati','Makati'],
 ['Dasmariñas Village','Makati'],['Forbes Park','Makati'],['South Forbes Park','Makati'],['North Forbes Park','Makati'],['Bel-Air Village','Makati'],['Bel-Air','Makati'],['Urdaneta Village','Makati'],
 ['San Lorenzo Village','Makati'],['Magallanes Village','Makati'],['San Antonio Village','Makati'],['Ayala Avenue','Makati'],['Greenbelt','Makati'],['Makati CBD','Makati'],
 ['Ortigas Center','Pasig'],['Kapitolyo','Pasig'],['Capitol Commons','Pasig'],['Ugong','Pasig'],['Valle Verde','Pasig'],
 ['Eastwood City','Quezon City'],['Eastwood','Quezon City'],['Cubao','Quezon City'],['Diliman','Quezon City'],['Katipunan','Quezon City'],['Vertis North','Quezon City'],
 ['New Manila','Quezon City'],['Tomas Morato','Quezon City'],['Fairview','Quezon City'],['Vista Real','Quezon City'],
 ['Greenhills','San Juan'],['Ayala Alabang','Muntinlupa'],['Alabang','Muntinlupa'],['Filinvest City','Muntinlupa'],['Alabang West','Las Piñas'],['Daang Hari','Las Piñas'],
 ['Aseana City','Parañaque'],['BF Homes','Parañaque'],['Mall of Asia','Pasay'],['Newport City','Pasay'],
 ['Binondo','Manila'],['Malate','Manila'],['Ermita','Manila'],['Escolta','Manila'],['Intramuros','Manila'],['Santa Mesa','Manila'],
 ['Nuvali','Santa Rosa'],['Greenfield District','Mandaluyong'],['Wack Wack','Mandaluyong'],
];
export const PROVINCES=['Metro Manila','Cavite','Laguna','Batangas','Bulacan','Pampanga','Rizal','Cebu','Davao','Palawan','Benguet','Iloilo','Negros Occidental','Bohol','Quezon Province','Tarlac','Zambales','Bataan','Nueva Ecija','Pangasinan','La Union','Ilocos Norte','Albay','Camarines Sur','Philippines'];
// Where a business district is the address, not the building: never a project name.
const NOT_PROJECTS=['bgc','bonifacio global city','fort bonifacio','salcedo village','legaspi village','legazpi village','poblacion','ortigas','ortigas center','circuit makati','bel air','makati cbd','alabang','metro manila','greenhills','eastwood','cubao','diliman','binondo','malate','ermita','escolta','santa mesa','nuvali'];

export const placeKey=(v:string)=>v.normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\bsta\.?\s+/g,'santa ').replace(/\blegazpi\b/g,'legaspi').replace(/\bcity of\b|\bcity\b/g,' ').replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim();
const CITY_KEYS=new Set([...cities,'Taguig','Quezon','QC','Sta Rosa','Las Pinas','Paranaque','Binan','Dasmarinas'].map(placeKey));
const PROVINCE_KEYS=new Set(PROVINCES.map(placeKey));
const DISTRICT_KEYS=new Map(DISTRICTS.map(([d,c])=>[placeKey(d),c]));
const STREET=/\b(?:street|st|avenue|ave|road|rd|drive|dr|boulevard|blvd|highway|hwy|lane|corner|cor|extension|ext|barangay|brgy|block|blk|lot|phase|purok|sitio|zone|km)\b\.?|#|\d/i;

/** "Makati City", "Taguig", "Cavite", "Salcedo Village": a place, not a building. */
export function isPlace(text:string){
 const k=placeKey(text);if(!k)return false;
 return CITY_KEYS.has(k)||PROVINCE_KEYS.has(k)||DISTRICT_KEYS.has(k)||/^(?:barangay|brgy)\b/.test(k);
}
export function notAProject(text:string){
 const k=placeKey(text);
 return !k||CITY_KEYS.has(k)||PROVINCE_KEYS.has(k)||NOT_PROJECTS.includes(k)||STREET.test(text);
}

const nice=(t:string)=>t===t.toUpperCase()&&/[A-Z]{3}/.test(t)?t.toLowerCase().replace(/(?<![\p{L}\p{N}'’])\p{L}/gu,c=>c.toUpperCase()).replace(/\b(?:Bgc|Qc|Cbd|Sm)\b/g,w=>w.toUpperCase()).replace(/\bOf\b/g,'of'):t;

// Provincial towns that are not in the city list but show up in listings.
const TOWN_KEYS=new Set(['Balamban','Lipa','Malvar','Silang','Salitran','Nasugbu','Tanauan','Santo Tomas','Talisay','Mactan','Clark','Subic','Alfonso','Indang','Amadeo','Tanza','Rosario','Calatagan','Lian','San Juan Batangas','Puerto Galera','Coron','El Nido','Siargao','Boracay'].map(placeKey));
const isTown=(t:string)=>TOWN_KEYS.has(placeKey(t));
// BGC is its own address; never written as "BGC, Taguig" unless the listing says so.
const KEEP_ALONE=new Set(['bgc','bonifacio global']);
const SIZE_TAIL=/\s+\d[\d,.]*\s*(?:sqm|sq\.?\s*m\.?|m²|m2|hectares?|ha)?\b.*$/i;

/** "Salcedo Village Makati" -> ["Salcedo Village","Makati"]; "Office space for lease Ortigas Center" -> ["Ortigas Center"]. */
function trailingPlaces(part:string){
 const words=part.split(/\s+/).filter(Boolean),found:string[]=[];
 let end=words.length;
 while(end>0){
  let hit=0;
  for(let start=0;start<end;start++){const t=words.slice(start,end).join(' ');if(isPlace(t)||isTown(t)){hit=end-start;break;}}
  if(!hit)break;
  found.unshift(words.slice(end-hit,end).join(' '));end-=hit;
 }
 return found;
}

/** The place parts of a headline or address line, plus the city when only a district is named: "Salcedo Village, Makati". */
function placeFrom(text:string){
 const parts=text.split(/\s*,\s*/).map(v=>v.replace(/^[\s(]+|[\s).]+$/g,'').replace(SIZE_TAIL,'').trim()).filter(Boolean);
 const keep:string[]=[];
 for(let i=0;i<parts.length;i++){
  const part=parts[i];
  if(isPlace(part)||isTown(part)){keep.push(nice(part));continue;}
  // A town right before its province: "Balamban, Cebu".
  if(!keep.length&&i+1<parts.length&&PROVINCE_KEYS.has(placeKey(parts[i+1]))&&!STREET.test(part)&&part.split(/\s+/).length<=2&&!/\b(?:estate|village|subdivision|residences?|tower|homes|park|cove|resort|city)\b/i.test(part)){keep.push(nice(part));continue;}
  if(keep.length)break;
  // Places at the end of a longer phrase: "… for lease Ortigas Center", "Salcedo Village Makati".
  const tail=trailingPlaces(part);
  if(tail.length){keep.push(...tail.map(nice));continue;}
  // "Ayala Alabang Village", "Forbes Park Village": a known district named as a village keeps its full name.
  const m=part.match(/^(.+?)\s+(?:village|subdivision|homes|estates?)$/i);
  if(m&&isPlace(m[1])){keep.push(nice(part));continue;}
 }
 if(!keep.length)return '';
 const city=keep.map(k=>KEEP_ALONE.has(placeKey(k))?undefined:DISTRICT_KEYS.get(placeKey(k))||DISTRICT_KEYS.get(placeKey(k.replace(/\s+(?:village|subdivision|homes|estates?)$/i,'')))).find(Boolean);
 if(city&&!keep.some(k=>CITY_KEYS.has(placeKey(k))))keep.push(city);
 return keep.join(', ');
}
const fromParts=(text:string)=>{const parts=text.split(/\s*,\s*/);for(let i=0;i<parts.length;i++){const found=placeFrom(parts.slice(i).join(', '));if(found)return found;}return '';};

/** Location from a listing when no "Location:" line was given: the headline place first, then an address line, then the first named place. */
export function detectLocation(raw:string,title=''){
 const head=(title||raw.split(/\r?\n/).find(l=>l.trim())||'').normalize('NFKC');
 // 1. CBD headline: "… – ONE CENTRAL, MAKATI | OPEN FOR PARTIAL LEASING"
 const dash=head.split(/\s+[–—]\s+|\s+-\s+/);
 if(dash.length>1)for(const seg of dash[dash.length-1].split(/\s*\|\s*/)){const f=fromParts(seg);if(f)return f;}
 // 2. "… in Salcedo Village, Makati", "… at Avida Towers Verte, BGC", "The Suites @ Bonifacio Global City"
 const tail=head.match(/(?:\b(?:in|at|located (?:in|at))\s+|\s@\s*)([^|–—@]+)$/i)?.[1];
 if(tail){const f=fromParts(tail);if(f)return f;}
 // 3. Pipe headline, first place wins: "FOR LEASE | BGC | TAGUIG CITY | CONDO"
 for(const seg of head.split(/\s*\|\s*/)){const f=fromParts(seg);if(f)return f;}
 const lines=raw.normalize('NFKC').split(/\r?\n/).map(l=>l.replace(/^[^\p{L}\p{N}]+/u,'').trim()).filter(Boolean);
 for(const line of lines.slice(0,25)){
  if(/\b(?:near|access to|minutes? (?:from|to|away)|km (?:from|to)|beside|across|close to|walking distance)\b/i.test(line))continue;
  const m=line.match(/\b(?:address|located (?:at|in)|situated (?:at|in)|along)\b\s*:?\s*(.+)$/i);
  if(m){const f=fromParts(m[1]);if(f)return f;}
 }
 for(const line of lines.slice(0,8)){
  if(/\b(?:near|access to|minutes?|km|beside|across|close to|walking)\b/i.test(line))continue;
  for(const seg of line.split(/\s*[|–—@]\s*|\s+(?:in|at)\s+/i)){const f=fromParts(seg);if(f)return f;}
 }
 return '';
}

/** Project from a CBD headline "… – SM AURA TOWER, BGC": the first name after the dash that is not a street or a place. */
export function headlineProject(title:string){
 const head=title.normalize('NFKC');
 const tail=head.split(/\s+[–—]\s+|\s+-\s+/).slice(1).pop();
 if(!tail)return '';
 for(const raw of tail.split(/\s*[,|]\s*/)){
  const part=raw.replace(/\s*\(.*\)\s*$/,'').trim();
  if(!part||STREET.test(part))continue;
  if(notAProject(part))return '';
  if(/\b(?:condo(?:minium)?|unit|office space|house|lot|bedroom|sqm|for (?:sale|lease|rent)|fully|furnished|semi|fitted|luxury|brand[- ]new|corner|penthouse|studio|space|building for)\b/i.test(part)&&!/\b(?:tower|residences?|place|plaza|center|centre|building|bldg|suites|village|subdivision|estate|homes|park)\b/i.test(part))return '';
  return part.length<=60?part:'';
 }
 return '';
}
