export function furnishingChoices(category: string) {
  if (['Lot Only', 'Island'].includes(category)) return [];
  if (['Residential', 'Residential Condominium', 'House and Lot', 'Resort'].includes(category))
    return ['Fully furnished', 'Semi-furnished', 'Unfurnished', 'Bare'];
  if (['Office Space', 'Commercial', 'Warehouse', 'Building'].includes(category))
    return ['Fully fitted', 'Semi-fitted', 'Warm shell', 'Shell and core', 'Bare'];
  return ['Fully furnished', 'Semi-furnished', 'Unfurnished', 'Fully fitted', 'Semi-fitted', 'Warm shell', 'Shell and core', 'Bare'];
}
export function residentialFilters(category: string) {
  return ['All categories', 'Residential', 'Residential Condominium', 'House and Lot', 'Resort'].includes(category);
}
export function moneyValue(value: string) {
  const match = value.normalize('NFKC').match(/([0-9][0-9,]*(?:\.[0-9]+)?)\s*(million|thousand|[mk])?\b/i);
  if (!match) return 0;
  return Number(match[1].replaceAll(',', '')) * (/^(m|million)$/i.test(match[2] || '') ? 1e6 : /^(k|thousand)$/i.test(match[2] || '') ? 1e3 : 1);
}
export function frequentManagers(properties: { manager?: string }[], names: string[]) {
  const entries = new Map<string, { name: string; count: number }>();
  for (const name of [...properties.map((p) => p.manager || ''), ...names].flatMap(value=>value.split(/[;\n]+/))) {
    const clean = name.trim().replace(/\s+/g, ' ');
    if (!clean || clean === 'Not provided') continue;
    const key = clean.toLocaleLowerCase();
    const entry = entries.get(key) || { name: clean, count: 0 };
    entry.count += 1;
    entries.set(key, entry);
  }
  return [...entries.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).map((entry) => entry.name);
}
