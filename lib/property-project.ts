type ProjectSource = { title: string; location: string; rawText?: string; description?: string };

function cleanProjectName(value: string, location: string) {
  const name = value.replace(/^[\s\p{So}\p{Sk}•◆◇◽️🔹:–—-]+/gu, '').trim();
  if (!name || name.length > 100 || name.toLowerCase() === location.toLowerCase() ||
    /^(?:not provided|n\/a|for sale|for lease|for rent|condo(?:minium)?(?: unit)?|residential|office space|house and lot)$/i.test(name) ||
    /\b(?:near|beside|walking distance|across from)\b/i.test(name)) return '';
  return name === name.toUpperCase()
    ? name.toLowerCase().replace(/\b\p{L}/gu, (letter) => letter.toUpperCase())
    : name;
}

export function detectProjectName(property: ProjectSource) {
  const normalize = (text: string) => text.normalize('NFKC');
  const location = normalize(property.location || '');
  // Explicit building/project labels are strongest evidence, including pasted bold text.
  for (const text of [property.rawText || '', property.description || '', property.title]) {
    const labeled = normalize(text).matchAll(/(?:^|[\n•◆◇◽🔹|·])\s*(?:building(?: name)?|project(?: name)?|development(?: name)?|condominium(?: name)?)\s*:\s*([^\n•◆◇◽🔹|·]+)/giu);
    for (const match of labeled) {
      const name = cleanProjectName(match[1].split(/,|\s+[–—]\s+/)[0], location);
      if (name) return name;
    }
  }
  // Infer from the headline only, so nearby landmarks in the description aren't mislabeled.
  const parts = normalize(property.title).split(/\s*[|·–—,]\s*|\s+at\s+/i);
  for (const part of parts) {
    const candidate = part
      .replace(/^.*?\b(?:for sale|for lease|for rent)\b\s*[:/-]?\s*/i, '')
      .replace(/^(?:(?:\d+\s*(?:br|bedrooms?|sqm)|studio|condo(?:minium)?|unit|fully furnished|furnished|unfurnished)\s*[:/-]?\s*)+/i, '')
      .replace(/\s+(?:\d+\s*(?:br|bedrooms?|sqm)|for sale|for lease|for rent)\b.*$/i, '');
    const name = cleanProjectName(candidate, location);
    if (name && /\b(?:residences?|residenc[ey]|towers?|place|serendra|meridien|suites?|gardens?|heights|park avenue|the infinity)\b/i.test(name) &&
      !/\b(?:bedroom|condo|minium|sqm|lease|sale)\b/i.test(name)) return name;
  }
  return '';
}

export function matchesListingScope(property: { management?: boolean; owner: string }, scope: string, currentOwner: string) {
  if (scope === 'management') return Boolean(property.management);
  if (scope === 'other-users') return property.owner !== currentOwner;
  if (scope === 'non-management') return !property.management;
  return true;
}
