/** Remove internal follow-up instructions from client-facing documents. */
export function clientPrice(value:string){
 const cleaned=value.replace(/\s*[—–-]?\s*(?:please\s+)?confirm\b[^.;]*(?:manager)[^.;]*/gi,'').trim();
 return !cleaned||/ask.*manager|not provided|unknown/i.test(cleaned)?'Price upon request':cleaned;
}
export function clientAvailability(value?:string){
 return !value||/confirm|ask.*manager|not provided|unknown|^n\/a$|^[-—]$/i.test(value)?'':value;
}
