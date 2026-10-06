export function projectKey(value:string){
 return value.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/^the /,'').replace(/\b(?:residences?|residential)\b/g,'').replace(/\bgrand hyatt south tower\b/g,'grand hyatt south').replace(/\bpark suites\b/g,'parksuites').replace(/\s+/g,' ').trim();
}
export function samePreferredProject(listing:string,preferred:string){
 const a=projectKey(listing),b=projectKey(preferred);
 return !!a&&!!b&&(a===b||a.startsWith(b+' tower ')||a.startsWith(b+' phase '));
}
export function cleanPreferredProjects(value:unknown):string[]{
 if(!Array.isArray(value))return [];
 const found=new Set<string>();return value.filter((v):v is string=>typeof v==='string').map(v=>v.trim().slice(0,120)).filter(v=>{const k=projectKey(v);if(!k||found.has(k))return false;found.add(k);return true;}).slice(0,30);
}
export function extractRequirementPreferences(raw:string){
 const text=raw.normalize('NFKC');
 const range=text.match(/\b(\d{1,2})\s*(?:br|bedrooms?|beds?)?\s*(?:[-–—]|to)\s*(\d{1,2})\s*(?:br|bedrooms?|beds?)\b/i);
 const single=text.match(/\b(\d{1,2})\s*(?:br|bedrooms?|beds?)\b/i);
 const bedrooms=range?Number(range[1]):single?Number(single[1]):/\bstudio\b/i.test(text)?0:null;
 const bedroomsMax=range?Number(range[2]):bedrooms;
 const projects:string[]=[];let collecting=false;
 for(const line of text.split(/\r?\n/)){
  const heading=line.match(/preferred\s+(?:buildings?|projects?)\s*:\s*(.*)/i);
  if(heading){collecting=true;if(heading[1])projects.push(...heading[1].split(/[,;|]/));continue;}
  if(collecting){if(/\S.*:/.test(line)){collecting=false;continue;}const name=line.replace(/^[\s◽◾🔹•*\-–]+/u,'').trim();if(name)projects.push(name);}
 }
 return {bedrooms,bedroomsMax,preferredProjects:cleanPreferredProjects(projects)};
}
export function bedroomRange(r:{bedrooms?:number|null;bedroomsMax?:number|null;unitRequirement?:string;rawText?:string}){
 if(r.bedrooms == null && r.unitRequirement === 'Any bedrooms')return {min:null,max:null};
 const parsed=extractRequirementPreferences(`${r.unitRequirement||''}\n${r.rawText||''}`);
 const min=r.bedrooms??parsed.bedrooms,max=r.bedroomsMax??parsed.bedroomsMax??min;
 return {min,max};
}
export function bedroomRangeLabel(r:Parameters<typeof bedroomRange>[0]){const {min,max}=bedroomRange(r);return min===null?'Any bedrooms':min===max?(min===0?'Studio':`${min} BR`):`${min===0?'Studio':min}–${max} BR`;}
export function matchesBedroomRange(count:number|null|undefined,r:Parameters<typeof bedroomRange>[0]){const {min,max}=bedroomRange(r);return min===null||count!=null&&count>=min&&count<=(max??min);}

export const locationKey=(value:string)=>value.normalize('NFKC').toLowerCase().replace(/bonifacio global city/g,'bgc').replace(/\bqc\b/g,'quezon').replace(/\bcity\b/g,'').replace(/[^a-z0-9]+/g,' ').trim();
export function preferredLocations(value:string){return value.split(/\s*\|\s*|;|\s+or\s+/i).map(v=>v.trim()).filter(v=>v&&!/^(not provided|any location)$/i.test(v));}
export function matchesPreferredLocation(listing:string,preferred:string){const choices=preferredLocations(preferred);const place=` ${locationKey(listing)} `;return !choices.length||choices.some(v=>{const key=locationKey(v);return key&&place.includes(` ${key} `);});}
