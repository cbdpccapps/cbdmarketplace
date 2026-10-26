/** Conservative display-only extraction; never changes matching or saved specifications. */
export function listingUnitOptions(property: { rawText?: string; type?: string; title?: string }) {
  const raw = (property.rawText || '').normalize('NFKC');
  const beds = new Set<number>();
  for (const line of raw.split(/\n/)) {
    if (/\b(?:no|not|without)\s+\d\s*(?:br|bed)|\b(?:near|nearby|looking for|wanted)\b/i.test(line)) continue;
    for (const match of line.matchAll(/\b([1-9])\s*[- ]?\s*(?:br|bedrooms?|beds?)\b/gi)) beds.add(Number(match[1]));
    const shared = line.match(/\b([1-9](?:\s*(?:,|\/|&|and|to|[-–])\s*[1-9])+)\s*(?:br|bedrooms?|beds?)\b/i);
    if (shared) for (const n of shared[1].match(/\d/g) || []) beds.add(Number(n));
  }
  const studio = /\bstudio\b/i.test(raw);
  const bedrooms = [...beds].sort((a,b)=>a-b).map(n=>`${n}BR`);
  if (studio) bedrooms.unshift('Studio');
  if (bedrooms.length > 1) return { label: 'Multiple unit options', details: bedrooms.join(' · ') };

  const commercial = /office|commercial|retail|warehouse/i.test(`${property.type || ''} ${property.title || ''}`);
  if (!commercial) return null;
  const sizes = new Set<number>();
  for (const line of raw.split(/\n/)) {
    // Land/building totals and prices are not individual available unit sizes.
    if (/\b(?:lot area|land area|total|cusa|rate|price|parking|leased|sold)\b|[₱]|\b(?:php|per sqm)\b/i.test(line)) continue;
    for (const match of line.matchAll(/\b([\d,]+(?:\.\d+)?)\s*(?:sqm|sq\.?\s*m\.?|m²)\b/gi)) {
      const size = Number(match[1].replaceAll(',', ''));
      if (size > 0) sizes.add(size);
    }
  }
  if (sizes.size > 1) return { label: 'Multiple space options', details: [...sizes].sort((a,b)=>a-b).map(n=>`${n.toLocaleString('en-US')} sqm`).join(' · ') };
  if (/\b(?:multiple|several|various)\s+(?:units|spaces|floors)|\b(?:units|spaces)\s+available|\bsubdivis(?:ible|ion)|\bcan be subdivided\b/i.test(raw))
    return { label: 'Multiple space options', details: /subdivis|subdivided/i.test(raw) ? 'Subdivisible · See available configurations' : 'See unit / floor options in full details' };
  return null;
}
