/** Extract counts only: parking prices, floor numbers and sqm are not slots. */
export function extractParkingSlots(source: string): number | null {
  const words: Record<string, number> = {one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twelve:12};
  const text = source.normalize('NFKC').replaceAll('\r', '').toLowerCase().replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve)\b/g, word => String(words[word]));
  const parking = '(?:parking|car[ -]?parks?|carports?|停车位|车位)';
  const number = '(\\d[\\d,]*)';
  const patterns = [
    new RegExp(`(?<![\\d,.₱])\\b${number}\\s*[- ]?(?:(?:designated|dedicated|covered|spacious|reserved|allocated)\\s+)*(?:car[ -]+)?${parking}\\b`, 'g'),
    new RegExp(`${parking}\\s*(?:(?:slots?|spaces?|allocation|capacity)\\s*)?(?:[:=–-]\\s*)?${number}(?![\\d,.])(?:\\s*(?:slots?|spaces?|cars?|vehicles?)\\b|(?=\\s*(?:$|\\n)))`, 'g'),
    new RegExp(`${parking}(?:\\s+(?:space|spaces|capacity))?\\s+for\\s+${number}\\s*(?:cars?|vehicles?)\\b`, 'g'),
  ].map(pattern => new RegExp(pattern.source.replaceAll('\\s', '[ \\t]'), 'g'));
  const counts: number[] = [];
  for (const pattern of patterns) for (const match of text.matchAll(pattern)) {
    const before = text.slice(Math.max(0, match.index! - 12), match.index);
    const after = text.slice(match.index! + match[0].length);
    if (/(?:₱|php|pesos?|\bp)\s*$/i.test(before) || /^\s*(?:\/|per\b|sqm\b|sq\.?\s*m\b|m²|%)/i.test(after)) continue;
    const count = Number(match[1].replaceAll(',', ''));
    if (Number.isSafeInteger(count) && count >= 0) counts.push(count);
  }
  // Repeated mentions in a description do not represent additional slots.
  if (counts.length) return Math.max(...counts);
  if (/\b(?:no|without|zero)\s+(?:car\s+)?parking\b|parking\s*:\s*(?:none|not included|no\b)/i.test(text)) return 0;
  return null;
}

/** Repair imported fee values on read without replacing valid manually entered counts. */
export function listingParkingSlots(p: {parking?: number; rawText?: string; description?: string; title?: string}): number {
  const source = [p.rawText, p.description, p.title].filter(Boolean).join('\n').normalize('NFKC');
  const count = extractParkingSlots(source);
  const stored = Number(p.parking) || 0;
  if (stored <= 0 || !Number.isSafeInteger(stored)) return count ?? 0;
  const amounts = [...source.matchAll(/(?:₱|\bphp|\bpesos?|\bp)\s*([\d,]+(?:\.\d+)?)/gi)].map(m=>Number(m[1].replaceAll(',', '')));
  for (const line of source.split(/\n/).filter(line=>/parking/i.test(line))) {
    for (const m of line.matchAll(/([\d,]+(?:\.\d+)?)\s*(?:\/\s*(?:slot|month|mo)|per\s+(?:slot|month)|pesos)/gi)) amounts.push(Number(m[1].replaceAll(',', '')));
  }
  if (stored !== count && amounts.includes(stored)) return count ?? 0;
  return stored;
}
