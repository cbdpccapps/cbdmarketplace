/**
 * One naming standard for listing categories and property types.
 * "Condominium Unit", "Residential Condo", "2-BEDROOM CONDO" and "condominium" are all one type: Condominium.
 * Bedrooms live in the bedrooms field, adjectives ("Luxury", "Brand-New", "Two-Storey") are dropped from the type.
 * Categories are checked against the type, title and raw details so a condo saved under Commercial is caught.
 */
export const CATEGORIES = ['Residential Condominium', 'House and Lot', 'Office Space', 'Commercial', 'Warehouse', 'Lot Only', 'Building', 'Resort', 'Island'] as const;
export type Category = (typeof CATEGORIES)[number];

/** Standard property types and the category each one belongs to. */
export const PROPERTY_TYPES: Record<string, Category> = {
  'Condominium': 'Residential Condominium',
  'Penthouse': 'Residential Condominium',
  'House and Lot': 'House and Lot',
  'Townhouse': 'House and Lot',
  'Office Space': 'Office Space',
  'Commercial Space': 'Commercial',
  'Warehouse': 'Warehouse',
  'Residential Lot': 'Lot Only',
  'Commercial Lot': 'Lot Only',
  'Industrial Lot': 'Lot Only',
  'Agricultural Lot': 'Lot Only',
  'Vacant Lot': 'Lot Only',
  'Building': 'Building',
  'Resort': 'Resort',
  'Island': 'Island',
};
export const DEFAULT_TYPE: Record<Category, string> = {
  'Residential Condominium': 'Condominium', 'House and Lot': 'House and Lot', 'Office Space': 'Office Space', 'Commercial': 'Commercial Space',
  'Warehouse': 'Warehouse', 'Lot Only': 'Vacant Lot', 'Building': 'Building', 'Resort': 'Resort', 'Island': 'Island',
};

const norm = (s?: string) => String(s || '').normalize('NFKC').toLowerCase().replace(/[‐-―]/g, '-').replace(/&/g, ' and ').replace(/\s+/g, ' ').trim();

/** Map any written type to a standard type, or '' when the text does not name one. */
export function standardType(type?: string): string {
  const t = norm(type);
  if (!t || t === 'not provided' || t.length > 90) return '';
  if (/\b(private )?island\b/.test(t)) return 'Island';
  if (/\bresort\b/.test(t)) return 'Resort';
  if (/\b(lots?|land)\b/.test(t) && !/house (and )?lot|parking lot|building (and )?lot/.test(t)) {
    if (/agri|farm/.test(t)) return 'Agricultural Lot';
    if (/industrial/.test(t)) return 'Industrial Lot';
    if (/commercial|mixed[- ]use|development/.test(t)) return 'Commercial Lot';
    if (/residential/.test(t)) return 'Residential Lot';
    return 'Vacant Lot';
  }
  if (/\bwarehouse|logistics|cold storage|factory\b/.test(t)) return 'Warehouse';
  if (/\b(building|hostel|hospital|dormitory)\b/.test(t) && !/\bunit\b/.test(t)) return 'Building';
  if (/\bpenthouse\b/.test(t)) return 'Penthouse';
  if (/\btown ?house\b/.test(t)) return 'Townhouse';
  if (/house (and )?lot|\bhouse\b|bungalow|\bvilla\b|mansion|duplex house|single detached/.test(t)) return 'House and Lot';
  if (/\b(condo|condominium|residential unit|apartment|studio( unit)?|loft|\d\s*-?\s*(bed(room)?s?|br)\b|one[- ]bedroom|two[- ]bedroom|three[- ]bedroom)\b/.test(t)) return 'Condominium';
  if (/\boffice|cowork|bpo|seat lease\b/.test(t)) return 'Office Space';
  if (/\b(commercial|retail|showroom|store|shop|restaurant|f and b|kiosk|stall)\b/.test(t)) return 'Commercial Space';
  return '';
}

/* raw-detail indicators per category, with weights */
const SIGNALS: [Category, RegExp, number][] = [
  ['Residential Condominium', /\bcondo(minium)?s?\b/g, 3],
  ['Residential Condominium', /\bstudio unit\b|\bpenthouse\b|\bcondo unit\b/g, 3],
  ['Residential Condominium', /\b(\d|one|two|three|four)\s*-?\s*(bed(room)?s?|br)\b|\b(corner|high[- ]floor|mid[- ]floor|end) unit\b|\b\d+(st|nd|rd|th) floor\b/g, 2],
  ['Residential Condominium', /\b(association dues|condo dues|maid'?s room|balcony|amenities|swimming pool|residences?)\b/g, 1],
  ['House and Lot', /\bhouse (and|&) lot\b|\bbungalow\b|\btown ?house\b|\b(standalone|detached|split[- ]level|stor(e)?y) house\b|\bsingle detached\b/g, 3],
  ['House and Lot', /\b(subdivision|village|gated community|garage|lot area)\b/g, 1],
  ['House and Lot', /\bhouse\b/g, 3],
  ['Office Space', /\boffice (condo|unit)s?\b/g, 5],
  ['Office Space', /\boffice space\b|\bworkstations?\b|\bseats?\b|\bpeza\b|\bbpo\b|\bcusa\b|\bfitted office\b|\bbare shell\b|\bwarm shell\b|\bhandover\b/g, 2],
  ['Commercial', /\b(retail|commercial space|commercial unit|storefront|shop space|restaurant|f ?(and|&) ?b|food (use|business)|showroom|kiosk|frontage|ground floor commercial|foot traffic)\b/g, 2],
  ['Warehouse', /\bwarehouse\b|\bceiling height\b|\bloading (bay|dock)s?\b|\btruck access\b|\b40[- ]?(footer|ft)\b|\blogistics\b|\bindustrial (park|estate)\b/g, 3],
  ['Lot Only', /\b(vacant|raw|residential|commercial|industrial|agricultural|farm) (lot|land)s?\b|\blot only\b|\bhectares?\b|\bper sqm lot\b/g, 3],
  ['Building', /\b(whole|entire|commercial|office|apartment|mixed[- ]use) building\b|\b\d+[- ]stor(e)?y building\b/g, 3],
  ['Resort', /\bresort\b/g, 3],
  ['Island', /\bprivate island\b|\bisland (property|for sale)\b/g, 4],
];

export type CategoryCheck = { category: Category | ''; type: string; confidence: 'type' | 'strong' | 'weak' | 'none'; scores: Partial<Record<Category, number>> };

/** Read the category the listing really belongs to: the standard type first, then the title, then the raw details. */
export function detectCategory(p: { type?: string; title?: string; rawText?: string; description?: string }): CategoryCheck {
  const type = standardType(p.type);
  const scores: Partial<Record<Category, number>> = {};
  const add = (text: string, k: number) => { const t = norm(text); for (const [c, re, w] of SIGNALS) { const n = (t.match(re) || []).length; if (n) scores[c] = (scores[c] || 0) + Math.min(n, 3) * w * k; } };
  add(p.title || '', 2); add(p.rawText || p.description || '', 1);
  const ranked = (Object.entries(scores) as [Category, number][]).sort((a, b) => b[1] - a[1]);
  if (type) {
    // a wrong saved type (a 3BR condo saved as "Building") is overruled only by clear raw evidence
    const tc = PROPERTY_TYPES[type], top = ranked[0];
    if (top && top[0] !== tc && top[1] >= 12 && (scores[tc] || 0) * 4 <= top[1]) return { category: top[0], type: DEFAULT_TYPE[top[0]], confidence: 'strong', scores };
    return { category: tc, type, confidence: 'type', scores };
  }
  const titleType = standardType(p.title);
  if (titleType) return { category: PROPERTY_TYPES[titleType], type: titleType, confidence: 'strong', scores };
  if (!ranked.length) return { category: '', type: '', confidence: 'none', scores };
  const [top, second] = ranked;
  const strong = top[1] >= 6 && (!second || top[1] >= second[1] * 2);
  return { category: top[0], type: DEFAULT_TYPE[top[0]], confidence: strong ? 'strong' : 'weak', scores };
}

/** Category and type to show and save: a clear type or strong raw evidence wins over a mistaken saved category. */
export function standardizeListing(p: { category?: string; type?: string; title?: string; rawText?: string; description?: string }) {
  const saved = (p.category === 'Residential' ? 'Residential Condominium' : p.category || '') as Category | '';
  const found = detectCategory(p);
  const savedOk = CATEGORIES.includes(saved as Category);
  let category: Category | '' = savedOk ? saved : '';
  if (found.confidence === 'type' || found.confidence === 'strong' || !category) category = found.category || category;
  const type = found.type && PROPERTY_TYPES[found.type] === category ? found.type : category ? DEFAULT_TYPE[category] : (found.type || '');
  return { category, type, changedCategory: !!category && category !== saved, changedType: type !== String(p.type || '').trim(), evidence: found };
}
