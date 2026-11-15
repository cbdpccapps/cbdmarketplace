import { projectNames } from './project-names.js';
import { headlineProject, notAProject } from './place-detect';

type ProjectSource = { title: string; location: string; rawText?: string; description?: string; projectName?: string };

function projectKey(value: string) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/\bbay\s+suites\b/g, 'baysuites').replace(/\bpark\s+suites\b/g, 'parksuites')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}
const knownProjects = projectNames.map((name) => ({ name, key: projectKey(name) }))
  .sort((a, b) => b.key.length - a.key.length);

function knownProject(title: string) {
  // Evaluate headline clauses separately to reject nearby landmarks, not the actual project.
  const clauses = title.normalize('NFKC').split(/[|·,;–—\n]/);
  for (const project of knownProjects) {
    if (clauses.some((clause) => !/\b(?:near|nearby|beside|walking distance|across from|close to)\b/i.test(clause) &&
      ` ${projectKey(clause)} `.includes(` ${project.key} `))) return project.name;
  }
  return '';
}

const ACRONYMS = /\b(?:sm|smdc|bgc|adb|pse|hsbc|bpi|rcbc|gt|lkg|dmci|moa|peza|bsa|ayala|it)\b/gi;
/** Display fix for saved names: "DasmariñAs Village" -> "Dasmariñas Village", "Sm Aura" -> "SM Aura". */
export function tidyProjectName(value: string) {
  let name = value.normalize('NFC').replace(/\s+/g, ' ').trim();
  name = name.replace(/([ñÑáéíóúü])([A-Z])(?=[a-z])/g, (_, a: string, b: string) => a + b.toLowerCase());
  return name.replace(ACRONYMS, (w) => /^(?:ayala)$/i.test(w) ? 'Ayala' : w.toUpperCase());
}

function cleanProjectName(value: string, location: string) {
  const name = value.replace(/^[\s\p{So}\p{Sk}•◆◇◽️🔹:–—-]+/gu, '').replace(/^(?:located\s+)?(?:in|at|inside|within)\s+/i, '').trim();
  if (!name || name.length > 100 || name.toLowerCase() === location.toLowerCase() ||
    /^(?:not provided|n\/a|for sale|for lease|for rent|condo(?:minium)?(?: unit)?|residential|office space|house and lot)$/i.test(name) ||
    /\b(?:near|beside|walking distance|across from)\b/i.test(name) ||
    // Business districts, not buildings: "Salcedo Village Makati" is where the condo is.
    /^(?:salcedo|legaspi|legazpi)\s+village\b/i.test(name)) return '';
  return tidyProjectName(name === name.toUpperCase()
    ? name.toLowerCase().replace(/(?<![\p{L}\p{N}'’])\p{L}/gu, (letter) => letter.toUpperCase())
    : name);
}

export function detectProjectName(property: ProjectSource) {
  if (property.projectName?.trim()) return tidyProjectName(property.projectName);
  const normalize = (text: string) => text.normalize('NFKC');
  const location = normalize(property.location || '');
  const titleProject = knownProject(property.title);
  if (titleProject) return titleProject;
  // Explicit building/project labels are strongest evidence, including pasted bold text.
  for (const text of [property.rawText || '', property.description || '', property.title]) {
    const labeled = normalize(text).matchAll(/(?:^|[\n•◆◇◽🔹|·])\s*(?:building(?: name)?|project(?: name)?|development(?: name)?|condominium(?: name)?)\s*:\s*([^\n•◆◇◽🔹|·]+)/giu);
    for (const match of labeled) {
      const name = cleanProjectName(match[1].split(/,|\s+[–—]\s+/)[0], location);
      if (name) return knownProject(name) || name;
    }
  }
  // CBD headline: "… – SM AURA TOWER, BGC" names the building right after the dash.
  const fromHeadline = cleanProjectName(headlineProject(property.title), location);
  if (fromHeadline) return knownProject(fromHeadline) || fromHeadline;
  // Infer from the headline only, so nearby landmarks in the description aren't mislabeled.
  const parts = normalize(property.title).split(/\s*[|·–—,@]\s*|\s+(?:at|in)\s+/i);
  for (const part of parts) {
    const candidate = part
      .replace(/^.*?\b(?:for sale|for lease|for rent)\b\s*[:/-]?\s*/i, '')
      .replace(/^(?:(?:\d+\s*(?:br|bedrooms?|sqm)|studio|condo(?:minium)?|unit|fully furnished|furnished|unfurnished)\s*[:/-]?\s*)+/i, '')
      .replace(/\s+(?:\d+\s*(?:br|bedrooms?|sqm)|for sale|for lease|for rent)\b.*$/i, '');
    const name = cleanProjectName(candidate, location);
    if (name && !notAProject(name) && /\b(?:residences?|residenc[ey]|towers?|place|serendra|meridien|(?:bay|park)?suites?|gardens?|heights|villages?|subdivisions?|estates?|park avenue|the infinity|plaza|cent(?:er|re)|building|bldg|square|mansion|court|lofts?|homes|manor|commons|exchange|hub)\b/i.test(name) &&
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
