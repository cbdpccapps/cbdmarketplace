export function isLeasedListing(property: {status?: string}) {
  return property.status?.normalize('NFKC').trim().toLowerCase() === 'leased';
}
