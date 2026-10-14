import {listingRates} from '../lib/listing-rates';
export function ListingRates({property}:{property:Parameters<typeof listingRates>[0]}){
 return <div className="listing-rate-lines">{listingRates(property).map(rate=><span key={rate.transaction}><b>{rate.transaction==='For Sale'?'Selling price':'Lease rate'}:</b> {rate.label}</span>)}</div>;
}
