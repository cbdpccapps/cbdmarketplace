type Source={transaction?:string;title?:string;rawText?:string};
type Transaction='For Sale'|'For Lease';

// Read explicit offers, not investment income, tenant history or nearby listings.
function offers(source:string):Transaction[]{
 const text=source.normalize('NFKC').toLowerCase();
 let sale=false,lease=false;
 for(let line of text.split(/[\n\r;.!?]/)){
  line=line.replace(/\b(?:not|no longer|unavailable)\s+(?:available\s+)?(?:for\s+)?(?:sale|lease|rent)\b/g,'');
  const dual=/\b(?:for\s+)?(?:sale\s*(?:\/|&|and|or)\s*(?:for\s+)?(?:lease|rent)|(?:lease|rent)\s*(?:\/|&|and|or)\s*(?:for\s+)?sale)\b/.test(line);
  if(dual){sale=true;lease=true;}
  if(/\bfor\s+sale\b|\b(?:selling|sale)\s+price\s*[:=]|出售/.test(line))sale=true;
  if(/\bfor\s+(?:lease|rent)\b|\b(?:rental|lease|leasing)\s+(?:rate|price)\s*[:=]|出租/.test(line))lease=true;
 }
 return [...(sale?['For Sale' as const]:[]),...(lease?['For Lease' as const]:[])];
}
export function listingTransactions(p:Source):Transaction[]{
 const raw=offers(p.rawText||'');if(raw.length)return raw;
 const title=offers(p.title||'');if(title.length)return title;
 return p.transaction==='For Lease'?['For Lease']:['For Sale'];
}
export function listingTransactionLabel(p:Source){return listingTransactions(p).join(' / ');}
export function matchesListingTransaction(p:Source,filter:string){return filter==='All'||listingTransactions(p).some(value=>value===filter);}
