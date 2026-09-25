// Transcribed from the supplied CBD reports, not a live market feed.
export const demandByType = [
  { label: 'Condo', count: 122 }, { label: 'Apartment', count: 28 },
  { label: 'Residential Unit', count: 25 }, { label: 'Warehouse / Industrial', count: 21 },
  { label: 'House & Lot', count: 18 }, { label: 'Commercial / Retail', count: 15 },
  { label: 'Lot / Land', count: 14 }, { label: 'Other Real Estate', count: 10 },
];
export const demandByProject = [
  { label: 'Two Serendra', count: 6 }, { label: 'Uptown Parksuites', count: 5 },
  { label: 'Serendra (unspecified)', count: 5 }, { label: 'Proscenium', count: 4 },
  { label: 'Park Triangle', count: 3 }, { label: 'Grand Hyatt', count: 3 },
  { label: 'One Serendra', count: 2 }, { label: 'Forbeswood Parklane', count: 2 },
];
export type MarketListing = {
  id: number; title: string; location: string; category: string; type: string;
  projectName?: string; price: number; priceLabel: string; area: number;
  transaction: string; status?: string; locked?: boolean; sample?: boolean; source?: string;
  image: string;
};
const key = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const includes = (s: string, word: string) => ` ${key(s)} `.includes(` ${key(word)} `);
export function marketSegment(p: MarketListing) {
  const category = key(p.category);
  if (category === 'residential condominium') return 'Condo';
  if (category === 'warehouse') return 'Warehouse / Industrial';
  if (category === 'house and lot') return 'House & Lot';
  if (category === 'lot only') return 'Lot / Land';
  if (category === 'commercial' || (category === 'building' && /commercial|retail/i.test(p.type))) return 'Commercial / Retail';
  return '';
}
export function rankMarketListings<T extends MarketListing>(listings: T[], transaction = 'All') {
  return listings.filter(p => !p.sample && !p.source && !p.locked &&
    key(p.status || '') === 'active' && (transaction === 'All' || p.transaction === transaction))
    .map(p => {
      const segment = marketSegment(p);
      const count = demandByType.find(d => d.label === segment)?.count || 0;
      const project = key(p.projectName || '');
      // Exact named families only: unspecified Serendra demand is never added to a named tower.
      const named = segment === 'Condo' ? demandByProject.find(d => d.label !== 'Serendra (unspecified)' && includes(project, d.label)) : undefined;
      const location = p.location.replace(/metro\s+manila/ig, '');
      const cbd = ['BGC', 'Bonifacio Global City', 'Makati'].some(s => includes(location, s));
      const industrialArea = ['Cavite', 'Manila', 'Bulacan', 'Quezon City', 'Pasay', 'Muntinlupa', 'Mandaue', 'Tanza'].some(s => includes(location, s));
      const premium = ['Forbes Park', 'Bel Air', 'San Lorenzo', 'Ayala Alabang'].some(s => includes(project, s));
      const geoMatch = segment === 'Condo' ? cbd : ['Warehouse / Industrial', 'Lot / Land'].includes(segment) ? industrialArea : segment === 'House & Lot' && premium;
      const repeat = segment === 'Condo' && (cbd || includes(project, 'Serendra') || includes(project, 'Garden Towers'));
      const validLocation = location.trim() && !/not provided|not stated|unknown/i.test(location);
      const parts = [
        { label: 'Property-type demand', points: Math.round(count / 122 * 35), max: 35, reason: count ? `${count} unique ${segment.toLowerCase()} opportunities in the latest report.` : 'No separate count for this property type in the published top-category chart.' },
        { label: 'Named-project demand', points: named ? Math.round(named.count / 6 * 25) : 0, max: 25, reason: named ? `${named.label}: ${named.count} unique opportunities in the named-project chart.` : 'No matching project in the report’s eight-project chart; zero points does not mean no demand.' },
        { label: 'Location signal', points: geoMatch ? 15 : 0, max: 15, reason: geoMatch ? segment === 'Condo' ? 'BGC/Makati account for 75 combined condo location mentions.' : segment === 'House & Lot' ? 'This village is named in the latest premium-house demand direction.' : 'This location appears in the latest warehouse/land location chart.' : 'No matching location signal used in this ranking.' },
        { label: 'Recurring demand', points: repeat ? 10 : 0, max: 10, reason: repeat ? 'BGC/Makati and the Serendra/Garden Towers themes recur in the earlier September reports.' : 'No recurring signal credited by this scoring method.' },
        { label: 'Listing information', points: (p.price > 0 ? 5 : 0) + (p.area > 0 ? 5 : 0) + (validLocation ? 5 : 0), max: 15, reason: '5 points each for a stated price, area and location. These fields are not availability verification.' },
      ];
      const gaps = [!p.price && 'Confirm price', !p.area && 'Confirm area', !validLocation && 'Confirm location'].filter(Boolean) as string[];
      return { property: p, segment, count, named, parts, gaps, score: parts.reduce((sum, x) => sum + x.points, 0) };
    }).filter(x => x.count > 0).sort((a,b) => b.score - a.score || a.property.id - b.property.id).slice(0,5);
}
