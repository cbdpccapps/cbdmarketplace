import {listingTransactions} from './listing-transactions';
import {formatPropertyPrice} from './property-price';
type RateProperty={transaction?:string;title?:string;rawText?:string;price?:number;priceLabel?:string;area?:number};
export function listingRates(p:RateProperty){
 const transactions=listingTransactions(p);
 const text=(p.rawText||'').normalize('NFKC');
 const lines=text.split(/\r?\n|;|(?=\b(?:selling price|sale price|rental rate|lease rate|leasing rate)\s*:)/i);
 const labels={ 'For Sale':/(?:selling\s*(?:price|rate)|sale\s*price|price\s*for\s*sale|for\s*sale)\s*[:=\-–]?\s*/i, 'For Lease':/(?:(?:rental|rent|lease|leasing)\s*(?:rate|price)|rent|price\s*for\s*(?:rent|lease)|for\s*(?:lease|rent))\s*[:=\-–]?\s*/i };
 return transactions.map(transaction=>{
  // The editable price belongs to the listing's selected transaction. Raw text
  // remains a fallback and may supply the other rate for a dual-intent listing.
  if((transactions.length===1||transaction===p.transaction)&&((p.price||0)>0||/\d/.test(p.priceLabel||'')))return {transaction,label:formatPropertyPrice({...p,transaction})};
  let quote='';
  for(let i=0;i<lines.length;i++){
   const match=labels[transaction].exec(lines[i]);if(!match)continue;
   if(/income|tenanted|currently rented|previous|formerly|not for|no longer/i.test(lines[i]))continue;
   let tail=lines[i].slice(match.index+match[0].length).trim();
   // A heading can be followed by a currency amount on the next line.
   if(!tail||/^[\s🔹◽️:—-]*$/u.test(tail))tail=(lines[i+1]||'').trim();
   tail=tail.replace(/^[\s◽️🔹•▪]+/u,'');
   // Reject titles such as "FOR SALE | 2BR ..." as prices.
   if(!/^(?:₱|PHP\b|P(?=\s*\d)|US\$|USD\b|\$)\s*\d/i.test(tail)&&!(/price|rate|^rent$/i.test(match[0].trim())&&/^\d[\d,.]*\s*(?:[BMK]\b|million\b|thousand\b|\/|per\b|NET\b|GROSS\b|$)/i.test(tail)))continue;
   quote=tail.split(/\s+(?:\||\/)\s+(?=(?:for )?(?:sale|lease|rent)\b)/i)[0];break;
  }
  return {transaction,label:quote?formatPropertyPrice({priceLabel:quote,area:p.area,transaction}):transactions.length===1?formatPropertyPrice({...p,transaction}):'Ask property manager for price'};
 });
}
