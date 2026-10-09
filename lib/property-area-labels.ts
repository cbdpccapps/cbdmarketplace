/** Expand real-estate area abbreviations only when followed by a numeric size. */
export function expandAreaLabels(raw:string){
 return raw.normalize('NFKC').replace(/\b(F\.?A\.?|L\.?A\.?)\s*[:=\-]?\s*(?=\d)/gi,(_,label)=>`${label.replace(/\./g,'').toUpperCase()==='FA'?'Floor Area':'Lot Area'}: `).replace(/\s*[/|,]\s*(?=(?:Floor Area|Lot Area):)/gi,'\n');
}
