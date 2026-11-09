/** Display-only: require explicit alternatives, not commas within an address. */
export function listingLocationOptions(property:{location?:string;rawText?:string}) {
 const split=(text:string,plural=false)=>text.normalize('NFKC').split(plural?/\s*(?:[|;\n]|\s\/\s|,|\s+or\s+)\s*/i:/\s*(?:[|;\n]|\s\/\s|\s+or\s+)\s*/i).map(v=>v.trim().replace(/\s+/g,' ')).filter(v=>v&&!/^(?:not provided|unknown|n\/a|multiple(?: locations?)?)$/i.test(v));
 const unique=(values:string[])=>{const seen=new Set<string>();return values.filter(v=>{const key=v.toLowerCase();if(seen.has(key))return false;seen.add(key);return true;});};
 const saved=unique(split(property.location||''));
 if(saved.length>1)return {label:'Multiple locations',details:saved.join(' · ')};
 // Only explicit location labels count; nearby landmarks and contact addresses do not.
 const raw=(property.rawText||'').normalize('NFKC');
 const labeled:string[]=[];
 for(const line of raw.split('\n')){
  const match=line.match(/^\s*(?:[📍•*\-]\s*)?(locations?|property locations?|available locations?)\s*:\s*(.+)$/i);
  if(match)labeled.push(...split(match[2],/locations$/i.test(match[1])));
 }
 const names=unique(labeled);
 if(names.length>1)return {label:'Multiple locations',details:names.join(' · ')};
 if(/^(?:multiple|multiple locations)$/i.test((property.location||'').trim())||/\b(?:multiple|several|various)\s+locations\b/i.test(raw))return {label:'Multiple locations',details:'See available locations in full details'};
 return null;
}

export function cardAddress(property:{location?:string;rawText?:string}){const options=listingLocationOptions(property);return options?options.label+' — '+options.details:property.location||'Address not provided';}
