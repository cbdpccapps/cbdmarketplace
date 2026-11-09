const key=(value:string)=>value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const cities=['Quezon City','Las Piñas','Parañaque','Mandaluyong','Muntinlupa','San Juan','Valenzuela','Caloocan','Marikina','Navotas','Malabon','Pateros','Makati','Taguig','Pasig','Pasay','Manila','Tagaytay','Santa Rosa','San Pedro','Biñan','Calamba','Cabuyao','Bacoor','Imus','Dasmariñas','General Trias','Silang','Carmona','Baliwag','Baliuag','Meycauayan','Marilao','Malolos','Angeles','Mabalacat','Antipolo','Cainta','Taytay','Cebu City','Lapu-Lapu','Mandaue','Davao City','Baguio','Iloilo City','Bacolod','Puerto Princesa'];
const address=/\b(?:street|st\.?|avenue|ave\.?|road|rd\.?|drive|dr\.?|boulevard|blvd\.?|highway|hwy\.?|floor|unit|block|lot|barangay|brgy\.?)\b/i;

/** Presentation only: keep the saved address intact for details, search and exports. */
export function shortCardLocation(p:{location?:string;title?:string;projectName?:string}){
 const raw=(p.location||'').trim();
 const source=/^(?:not provided|unknown|n\/a|—)?$/i.test(raw)?p.title||'':raw;
 let text=key(source);
 if(p.projectName)text=text.replace(key(p.projectName),'');
 if(/\b(?:bgc|bonifacio global city)\b/.test(text))return 'BGC';
 // Metro Manila is a region, not evidence that the property is in Manila city.
 const local=text.replace(/\bmetro manila\b/g,'');
 for(const city of cities){
  const escaped=key(city).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  if(new RegExp(`\\b${escaped}\\b(?!\\s+(?:avenue|ave|street|st|road|rd|drive|dr|boulevard|blvd)\\b)`,'i').test(local))return city;
 }
 if(/\b(?:sta\.? rosa)\b/.test(local))return 'Santa Rosa';
 // When a city was not stated, retain a short district/locality, never a street address.
 const parts=(/^(?:not provided|unknown|n\/a|—)?$/i.test(raw)?'':raw).split(/[,|\n]/).map(part=>part.trim()).filter(part=>part&&key(part)!==key(p.projectName||'')&&!/^(?:philippines|metro manila|\d{4})$/i.test(part)&&!address.test(part)&&!/[0-9#]/.test(part)&&part.length<=40);
 if(parts.length)return parts.slice(-2).join(', ');
 if(/\bmetro manila\b/.test(text))return 'Metro Manila';
 return '';
}
