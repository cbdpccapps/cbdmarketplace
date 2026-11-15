import {cities} from './card-location';
import {DISTRICTS} from './place-detect';
type PlaceRecord={location?:string;title?:string;rawText?:string};
export const normalizeLocation=(value:string)=>value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\bb\s*\.\s*g\s*\.\s*c\.?/g,'bgc').replace(/\bbonifacio global city\b|\bthe fort\b/g,'bgc').replace(/\bquezon city\b|\bqc\b/g,'quezon').replace(/\bsta\.?\s+rosa\b/g,'santa rosa').replace(/\bcity of\b|\bcity\b/g,' ').replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim();
const valid=(value:string)=>!!value.trim()&&!/^(?:not provided|unknown|n\/a|multiple(?: locations)?|other)$/i.test(value.trim());
const contains=(text:string,choice:string)=>(' '+normalizeLocation(text)+' ').includes(' '+normalizeLocation(choice)+' ');
function sources(p:PlaceRecord){
 const result=valid(p.location||'')?[p.location!]:[p.title||''];
 for(const line of (p.rawText||'').split('\n')){const match=line.match(/^\s*(?:[📍•*\-]\s*)?(?:locations?|property locations?|available locations?)\s*:\s*(.+)$/i);if(match&&valid(match[1]))result.push(match[1]);}
 return result;
}
const known=['BGC',...cities,'Ortigas','Alabang','Cavite','Laguna','Batangas','Bulacan','Pampanga','Rizal'];
export function matchesLocationFilter(p:PlaceRecord,selected:string){
 if(!selected||selected==='All locations')return true;
 return selected.split(/\s*[/|;]\s*/).filter(Boolean).some(choice=>sources(p).some(text=>{
  // BGC belongs to Taguig, while Taguig alone does not establish BGC.
  if(normalizeLocation(choice)==='taguig'&&contains(text,'BGC'))return true;
  // "Makati" also finds Salcedo, Legaspi or Dasmariñas Village listings that never name the city.
  if(DISTRICTS.some(([district,city])=>normalizeLocation(city)===normalizeLocation(choice)&&contains(text,district)))return true;
  const input=normalizeLocation(text);
  if(normalizeLocation(choice)==='manila'&&input.replace(/metro manila/g,'').trim()!==input)return contains(input.replace(/metro manila/g,''),choice);
  return contains(text,choice);
 }));
}
export function listingLocationFilters(records:PlaceRecord[]){
 const options=new Map<string,string>();
 for(const p of records){
  const matches=known.filter(place=>matchesLocationFilter(p,place));
  for(const name of matches)options.set(normalizeLocation(name),name);
  if(!matches.length)for(const value of (p.location||'').split(/[|;\n]/)){const name=value.trim();if(valid(name))options.set(normalizeLocation(name),name);}
 }
 return [...options.values()].sort((a,b)=>a.localeCompare(b));
}
