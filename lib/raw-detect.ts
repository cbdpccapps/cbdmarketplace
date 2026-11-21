/**
 * Extra readers for "Add Raw Property": lease and selling rates, bedrooms and size, written the many ways
 * colleagues paste them (bold Facebook text, Taglish, "P85k/mo", "28M", "2BR", "studio", "1.2 hectares").
 */
const T = (s: string) => String(s || '').normalize('NFKC').replace(/\r/g, '');
const MONEY = String.raw`(?:₱|php|\bp)\s*\d[\d,]*(?:\.\d+)?\s*(?:million|mil|m|k|thousand)?\b|\b\d[\d,]*(?:\.\d+)?\s*(?:million|mil|m)\b(?!\s*(?:sq|m2|²))|\b\d{1,3}(?:\.\d+)?\s*k\b|\b\d[\d,]*(?:\.\d+)?(?=\s*(?:\/|per)\s*(?:sqm|sq\.?\s*m|month|mo)\b)`;
const PER = String.raw`(?:\s*(?:\/|per|a)\s*(?:month|mo\.?|mos|monthly|sqm|sq\.?\s*m|square meter)\b|\s+monthly\b)?`;
const moneyRe = () => new RegExp(`(${MONEY})(${PER})`, 'gi');

/** "₱85k/mo" -> "₱85,000 / month"; "28M" -> "₱28,000,000". */
export function tidyMoney(amount: string, per = ''): string {
  const m = amount.match(/(\d[\d,]*(?:\.\d+)?)\s*(million|mil|m|k|thousand)?/i);
  if (!m) return amount.trim();
  let n = Number(m[1].replace(/,/g, ''));
  const u = (m[2] || '').toLowerCase();
  if (u === 'k' || u === 'thousand') n *= 1e3; else if (u) n *= 1e6;
  const p = per.toLowerCase();
  const unit = /sq|square/.test(p) ? ' / sqm' : /mo|month/.test(p) ? ' / month' : '';
  return '₱' + n.toLocaleString('en-US', { maximumFractionDigits: 2 }) + unit;
}

const LEASE_LABEL = /\b(monthly rent(al)?|rental rate|lease rate|rent(al)?|leasing rate|monthly|per month|for (lease|rent))\b|\/\s*(mo|month)\b|upa|renta/i;
const SALE_LABEL = /\b(selling price|sale price|asking price|selling|for sale|price|tcp|total contract price|net price|cash price|buy)\b|benta/i;

/** Lease and selling rates read line by line; a line's own label decides which one it is. */
export function detectRates(raw: string): { lease: string; sale: string } {
  let lease = '', sale = '';
  const lines = T(raw).split('\n').map(l => l.trim()).filter(Boolean);
  // a post that never mentions leasing: per-sqm figures are selling rates
  const saleOnly = !/\b(lease|leasing|rent|rental|monthly|per month)\b|\/\s*mo/i.test(raw) && /\b(sale|selling|benta)\b/i.test(raw);
  lines.forEach((line, i) => {
    const label = /^[^\d₱]*$/.test(line) && lines[i + 1] ? line : '';   // label on its own line, figure on the next
    const text = label ? `${label} ${lines[i + 1]}` : line;
    const head = text.split(/[₱\d]/)[0];
    // charges are not the rate, unless the label also says it is the price ("Price including VAT")
    if (/\b(dues|cusa|association|deposit|advance|parking|vat|commission|fee)\b/i.test(head) && !/\b(price|rate|rent(al)?|tcp)\b/i.test(head)) return;
    for (const m of text.matchAll(moneyRe())) {
      const value = tidyMoney(m[1], m[2]);
      if (Number(value.replace(/[^\d.]/g, '')) < 1000 && !/sqm/.test(value)) continue;
      const before = text.slice(0, m.index);
      const saleLabel = /\b(selling|sale|tcp|asking)\b/i.test(before);
      const isLease = /\/ month/.test(value) || (!saleOnly && !saleLabel && (/\/ sqm/.test(value) || LEASE_LABEL.test(before)));
      if (isLease) { if (!lease) lease = value.includes('/') ? value : value + ' / month'; } else if (SALE_LABEL.test(before) || Number(value.replace(/[^\d.]/g, '')) >= 1e6) { if (!sale) sale = value; }
      break;
    }
  });
  return { lease, sale };
}

const WORDNUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, isa: 1, dalawa: 2, tatlo: 3, apat: 4 };
/** "2BR", "two-bedroom", "2 bedrooms + den", "studio" -> "2", "2", "2", "Studio". '' when unknown. */
export function detectBedrooms(...texts: string[]): string {
  const t = T(texts.join('\n')).toLowerCase();
  const m = t.match(/\b(\d{1,2}|one|two|three|four|five|six|seven|eight|isa|dalawa|tatlo|apat)\s*[- ]?\s*(?:bedrooms?|bed rooms?|beds?|br|bdr|kwarto)\b/);
  if (m) return String(WORDNUM[m[1]] ?? Number(m[1]));
  if (/\bstudio\s*(unit|type|condo|apartment)?\b/.test(t) && !/\b(photo|recording|art|dance|yoga|cbd) studio\b/.test(t)) return 'Studio';
  return '';
}

/** Floor or lot size with its unit, preferring the label that fits the category. */
export function detectSize(raw: string, preferLot = false): string {
  const t = T(raw);
  const unit = String.raw`(?:sq\.?\s*m\.?|sqm\.?|sqms|square\s*met(?:er|re)s?|m²|m2|平方米)`;
  const labeled = (lab: string) => t.match(new RegExp(`(?:${lab})\\s*(?:area|size)?\\s*[:：=-]?\\s*(?:approx\\.?\\s*)?(\\d[\\d,]*(?:\\.\\d+)?)\\s*${unit}`, 'i'));
  const floor = labeled('floor|unit|gross floor|net floor|usable|leasable|built[- ]?up');
  const lot = labeled('lot|land');
  const pick = preferLot ? lot || floor : floor || lot;
  if (pick) return `${Number(pick[1].replace(/,/g, '')).toLocaleString('en-US', { maximumFractionDigits: 2 })} sqm`;
  const ha = t.match(/(\d[\d,]*(?:\.\d+)?)\s*(?:hectares?|has?\b)/i);
  if (ha && /hectare|\bha\b/i.test(ha[0])) return `${ha[1]} hectares`;
  const any = t.match(new RegExp(`(\\d[\\d,]*(?:\\.\\d+)?)\\s*${unit}`, 'i'));
  return any ? `${Number(any[1].replace(/,/g, '')).toLocaleString('en-US', { maximumFractionDigits: 2 })} sqm` : '';
}
