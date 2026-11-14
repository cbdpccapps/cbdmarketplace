"use client";
import {matchesLocationFilter,listingLocationFilters} from "../lib/location-filter";
import {shortCardLocation} from '../lib/card-location';
import {ManagerInput} from './manager-input';
import {SelectedPdfDownload} from './selected-pdf-download';
import {managerNames,hasManager} from '../lib/listing-managers';
import {BufferedSearchInput,useSettledValue} from './responsive-input';
import {DuplicateProvider,DuplicateNotice,DuplicateInventoryCheck,SelectedListingMerge} from './duplicate-review';
import {ListingRates} from "./listing-rates";
import {editedPrice} from "../lib/edited-price";
import {InventoryCounts} from "./inventory-counts";
import {InventoryDownload} from "./inventory-download";
import {WorkspaceBrand} from "./workspace-brand";
import {AssistWithAI} from "./assist-with-ai";
import {expandAreaLabels} from "../lib/property-area-labels";
import {propertyPostTemplate, templateExtractionText} from "../lib/property-post-template";
import {PreferredLocations} from "./preferred-locations";
import {propertyCardTitle} from "../lib/card-title";
import {inventoryPrices} from "../lib/inventory-range";
import {InventoryRange} from "./inventory-range";
import {ListingPhotoCarousel} from "./listing-photo-carousel";
import {PropertyCover} from "./property-cover";
import {listingTransactions, listingTransactionLabel, matchesListingTransaction} from "../lib/listing-transactions";
import {OnePagerButton} from "./one-pager-button";
import {isLeasedListing} from "../lib/listing-availability";
import {compressVideo} from "../lib/compress-video";
import {MAX_VIDEO_BYTES,VIDEO_TYPES,normalizePastedMedia} from "../lib/listing-video";
import {ListingVideos} from "./listing-videos";
import { matchesPreferredLocation, bedroomRange, bedroomRangeLabel, matchesBedroomRange, extractRequirementPreferences, cleanPreferredProjects, samePreferredProject } from "../lib/requirement-preferences";

import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bath,
  BedDouble,
  Bell,
  Bot,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Clipboard,
  Palette,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  FileDown,
  FileSpreadsheet,
  Grid2X2,
  Image as ImageIcon,
  LayoutDashboard,
  Link2,
  List,
  Lock,
  LogOut,
  MapPin,
  Menu,
  MessageSquareText,
  MoreHorizontal,
  ParkingCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Smartphone,
  Star,
  Trash2,
  Unlock,
  Upload,
  UserRound,
  Users,
  WandSparkles,
  X,
} from "lucide-react";
import { strFromU8, unzipSync } from "fflate";
import { lazy, memo, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
const BusinessWorkspace=lazy(()=>import('./business-workspace'));
const CbdStudioWorkspace=lazy(()=>import('./cbd-studio-workspace'));
import { listingLink, listingLinkTarget } from "../lib/listing-links";
import { listingLocationOptions, cardAddress } from "../lib/location-options";
import { listingUnitOptions } from "../lib/unit-options";
import { detectProjectName, matchesListingScope } from "../lib/property-project";
import { extractParkingSlots } from "../lib/parking";
import { furnishingChoices, residentialFilters, moneyValue, frequentManagers } from "../lib/listing-fields";
import { MarketPriorities, ProjectInventoryDashboard } from "./market-priorities";
import {formatPropertyPrice, propertyPrice} from "../lib/property-price";
import {useMarketPeriod} from "./use-market-period";
import {marketDashboard, reportSelection} from "../lib/market-demand";

type View =
  | "business"
  | "studio"
  | "home"
  | "dashboard"
  | "add"
  | "marketplace"
  | "requirements"
  | "matches"
  | "analytics"
  | "users"
  | "settings";

const propertyCategories = [
  "Residential Condominium",
  "Office Space",
  "Commercial",
  "Warehouse",
  "Building",
  "House and Lot",
  "Lot Only",
  "Island",
  "Resort",
] as const;
type PropertyCategory = (typeof propertyCategories)[number] | "Residential";

type Property = {
  uploadedBy?: string;
  canEdit?: boolean;
  canEditPrivate?: boolean;
  projectName?: string;
  id: number;
  title: string;
  location: string;
  price: number;
  priceLabel: string;
  transaction: "For Lease" | "For Sale";
  category: PropertyCategory;
  type: string;
  area: number;
  beds?: number;
  baths?: number;
  parking: number;
  furnishing: string;
  intendedUse?: string;
  ceilingHeight?: number | null;
  truckAccess?: string;
  loadingBays?: number | null;
  powerRequirement?: string;
  officeComponent?: string;
  floodFree?: boolean | null;
  workstations?: number | null;
  privateRooms?: number | null;
  meetingRooms?: number | null;
  operatingHours?: string;
  backupPower?: string;
  frontage?: string;
  floorLevel?: string;
  foodUseAllowed?: boolean | null;
  availability: string;
  date: string;
  createdAt?: string;
  owner: string;
  locked: boolean;
  management?: boolean;
  relationship?: string;
  manager?: string;
  status?: string;
  sample?: boolean;
  image: string;
  videoUrl?: string;
  missing?: number;
  featured?: boolean;
  source?: "Lamudi" | "DotProperty" | "Facebook Marketplace";
  sourceUrl?: string;
  description: string;
  rawText?: string;
  ownerContact?: string;
  ownerContactPrivate?: boolean;
  commissionInfo?: string;
  commissionInfoPrivate?: boolean;
  internalNotes?: string;
  internalNotesPrivate?: boolean;
};

type Requirement = {
  id: number;
  client: string;
  need: string;
  transaction?: string;
  category?: string;
  type?: string;
  location: string;
  unitRequirement?: string;
  size?: string;
  furnishing?: string;
  bedrooms?: number | null;
  bedroomsMax?: number | null;
  preferredProjects?: string[];
  bathrooms?: number | null;
  parkingSpaces?: number | null;
  intendedUse?: string;
  ceilingHeight?: number | null;
  truckAccess?: string;
  loadingBays?: number | null;
  powerRequirement?: string;
  officeComponent?: string;
  floodFree?: boolean | null;
  workstations?: number | null;
  privateRooms?: number | null;
  meetingRooms?: number | null;
  operatingHours?: string;
  backupPower?: string;
  frontage?: string;
  floorLevel?: string;
  foodUseAllowed?: boolean | null;
  budget: string;
  move: string;
  leaseDuration?: string;
  notes?: string;
  maxBudget?: number | null;
  minArea?: number | null;
  maxArea?: number | null;
  status?: string;
  matches: number;
  hot: boolean;
  management?: boolean;
  clientStatus?: string;
  sample?: boolean;
  owner?: string;
  createdAt?: string;
  date?: string;
  rawText?: string;
  clientContact?: string;
  clientContactPrivate?: boolean;
  internalNotes?: string;
  internalNotesPrivate?: boolean;
  image?: string;
};

type Profile = { id: number; name: string; isAdmin?: boolean };
type ProfileSummary = Profile & { listings: number };

function recordTime(record: {
  createdAt?: string;
  date?: string;
  id: number;
  sample?: boolean;
}) {
  if (record.sample) return -record.id;
  const parsed = record.createdAt
    ? Date.parse(
        record.createdAt.replace(" ", "T") +
          (record.createdAt.includes("Z") || record.createdAt.includes("+")
            ? ""
            : "Z"),
      )
    : record.date
      ? Date.parse(record.date)
      : Number.NaN;
  return Number.isFinite(parsed) ? parsed : record.id;
}

function newestFirst<
  T extends { createdAt?: string; date?: string; id: number; sample?: boolean },
>(records: T[]) {
  return [...records].sort(
    (a, b) => recordTime(b) - recordTime(a) || b.id - a.id,
  );
}

function isRecentUpload(record: { createdAt?: string; sample?: boolean }) {
  if (record.sample || !record.createdAt) return false;
  const created = Date.parse(
    record.createdAt.replace(" ", "T") +
      (record.createdAt.includes("Z") || record.createdAt.includes("+")
        ? ""
        : "Z"),
  );
  return (
    Number.isFinite(created) && Date.now() - created <= 7 * 24 * 60 * 60 * 1000
  );
}

const propertySearchStopWords = new Set([
  "a",
  "an",
  "and",
  "at",
  "for",
  "in",
  "of",
  "on",
  "property",
  "the",
  "unit",
  "with",
]);
const writtenSearchNumbers: Record<string, string> = {
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
};

function normalizePropertySearch(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\bbonifacio\s+global\s+city\b|\bfort\s+bonifacio\b/g, " bgc ")
    .replace(/\bglobal\s+city\b/g, " bgc ")
    .replace(/\bhouse\s*(?:&|and)\s*lot\b|\bh\s*&\s*l\b/g, " house lot ")
    .replace(/\bfor\s+rent\b|\brental\b|\brent\b/g, " lease ")
    .replace(/\bfor\s+purchase\b|\bpurchase\b|\bbuy\b/g, " sale ")
    .replace(/\bcar\s*(?:park|parking|slot)s?\b|\bparking\s+slots?\b/g, " parking ")
    .replace(/\bfully\s+fitted\b|\bmove[ -]?in\s+ready\b/g, " fitted ")
    .replace(/\bfully\s+furnished\b|\bfull\s+furnished\b/g, " furnished ")
    .replace(/\b(?:warehouse|warehousing)\b/g, " warehouse ")
    .replace(/\b(?:office|workspace)\b/g, " office ")
    .replace(
      /\b(one|two|three|four|five|six)\b/g,
      (number) => writtenSearchNumbers[number] || number,
    )
    .replace(/\b(\d+)\s*(?:br|bed\s*rooms?|bedrooms?|beds?)\b/g, " $1 bedroom ")
    .replace(/\b(?:br|bed\s*rooms?|bedrooms?|beds?)\b/g, " bedroom ")
    .replace(
      /\b(\d+)\s*(?:tb|t\s*&\s*b|toilet\s*(?:and|&)\s*baths?|bath\s*rooms?|bathrooms?|baths?)\b/g,
      " $1 bathroom ",
    )
    .replace(
      /\b(?:tb|t\s*&\s*b|toilet\s*(?:and|&)\s*baths?|bath\s*rooms?|bathrooms?|baths?)\b/g,
      " bathroom ",
    )
    .replace(/\b(?:sq\.?\s*m\.?|sqm|square\s+meters?|m2|m²)\b/g, " sqm ")
    .replace(/\bcondos?\b|\bcondominiums?\b/g, " condominium ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function propertySearchEditDistance(left: string, right: string) {
  if (left === right) return 0;
  if (!left.length) return right.length;
  if (!right.length) return left.length;
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  let beforePrevious = [...previous];
  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    const current = [leftIndex];
    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      current[rightIndex] = Math.min(
        current[rightIndex - 1] + 1,
        previous[rightIndex] + 1,
        previous[rightIndex - 1] + (left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1),
      );
      if (
        leftIndex > 1 && rightIndex > 1 &&
        left[leftIndex - 1] === right[rightIndex - 2] &&
        left[leftIndex - 2] === right[rightIndex - 1]
      ) current[rightIndex] = Math.min(current[rightIndex], beforePrevious[rightIndex - 2] + 1);
    }
    beforePrevious = [...previous];
    previous.splice(0, previous.length, ...current);
  }
  return previous[right.length];
}

function propertySearchTokenMatches(queryToken: string, searchableToken: string) {
  if (/^\d+(?:\.\d+)?$/.test(queryToken)) return searchableToken === queryToken;
  if (
    searchableToken === queryToken ||
    searchableToken.startsWith(queryToken)
  ) return true;
  if (queryToken.length < 4 || searchableToken.length < 4) return false;
  const allowedEdits = Math.min(queryToken.length, searchableToken.length) >= 8 ? 2 : 1;
  if (Math.abs(queryToken.length - searchableToken.length) > allowedEdits) return false;
  return propertySearchEditDistance(queryToken, searchableToken) <= allowedEdits;
}

function propertySearchTokenQuality(queryToken: string, searchableToken: string) {
  if (queryToken === searchableToken) return 10;
  if (/^\d+(?:\.\d+)?$/.test(queryToken)) return 0;
  if (searchableToken.startsWith(queryToken)) return 8;
  if (
    queryToken.length >= 4 &&
    searchableToken.includes(queryToken)
  ) return 5;
  if (!propertySearchTokenMatches(queryToken, searchableToken)) return 0;
  return 3;
}

function canonicalPropertyCategory(
  category?: string,
  type?: string,
  rawText?: string,
): Exclude<PropertyCategory, "Residential"> | "Not provided" {
  const signal = normalizePropertySearch(`${type || ""} ${rawText || ""}`);
  const explicit = category || "";

  if (/\b(?:private island|island property|undeveloped island)\b/.test(signal))
    return "Island";
  if (/\b(?:resort|hotel resort|beach resort|farm resort)\b/.test(signal))
    return "Resort";
  if (/\b(?:house and lot|villa|mansion|house compound)\b/.test(signal))
    return "House and Lot";
  if (
    /\b(?:commercial building|office building|mixed use building|apartment building|industrial building|whole building|entire building)\b/.test(
      signal,
    )
  )
    return "Building";
  if (
    /\b(?:vacant lot|lot only|residential lot|commercial lot|industrial lot|agricultural lot|beachfront lot)\b/.test(
      signal,
    )
  )
    return "Lot Only";
  if (/\b(?:warehouse|cold storage|logistics facility|factory)\b/.test(signal))
    return "Warehouse";
  if (
    /\b(?:condominium|residential unit|studio unit|apartment|townhouse|penthouse)\b/.test(
      signal,
    )
  )
    return "Residential Condominium";
  if (/\b(?:office space|serviced office|coworking|bpo office)\b/.test(signal))
    return "Office Space";

  if (explicit === "Residential") return "Residential Condominium";
  if (
    propertyCategories.includes(explicit as (typeof propertyCategories)[number])
  )
    return explicit as (typeof propertyCategories)[number];
  return "Not provided";
}

function normalizePropertyRecord(property: Property): Property {
  const category = canonicalPropertyCategory(
    property.category,
    property.type,
    property.rawText,
  );
  return category === "Not provided" || category === property.category
    ? property
    : { ...property, category };
}

function normalizeRequirementRecord(requirement: Requirement): Requirement {
  const category = canonicalPropertyCategory(
    requirement.category,
    requirement.type,
    requirement.rawText,
  );
  return category === "Not provided" || category === requirement.category
    ? requirement
    : { ...requirement, category };
}

function numericMatches(value: string, pattern: RegExp) {
  return Array.from(value.matchAll(pattern))
    .map((match) => Number(String(match[1]).replaceAll(",", "")))
    .filter(Number.isFinite);
}

function propertyBedroomCount(property: Property) {
  if (property.beds != null) return property.beds;
  return numericMatches(
    `${property.rawText || ""} ${property.description || ""} ${property.title}`,
    /\b([0-9]+)\s*(?:bedrooms?|beds?|br\b)/gi,
  )[0];
}

function propertyBathroomCount(property: Property) {
  if (property.baths != null) return property.baths;
  return numericMatches(
    `${property.rawText || ""} ${property.description || ""} ${property.title}`,
    /\b([0-9]+(?:\.[0-9]+)?)\s*(?:bathrooms?|baths?|toilets?|t\s*&\s*b)/gi,
  )[0];
}

function requirementBedroomCount(requirement: Requirement) {
  if (requirement.bedrooms != null) return requirement.bedrooms;
  return numericMatches(
    `${requirement.rawText || ""} ${requirement.need || ""} ${requirement.unitRequirement || ""}`,
    /\b([0-9]+)\s*(?:bedrooms?|beds?|br\b)/gi,
  )[0];
}

function requirementBathroomCount(requirement: Requirement) {
  if (requirement.bathrooms != null) return requirement.bathrooms;
  return numericMatches(
    `${requirement.rawText || ""} ${requirement.need || ""}`,
    /\b([0-9]+(?:\.[0-9]+)?)\s*(?:bathrooms?|baths?|toilets?|t\s*&\s*b)/gi,
  )[0];
}

function rawAreaValues(value: string) {
  return numericMatches(
    value,
    /\b([0-9][0-9,]*(?:\.[0-9]+)?)\s*(?:sq\.?\s*m\.?|sqm|square\s+meters?|m2|m²)\b/gi,
  );
}

function propertyAreaValue(property: Property) {
  if (property.area > 0) return property.area;
  return rawAreaValues(
    `${property.rawText || ""} ${property.description || ""} ${property.title}`,
  )[0];
}

function requirementAreaRange(requirement: Requirement) {
  const rawAreas = rawAreaValues(
    `${requirement.rawText || ""} ${requirement.need || ""} ${requirement.size || ""}`,
  );
  return {
    min: requirement.minArea ?? rawAreas[0],
    max:
      requirement.maxArea ??
      (rawAreas.length > 1 ? rawAreas.at(-1) : undefined),
  };
}

function rawCurrencyValues(value: string) {
  return Array.from(
    value.matchAll(
      /(?:₱|php\s*)\s*([0-9][0-9,]*(?:\.[0-9]+)?)(?:\s*(m|million|k|thousand))?/gi,
    ),
  )
    .map((match) => {
      const amount = Number(match[1].replaceAll(",", ""));
      const suffix = (match[2] || "").toLowerCase();
      if (suffix === "m" || suffix === "million") return amount * 1_000_000;
      if (suffix === "k" || suffix === "thousand") return amount * 1_000;
      return amount;
    })
    .filter(Number.isFinite);
}

function propertyPriceValue(property: Property) {
  if (property.price > 0) return property.price;
  return rawCurrencyValues(
    `${property.rawText || ""} ${property.description || ""} ${property.priceLabel || ""}`,
  )[0];
}

function requirementBudgetValue(requirement: Requirement) {
  if (requirement.maxBudget != null && requirement.maxBudget > 0)
    return requirement.maxBudget;
  const rawBudgets = rawCurrencyValues(
    `${requirement.rawText || ""} ${requirement.need || ""} ${requirement.budget || ""}`,
  );
  return rawBudgets.length ? Math.max(...rawBudgets) : undefined;
}

const searchDocumentCache=new WeakMap<Property,string>();
function propertySearchDocument(property: Property) {
  const cached=searchDocumentCache.get(property);if(cached!==undefined)return cached;
  const document=buildPropertySearchDocument(property);searchDocumentCache.set(property,document);return document;
}
function buildPropertySearchDocument(property: Property) {
  const privateOrNonSearchableFields = new Set([
    "image",
    "sourceUrl",
    "ownerContact",
    "ownerContactPrivate",
    "commissionInfo",
    "commissionInfoPrivate",
    "internalNotes",
    "internalNotesPrivate",
  ]);
  const remainingPublicValues = Object.entries(property)
    .filter(
      ([key, value]) =>
        !privateOrNonSearchableFields.has(key) &&
        (typeof value === "string" || typeof value === "number"),
    )
    .map(([, value]) => String(value));
  return normalizePropertySearch(
    [
      property.title,
      property.location,
      property.transaction,
      property.category,
      property.type,
      property.furnishing,
      property.intendedUse,
      property.ceilingHeight ? `${property.ceilingHeight} meter ceiling height` : "",
      property.truckAccess,
      property.loadingBays != null ? `${property.loadingBays} loading bays` : "",
      property.powerRequirement,
      property.officeComponent,
      property.floodFree === true ? "flood free non flooding" : "",
      property.workstations != null ? `${property.workstations} workstations seats` : "",
      property.privateRooms != null ? `${property.privateRooms} private rooms` : "",
      property.meetingRooms != null ? `${property.meetingRooms} meeting rooms` : "",
      property.operatingHours,
      property.backupPower,
      property.frontage,
      property.floorLevel,
      property.foodUseAllowed === true ? "food restaurant cooking allowed" : "",
      property.availability,
      property.owner,
      property.uploadedBy,
      property.manager,
      property.relationship,
      property.description,
      property.rawText,
      propertyBedroomCount(property) !== undefined
        ? `${propertyBedroomCount(property)} bedroom`
        : "",
      propertyBathroomCount(property) !== undefined
        ? `${propertyBathroomCount(property)} bathroom`
        : "",
      property.parking ? `${property.parking} parking` : "",
      property.area ? `${property.area} sqm` : "",
      property.priceLabel,
      ...remainingPublicValues,
    ]
      .filter(Boolean)
      .join(" "),
  );
}

function propertySearchIntent(query: string) {
  const text = normalizePropertySearch(query);
  const intents: [string, RegExp][] = [
    ["House and Lot", /\bhouse lot\b/],
    ["Lot Only", /\b(?:(?:commercial|residential|industrial|vacant|agricultural) )?(?:lot(?: only)?|land)\b/],
    ["Building", /\b(?:(?:office|commercial|apartment|whole) )?building\b/],
    ["Warehouse", /\bwarehouse(?: space)?\b/],
    ["Office Space", /\boffice(?: space)?\b/],
    ["Commercial", /\b(?:commercial|retail)(?: space)?\b/],
    ["Residential Condominium", /\bcondominium\b/],
    ["House and Lot", /\bhouse\b/],
    ["Resort", /\bresort\b/],
    ["Island", /\bisland\b/],
  ];
  const intent = intents.find(([, pattern]) => pattern.test(text));
  return { category: intent?.[0], remainder: intent ? text.replace(intent[1], " ").trim() : text };
}

function propertySearchCategory(property: Property) {
  // Use the actual property type, never an incidental use mentioned in its description.
  const type = propertySearchIntent(property.type || "").category;
  return type || (property.category === "Residential" ? "Residential Condominium" : property.category);
}

const searchScoreCache=new WeakMap<Property,Map<string,number>>();
function propertySearchScore(property: Property, query: string, related = false) {
  let scores=searchScoreCache.get(property);
  if(!scores){scores=new Map();searchScoreCache.set(property,scores);}
  const key=`${related?1:0}:${query}`;
  if(scores.has(key))return scores.get(key)!;
  const score=calculatePropertySearchScore(property,query,related);
  if(scores.size>=8)scores.delete(scores.keys().next().value!);
  scores.set(key,score);return score;
}
function calculatePropertySearchScore(property: Property, query: string, related = false) {
  const listingNumber = query.trim().match(/^(?:#\s*|listing\s*(?:(?:number|no\.?|id)\s*)?#?\s*)(\d+)$/i);
  if (listingNumber) return !related && property.id === Number(listingNumber[1]) ? 1000 : -1;
  const intent = propertySearchIntent(query);
  const actualCategory = propertySearchCategory(property);
  if (intent.category) {
    const relatedTypes: Record<string, string[]> = { Commercial: ["Office Space"], "Office Space": ["Commercial"] };
    if (related ? !relatedTypes[intent.category]?.includes(actualCategory) : actualCategory !== intent.category) return -1;
  } else if (related) return -1;
  const normalizedQuery = intent.category ? intent.remainder : normalizePropertySearch(query);
  if (!normalizedQuery) return 1;
  const bedroomIntent = normalizedQuery.match(/\b(\d+)\s+bedroom\b/);
  if (
    bedroomIntent &&
    propertyBedroomCount(property) !== Number(bedroomIntent[1])
  )
    return -1;
  const bathroomIntent = normalizedQuery.match(
    /\b(\d+(?:\.\d+)?)\s+bathroom\b/,
  );
  if (
    bathroomIntent &&
    propertyBathroomCount(property) !== Number(bathroomIntent[1])
  )
    return -1;
  const searchable = propertySearchDocument(property);
  const title = normalizePropertySearch(property.title);
  const location = normalizePropertySearch(property.location);
  const categoryAndType = normalizePropertySearch(`${property.category} ${property.type}`);
  const searchableTokens = [...new Set(searchable.split(" "))];
  const queryTokens = [...new Set(normalizedQuery
    .split(" ")
    .filter((token) => !propertySearchStopWords.has(token)))];
  if (!queryTokens.length) return 1;
  const qualities = queryTokens.map((queryToken) =>
    Math.max(
      0,
      ...searchableTokens.map((searchableToken) =>
        propertySearchTokenQuality(queryToken, searchableToken),
      ),
    ),
  );
  if (
    queryTokens.some(
      (token, index) => /^\d+(?:\.\d+)?$/.test(token) && qualities[index] === 0,
    )
  ) return -1;
  const matchedCount = qualities.filter((quality) => quality > 0).length;
  // Every meaningful word must match; never silently discard a building name.
  if (matchedCount < queryTokens.length) return -1;

  let score = qualities.reduce((total, quality) => total + quality, 0);
  // Prefer names and locations over incidental mentions in long descriptions.
  for (const token of queryTokens) {
    score += 3 * Math.max(0, ...title.split(" ").map((word) => propertySearchTokenQuality(token, word)));
    score += 2 * Math.max(0, ...location.split(" ").map((word) => propertySearchTokenQuality(token, word)));
  }
  if (title === normalizedQuery) score += 60;
  else if (title.startsWith(normalizedQuery)) score += 45;
  else if (title.includes(normalizedQuery)) score += 32;
  if (location === normalizedQuery) score += 36;
  else if (location.includes(normalizedQuery)) score += 24;
  if (categoryAndType.includes(normalizedQuery)) score += 18;
  if (searchable.includes(normalizedQuery)) score += 14;
  score -= (queryTokens.length - matchedCount) * 6;
  return score;
}

function propertyMatchesSearch(property: Property, query: string) {
  return propertySearchScore(property, query) >= 0;
}

function splitPropertySearchResults(properties: Property[], query: string) {
  const matches = properties.filter(property => propertyMatchesSearch(property, query));
  const suggestions = query.trim() && matches.length < 5
    ? properties.filter(property => !matches.includes(property) && propertySearchScore(property, query, true) >= 0)
      .sort((a, b) => propertySearchScore(b, query, true) - propertySearchScore(a, query, true) || recordTime(b) - recordTime(a) || b.id - a.id).slice(0, 6)
    : [];
  return { matches, suggestions };
}

function sortPropertiesBySearchRelevance(properties: Property[], query: string) {
  if (!normalizePropertySearch(query)) return newestFirst(properties);
  return properties.map((property) => ({ property, score: propertySearchScore(property, query) }))
    .sort((left, right) => right.score - left.score ||
      recordTime(right.property) - recordTime(left.property) || right.property.id - left.property.id)
    .map(({ property }) => property);
}

const staff = [
  {
    name: "Jason Ayo",
    role: "Lead Broker",
    initials: "JA",
    color: "blue",
    listings: 14,
    matches: 28,
  },
  {
    name: "Arthur Belarmino",
    role: "Senior Specialist",
    initials: "AB",
    color: "green",
    listings: 11,
    matches: 19,
  },
  {
    name: "Jasper Olaybar",
    role: "Property Specialist",
    initials: "JO",
    color: "orange",
    listings: 8,
    matches: 14,
  },
  {
    name: "Lyra Rahman",
    role: "Marketing",
    initials: "LR",
    color: "purple",
    listings: 6,
    matches: 9,
  },
];

const initialProperties: Property[] = [
  {
    id: 1,
    sample: true,
    title: "Grand Hyatt South Residences · 2BR",
    location: "Bonifacio Global City, Taguig",
    price: 200000,
    priceLabel: "₱200,000 / month",
    transaction: "For Lease",
    category: "Residential Condominium",
    type: "Condominium",
    area: 134,
    beds: 2,
    baths: 2,
    parking: 1,
    furnishing: "Fully furnished",
    availability: "Ready for occupancy",
    date: "Aug 14, 2026",
    owner: "Jason Ayo",
    locked: false,
    featured: true,
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85",
    description:
      "A refined two-bedroom home with expansive living areas and hotel-level amenities in the heart of BGC.",
  },
  {
    id: 2,
    sample: true,
    management: true,
    title: "Trium Square · Fitted Office",
    location: "Pasay City, Metro Manila",
    price: 810920,
    priceLabel: "₱800 / sqm + VAT",
    transaction: "For Lease",
    category: "Commercial",
    type: "Office",
    area: 1013.65,
    baths: 2,
    parking: 8,
    furnishing: "Fully fitted",
    availability: "Available now",
    date: "Aug 13, 2026",
    owner: "Arthur Belarmino",
    locked: false,
    image:
      "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=85",
    description:
      "Large-format fitted workplace with premium shared amenities, 24/7 access and full backup power.",
  },
  {
    id: 3,
    sample: true,
    title: "Alta Mira · Taal View Residential Lot",
    location: "Tagaytay Midlands, Cavite",
    price: 24850000,
    priceLabel: "₱24,850,000",
    transaction: "For Sale",
    category: "Lot Only",
    type: "Vacant Lot",
    area: 994,
    parking: 0,
    furnishing: "Not applicable",
    availability: "Available",
    date: "Aug 12, 2026",
    owner: "Jason Ayo",
    locked: true,
    image:
      "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=85",
    description:
      "A serene elevated residential lot with a Taal Lake view from the future second floor.",
  },
  {
    id: 4,
    sample: true,
    title: "Carmona Logistics Warehouse",
    location: "Southwoods, Carmona, Cavite",
    price: 600250,
    priceLabel: "₱250 / sqm",
    transaction: "For Lease",
    category: "Warehouse",
    type: "Industrial Warehouse",
    area: 2963,
    parking: 12,
    furnishing: "Bare",
    availability: "September 2026",
    date: "Aug 11, 2026",
    owner: "Jasper Olaybar",
    locked: false,
    missing: 2,
    image:
      "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&q=85",
    description:
      "Strategic warehouse compound with loading docks, office component and direct expressway access.",
  },
  {
    id: 5,
    sample: true,
    title: "One World Place · Prime Office",
    location: "Bonifacio Global City, Taguig",
    price: 253575,
    priceLabel: "₱253,575 / month",
    transaction: "For Lease",
    category: "Commercial",
    type: "Office",
    area: 209.4,
    parking: 3,
    furnishing: "Warm shell",
    availability: "Ready for occupancy",
    date: "Aug 10, 2026",
    owner: "Lyra Rahman",
    locked: false,
    image:
      "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1200&q=85",
    description:
      "A bright and efficient office address in one of BGC’s most connected business districts.",
  },
  {
    id: 6,
    sample: true,
    title: "One Serendra West · 1BR",
    location: "Bonifacio Global City, Taguig",
    price: 140000,
    priceLabel: "₱140,000 / month",
    transaction: "For Lease",
    category: "Residential Condominium",
    type: "Condominium",
    area: 84,
    beds: 1,
    baths: 1,
    parking: 1,
    furnishing: "Fully furnished",
    availability: "Available now",
    date: "Aug 9, 2026",
    owner: "Arthur Belarmino",
    locked: true,
    image:
      "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=85",
    description:
      "Spacious one-bedroom residence beside High Street with resort-style Serendra amenities.",
  },
  {
    id: 7,
    sample: true,
    title: "Central Bay Plaza · Office Suite",
    location: "Aseana City, Parañaque",
    price: 92372,
    priceLabel: "₱650 / sqm + VAT",
    transaction: "For Lease",
    category: "Commercial",
    type: "Office",
    area: 142.11,
    parking: 2,
    furnishing: "Bare",
    availability: "Available now",
    date: "Aug 8, 2026",
    owner: "Jasper Olaybar",
    locked: false,
    missing: 1,
    image:
      "https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1200&q=85",
    description:
      "Flexible office suite beside PITX with easy access to NAIA and major southern business districts.",
  },
  {
    id: 8,
    sample: true,
    title: "West Gallery Place · 2BR",
    location: "Bonifacio Global City, Taguig",
    price: 150000,
    priceLabel: "₱150,000 / month",
    transaction: "For Lease",
    category: "Residential Condominium",
    type: "Condominium",
    area: 92,
    beds: 2,
    baths: 2,
    parking: 1,
    furnishing: "Fully furnished",
    availability: "Ready for occupancy",
    date: "Aug 7, 2026",
    owner: "Lyra Rahman",
    locked: false,
    image:
      "https://images.unsplash.com/photo-1600607688969-a5bfcd646154?auto=format&fit=crop&w=1200&q=85",
    description:
      "Contemporary two-bedroom residence with refined finishes near Bonifacio High Street.",
  },
];

const initialRequirements: Requirement[] = [
  {
    id: 1,
    sample: true,
    management: true,
    client: "Airconditioning Supplier HQ",
    need: "Fully fitted office · 200–250 sqm",
    location: "BGC / Makati",
    budget: "Up to ₱300,000 / month",
    move: "September 2026",
    matches: 12,
    hot: true,
  },
  {
    id: 2,
    sample: true,
    client: "Cosmetics Distribution Group",
    need: "Presentable warehouse · 800–1,200 sqm",
    location: "Pasig / Taguig",
    budget: "₱300,000–₱450,000",
    move: "Q4 2026",
    matches: 8,
    hot: false,
  },
  {
    id: 3,
    sample: true,
    client: "Michael Cinco Haute Couture",
    need: "Ground-floor retail · 500–1,000 sqm",
    location: "Prime Metro Manila",
    budget: "Flexible",
    move: "2026",
    matches: 5,
    hot: true,
  },
];

const externalSuggestions: Property[] = [
  {
    id: -1,
    sample: true,
    title: "Fitted Office Space near Ayala Avenue",
    location: "Makati CBD, Makati",
    price: 285000,
    priceLabel: "₱285,000 / month",
    transaction: "For Lease",
    category: "Commercial",
    type: "Office",
    area: 235,
    baths: 2,
    parking: 2,
    furnishing: "Fully fitted",
    availability: "To be confirmed",
    date: "Aug 14, 2026",
    owner: "External source",
    locked: false,
    image:
      "https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=1200&q=85",
    source: "Lamudi",
    sourceUrl: "#",
    description:
      "A sourced comparable office listing shown for matching review. Confirm all details and availability on the original source before presenting it to a client.",
  },
];

const navItems: {
  key: View;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: number;
}[] = [
  { key: "home", label: "Home", icon: Grid2X2 },
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "add", label: "Add Raw Property", icon: WandSparkles },
  { key: "marketplace", label: "Marketplace", icon: Building2, badge: 37 },
  {
    key: "requirements",
    label: "Client Requirements",
    icon: Clipboard,
    badge: 12,
  },
  { key: "matches", label: "Matched Listings", icon: Sparkles, badge: 8 },
  { key: "analytics", label: "Market Analysis", icon: Activity },
  { key: "users", label: "Users / Profiles", icon: Users },
  { key: "settings", label: "Settings", icon: Settings },
];

type PropertyDraft = {
  approvedTemplate?: string;
  projectName: string;
  title: string;
  transaction: "For Lease" | "For Sale";
  category: PropertyCategory;
  type: string;
  location: string;
  area: string;
  priceLabel: string;
  beds: string;
  baths: string;
  parking: string;
  furnishing: string;
  intendedUse: string;
  ceilingHeight: string;
  truckAccess: string;
  loadingBays: string;
  powerRequirement: string;
  officeComponent: string;
  floodFree: string;
  workstations: string;
  privateRooms: string;
  meetingRooms: string;
  operatingHours: string;
  backupPower: string;
  frontage: string;
  floorLevel: string;
  foodUseAllowed: string;
  availability: string;
  terms: string;
  features: string;
  amenities: string;
  description: string;
};

const extractionLabels = [
  "title",
  "property",
  "property name",
  "building",
  "building name",
  "project",
  "project name",
  "transaction",
  "transaction type",
  "inquiry",
  "inquiry type",
  "deal type",
  "property type",
  "type of property",
  "unit type",
  "space type",
  "category",
  "location",
  "address",
  "preferred location",
  "area preferred",
  "target location",
  "floor",
  "floor level",
  "unit",
  "unit no",
  "unit number",
  "floor area",
  "floor size",
  "total floor area",
  "gross floor area",
  "net floor area",
  "usable area",
  "leasable area",
  "unit area",
  "lot area",
  "total area",
  "area",
  "size",
  "unit size",
  "square meters",
  "sqm",
  "unit requirement",
  "size requirement",
  "area requirement",
  "rental rate",
  "monthly rent",
  "rent",
  "selling price",
  "sale price",
  "asking price",
  "price",
  "rate",
  "budget",
  "rental budget",
  "price range",
  "bedrooms",
  "bedroom",
  "beds",
  "bedroom requirement",
  "bathrooms",
  "bathroom",
  "baths",
  "toilet and bath",
  "toilets",
  "parking slots",
  "parking slot",
  "parking",
  "car parks",
  "furnishing",
  "furnished",
  "condition",
  "fit out",
  "fit-out",
  "intended use",
  "property use",
  "warehouse use",
  "office use",
  "ceiling height",
  "clear height",
  "truck access",
  "40 footer access",
  "40ft access",
  "loading bays",
  "loading bay",
  "loading docks",
  "loading dock",
  "power requirement",
  "power",
  "three phase",
  "3 phase",
  "office component",
  "built in office",
  "flood free",
  "flood-free",
  "workstations",
  "workstation count",
  "seats",
  "seat count",
  "private rooms",
  "enclosed rooms",
  "meeting rooms",
  "conference rooms",
  "operating hours",
  "business hours",
  "backup power",
  "generator",
  "frontage",
  "floor level",
  "food use",
  "food use allowed",
  "f and b allowed",
  "f&b allowed",
  "availability",
  "available",
  "target turnover",
  "target move in",
  "target move-in",
  "move in",
  "move-in",
  "movein",
  "needed by",
  "lease duration",
  "lease term",
  "contract term",
  "terms",
  "lease terms",
  "payment terms",
  "association dues",
  "dues",
  "cusa",
  "amenities",
  "features",
  "property features",
  "property details",
  "inquirer",
  "client",
  "client name",
  "client brand",
  "company",
  "company name",
  "use",
  "purpose",
  "special notes",
  "notes",
  "remarks",
  "requirements",
  "标题",
  "房源",
  "楼盘",
  "大楼",
  "项目",
  "交易",
  "交易类型",
  "询价类型",
  "物业类型",
  "房产类型",
  "单位类型",
  "户型",
  "地点",
  "位置",
  "地址",
  "首选地点",
  "目标地点",
  "建筑面积",
  "土地面积",
  "面积",
  "面积要求",
  "租金",
  "月租",
  "售价",
  "价格",
  "预算",
  "卧室",
  "房间",
  "浴室",
  "卫生间",
  "停车位",
  "车位",
  "家具",
  "装修",
  "交付",
  "可入住",
  "入住时间",
  "租期",
  "租赁期限",
  "客户",
  "客户姓名",
  "客户品牌",
  "公司",
  "公司名称",
  "用途",
  "备注",
  "特殊要求",
  "需求",
  "特点",
  "房源特点",
  "设施",
  "配套",
];

function normalizeExtractionLabel(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\u3400-\u9fff]+/g, " ")
    .trim();
}

function cleanExtractedValue(value: string) {
  const cleaned = value
    .replace(/^[\s|•·◆◇♦◈▪■●◦○⬥❖🔸🔹▫️✅📍📐💰🏢🏠🛏️🚗\-–—;]+/u, "")
    .replace(/[\s|•·◆◇♦◈▪■●◦○⬥❖🔸🔹▫️✅📍📐💰🏢🏠🛏️🚗;]+$/u, "")
    .trim();
  return cleaned
    .split(/\n/)
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" · ");
}

function extractLabeledValues(raw: string) {
  const source = raw.normalize("NFKC").replace(/\r/g, "");
  const escapedLabels = [...extractionLabels]
    .sort((a, b) => b.length - a.length)
    .map((label) => label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const labelPattern = escapedLabels.join("|");
  const matcher = new RegExp(
    `(?:^|[\\s|•·◆◇♦◈▪■●◦○⬥❖🔸🔹▫️✅📍📐💰🏢🏠🛏️🚗])(${labelPattern})\\s*[:：]\\s*`,
    "giu",
  );
  const matches = Array.from(source.matchAll(matcher));
  const values = new Map<string, string>();
  matches.forEach((match, index) => {
    const nextStart = matches[index + 1]?.index ?? source.length;
    const rawValue = source.slice((match.index ?? 0) + match[0].length, nextStart);
    const value = cleanExtractedValue(/features|amenities|terms|notes|description|details/i.test(match[1]) ? rawValue : rawValue.split(/\n/)[0]);
    if (value) values.set(normalizeExtractionLabel(match[1]), value);
  });
  const firstMatch = matches[0]?.index ?? source.length;
  const preamble = cleanExtractedValue(source.slice(0, firstMatch));
  return { values, preamble };
}

function pickExtracted(values: Map<string, string>, ...keys: string[]) {
  const genericLabels = new Set([
    "floor",
    "area",
    "size",
    "unit",
    "property",
    "type",
    "price",
    "rate",
    "rent",
    "location",
    "features",
  ]);
  for (const key of keys.map(normalizeExtractionLabel)) {
    const direct = values.get(key);
    if (direct) return direct;
    const partial = Array.from(values.entries()).find(([label]) => {
      const shorter = label.length <= key.length ? label : key;
      return (
        !genericLabels.has(shorter) &&
        (label.includes(key) || key.includes(label))
      );
    });
    if (partial?.[1]) return partial[1];
  }
  return "Not provided";
}

function explicitMatch(raw: string, pattern: RegExp) {
  const match = raw.match(pattern);
  return cleanExtractedValue(match?.[1] || match?.[0] || "") || "Not provided";
}

function organizeProperty(raw: string): PropertyDraft {
  raw = expandAreaLabels(raw);
  const { values, preamble } = extractLabeledValues(raw);
  const pick = (...keys: string[]) => pickExtracted(values, ...keys);
  const labeledType = pick(
    "property type",
    "type of property",
    "unit type",
    "space type",
    "物业类型",
    "房产类型",
    "单位类型",
    "户型",
  );
  const type =
    labeledType !== "Not provided"
      ? labeledType
      : explicitMatch(
          raw,
          /\b((?:\d+\s*[- ]?bedroom\s+)?(?:condominium unit|condo(?:minium)?|studio unit|penthouse|townhouse|office space|office|warehouse|commercial space|retail space|house and lot|vacant lot|residential lot|commercial lot|industrial lot|parking lot|building))\b/i,
        );
  const explicitTitle = pick("title", "property name", "标题", "房源");
  const building = pick(
    "building",
    "building name",
    "project",
    "project name",
    "楼盘",
    "大楼",
    "项目",
  );
  const title =
    explicitTitle !== "Not provided"
      ? explicitTitle
      : raw.split(/\r?\n/).map((line) => line.trim()).find(Boolean) || preamble ||
        (building !== "Not provided" ? building : "Untitled property");
  const transaction: "For Lease" | "For Sale" =
    /for sale|selling|出售|售房/i.test(raw) ? "For Sale" : "For Lease";
  let category: PropertyCategory =
    /warehouse|industrial|logistics|仓库/i.test(`${type} ${title}`)
      ? "Warehouse"
      : /office|cowork|bpo/i.test(`${type} ${title}`)
        ? "Office Space"
        : /private island|island property|island for/i.test(`${type} ${title}`)
          ? "Island"
          : /resort|hotel resort/i.test(`${type} ${title}`)
            ? "Resort"
            : /house and lot|house & lot|villa|mansion/i.test(`${type} ${title}`)
              ? "House and Lot"
              : /vacant lot|lot only|residential lot|commercial lot|agricultural lot/i.test(
                    `${type} ${title}`,
                  )
                ? "Lot Only"
                : /commercial building|office building|mixed.use building|apartment building/i.test(
                      `${type} ${title}`,
                    )
                  ? "Building"
                  : /condo|house|residential|apartment|studio|penthouse|townhouse|公寓|住宅/i.test(
                        `${type} ${title}`,
                      )
                    ? "Residential Condominium"
                    : "Commercial";
  if (/\b(?:industrial lot|vacant lot|lot only|residential lot|commercial lot|agricultural lot)\b/i.test(`${type} ${title}`)) category = "Lot Only";
  if (/\b(?:commercial building|office building|mixed.use building|apartment building)\b/i.test(`${type} ${title}`)) category = "Building";
  const explicitCategory = pick("category");
  if (propertyCategories.includes(explicitCategory as typeof propertyCategories[number])) category = explicitCategory as PropertyCategory;
  const labeledArea = pick(
    ...(category === "Lot Only" || category === "Island" ? ["lot area", "land area"] : []),
    "floor area",
    "floor size",
    "total floor area",
    "gross floor area",
    "net floor area",
    "usable area",
    "leasable area",
    "unit area",
    "unit size",
    "lot area",
    "total area",
    "square meters",
    "sqm",
    "area",
    "size",
    "建筑面积",
    "土地面积",
    "面积",
  );
  const explicitArea = explicitMatch(
    raw,
    /(?:floor\s*(?:area|size)|unit\s*(?:area|size)|gross\s*floor\s*area|net\s*floor\s*area|usable\s*area|leasable\s*area|lot\s*area|total\s*area|area|size)\s*[:：=\-]?\s*([0-9][0-9,.]*\s*(?:sqms?|sq\.?\s*m(?:eters?)?|square\s*meters?|m²|m2|平方米))/i,
  );
  const labeledPrice = pick(
    "rental rate",
    "monthly rent",
    "rent",
    "selling price",
    "sale price",
    "asking price",
    "price",
    "rate",
    "租金",
    "月租",
    "售价",
    "价格",
  );
  const labeledBeds = pick("bedrooms", "bedroom", "beds", "卧室", "房间");
  const labeledBaths = pick(
    "bathrooms",
    "bathroom",
    "baths",
    "toilet and bath",
    "toilets",
    "浴室",
    "卫生间",
  );
  const labeledFurnishing = pick(
    "furnishing",
    "furnished",
    "condition",
    "fit out",
    "fit-out",
    "家具",
    "装修",
  );
  return {
    title: title.slice(0, 180),
    projectName: detectProjectName({ title, rawText: raw, location: "" }),
    transaction,
    category,
    type,
    location:
      pick(
        "location",
        "address",
        "preferred location",
        "地点",
        "位置",
        "地址",
        "首选地点",
      ) !== "Not provided"
        ? pick(
            "location",
            "address",
            "preferred location",
            "地点",
            "位置",
            "地址",
            "首选地点",
          )
        : explicitMatch(
            raw,
            /\b(BGC|Bonifacio Global City|Makati(?: City)?|Pasay(?: City)?|Pasig(?: City)?|Parañaque(?: City)?|Mandaluyong(?: City)?|Quezon City|Alabang|Muntinlupa(?: City)?|Tagaytay(?: City)?|Carmona(?:,? Cavite)?|Calamba(?:,? Laguna)?|Sta\.? Rosa(?:,? Laguna)?)\b/i,
          ),
    area:
      labeledArea !== "Not provided"
        ? labeledArea
        : explicitArea !== "Not provided"
          ? explicitArea
          : explicitMatch(
              raw,
              /([0-9][0-9,.]*\s*(?:sqms?|sq\.?\s*m(?:eters?)?|square\s*meters?|m²|m2|平方米))/i,
            ),
    priceLabel:
      labeledPrice !== "Not provided"
        ? labeledPrice
        : explicitMatch(
            raw,
            /((?:₱\s*|php\s*|\bp\s*)[0-9][0-9,.]*(?:\s*(?:million|thousand|[mk]))?(?:\s*\/\s*(?:month|mo|sqm))?)/i,
          ),
    beds:
      labeledBeds !== "Not provided"
        ? labeledBeds
        : explicitMatch(
            `${type} ${title} ${raw}`,
            /(\d+\s*[- ]?(?:bedrooms?|beds?|br\b|卧室|房间))/i,
          ),
    baths:
      labeledBaths !== "Not provided"
        ? labeledBaths
        : explicitMatch(
            raw,
            /(\d+\s*(?:bathrooms?|baths?|toilets?|t&b|浴室|卫生间))/i,
          ),
    parking: extractParkingSlots(raw)?.toString() ?? "Not provided",
    furnishing:
      ["Lot Only", "Island"].includes(category) ? "Not applicable" : labeledFurnishing !== "Not provided"
        ? labeledFurnishing
        : explicitMatch(
            raw,
            /\b(fully furnished|semi[- ]?furnished|unfurnished|furnished|fully fitted|semi[- ]?fitted|fitted|warm shell|shell and core|bare)\b/i,
          ),
    intendedUse: pick(
      "intended use",
      "property use",
      "warehouse use",
      "office use",
    ),
    ceilingHeight: pick("ceiling height", "clear height"),
    truckAccess: pick("truck access", "40 footer access", "40ft access"),
    loadingBays: pick(
      "loading bays",
      "loading bay",
      "loading docks",
      "loading dock",
    ),
    powerRequirement: pick(
      "power requirement",
      "power",
      "three phase",
      "3 phase",
    ),
    officeComponent: pick("office component", "built in office"),
    floodFree:
      /flood[- ]?free\s*[:：=-]?\s*(?:no|false)|not flood[- ]?free/i.test(raw) ? "false" : /(?:flood[- ]?free)\s*[:：=-]?\s*(?:yes|required|true)|\bflood[- ]?free\b/i.test(
        raw,
      )
        ? "true"
        : "Not provided",
    workstations: pick(
      "workstations",
      "workstation count",
      "seats",
      "seat count",
    ),
    privateRooms: pick("private rooms", "enclosed rooms"),
    meetingRooms: pick("meeting rooms", "conference rooms"),
    operatingHours: pick("operating hours", "business hours"),
    backupPower: pick("backup power", "generator"),
    frontage: pick("frontage"),
    floorLevel: pick("floor level", "floor"),
    foodUseAllowed:
      /(?:food use|f\s*&\s*b)\s*(?:allowed)?\s*[:：=-]?\s*(?:no|false)|food use not allowed/i.test(raw) ? "false" : /(?:food use|f\s*&\s*b)\s*(?:allowed)?\s*[:：=-]?\s*(?:yes|required|true)|\bfood use allowed\b/i.test(
        raw,
      )
        ? "true"
        : "Not provided",
    availability:
      pick("availability", "available", "target turnover", "交付", "可入住") !==
      "Not provided"
        ? pick("availability", "available", "target turnover", "交付", "可入住")
        : explicitMatch(
            raw,
            /\b(ready for occupancy|rfo|available immediately|available now|to be confirmed)\b/i,
          ),
    terms: pick(
      "lease terms",
      "lease term",
      "terms",
      "contract term",
      "租期",
      "租赁期限",
    ),
    features: pick(
      "property features",
      "features",
      "property details",
      "特点",
      "房源特点",
    ),
    amenities: pick("amenities", "设施", "配套"),
    description: raw.trim(),
  };
}

function buildProfessionalPropertyDescription(draft: PropertyDraft) {
  const known = (value: string) => value && value !== "Not provided";
  const propertyKind = known(draft.type)
    ? draft.type.toLowerCase()
    : draft.category.toLowerCase();
  const introduction = `${draft.title} is a ${propertyKind} offered ${draft.transaction.toLowerCase()}${known(draft.location) ? ` in ${draft.location}` : ""}.`;
  const kind = requirementKind(draft.category, draft.type);
  const detailLines = [
    known(draft.projectName) ? `Project: ${draft.projectName}` : "",
    known(draft.area) ? `Floor / lot area: ${draft.area}` : "",
    kind === "residential" && known(draft.beds)
      ? `Bedrooms: ${draft.beds}`
      : "",
    kind === "residential" && known(draft.baths)
      ? `Bathrooms: ${draft.baths}`
      : "",
    known(draft.parking) ? `Parking: ${draft.parking}` : "",
    known(draft.furnishing) ? `Furnishing / fit-out: ${draft.furnishing}` : "",
    known(draft.intendedUse) ? `Intended use: ${draft.intendedUse}` : "",
    kind === "warehouse" && known(draft.ceilingHeight)
      ? `Clear height: ${draft.ceilingHeight}`
      : "",
    kind === "warehouse" && known(draft.truckAccess)
      ? `Truck access: ${draft.truckAccess}`
      : "",
    kind === "warehouse" && known(draft.loadingBays)
      ? `Loading bays: ${draft.loadingBays}`
      : "",
    kind === "warehouse" && known(draft.powerRequirement)
      ? `Power: ${draft.powerRequirement}`
      : "",
    kind === "warehouse" && known(draft.officeComponent)
      ? `Office component: ${draft.officeComponent}`
      : "",
    kind === "warehouse" && known(draft.floodFree)
      ? `Flood-free: ${draft.floodFree === "true" ? "Yes" : "No"}`
      : "",
    kind === "office" && known(draft.workstations)
      ? `Workstations: ${draft.workstations}`
      : "",
    kind === "office" && known(draft.privateRooms)
      ? `Private rooms: ${draft.privateRooms}`
      : "",
    kind === "office" && known(draft.meetingRooms)
      ? `Meeting rooms: ${draft.meetingRooms}`
      : "",
    kind === "office" && known(draft.operatingHours)
      ? `Operating hours: ${draft.operatingHours}`
      : "",
    kind === "office" && known(draft.backupPower)
      ? `Backup power: ${draft.backupPower}`
      : "",
    kind === "commercial" && known(draft.frontage)
      ? `Frontage: ${draft.frontage}`
      : "",
    kind === "commercial" && known(draft.floorLevel)
      ? `Floor level: ${draft.floorLevel}`
      : "",
    kind === "commercial" && known(draft.foodUseAllowed)
      ? `Food / F&B use: ${draft.foodUseAllowed === "true" ? "Allowed" : "Not allowed"}`
      : "",
    known(draft.availability) ? `Availability: ${draft.availability}` : "",
  ].filter(Boolean);
  const sections = [
    `Introduction\n${introduction}`,
    detailLines.length
      ? `Property Details\n${detailLines.map((line) => `• ${line}`).join("\n")}`
      : "",
    known(draft.priceLabel) || known(draft.terms)
      ? `Price and Terms\n${[known(draft.priceLabel) ? draft.priceLabel : "", known(draft.terms) ? draft.terms : ""].filter(Boolean).join("\n")}`
      : "",
    known(draft.features) || known(draft.amenities)
      ? `Features and Amenities\n${[known(draft.features) ? draft.features : "", known(draft.amenities) ? draft.amenities : ""].filter(Boolean).join("\n")}`
      : "",
  ].filter(Boolean);
  return sections.join("\n\n");
}

function ProfileAccess({
  onAuthenticated,
}: {
  onAuthenticated: (profile: Profile) => void;
}) {
  const [mode, setMode] = useState<"login" | "create" | "admin">("login");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        `/api/auth/${mode === "admin" ? "admin" : mode === "login" ? "login" : "register"}`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(mode === "admin" ? { code: password } : { name, password }),
        },
      );
      const data = (await response.json()) as {
        profile?: Profile;
        error?: string;
      };
      if (!response.ok || !data.profile)
        throw new Error(data.error || "Unable to access profile");
      onAuthenticated(data.profile);
    } catch (problem) {
      setError(
        problem instanceof Error ? problem.message : "Unable to access profile",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="access-page">
      <section className="access-brand">
        <img src="/cbd-logo-white.png" alt="CBD Property Consultancy Corp." />
        <span>INTERNAL PROPERTY HUB</span>
        <h1>
          One shared marketplace.
          <br />A private profile for every employee.
        </h1>
        <p>
          Listings and photos are stored centrally, so authorized staff can
          continue their work from another computer.
        </p>
        <ul>
          <li>
            <ShieldCheck size={17} /> Password-protected employee profiles
          </li>
          <li>
            <Database size={17} /> Shared company inventory across devices
          </li>
          <li>
            <Lock size={17} /> Private listings visible only to uploader and admin
          </li>
        </ul>
      </section>
      <section className="access-card">
        <div className="access-icon">
          <Lock size={21} />
        </div>
        <span className="eyebrow">EMPLOYEE ACCESS</span>
        <h2>
          {mode === "admin" ? "Open admin account" : mode === "login" ? "Open your profile" : "Create your profile"}
        </h2>
        <p>
          {mode === "admin" ? "Enter the admin code to open the combined Jasper Olaybar / Claude account." : mode === "login"
            ? "Enter the profile name and password you created."
            : "Use your name and create a private password of at least 6 characters."}
        </p>
        <div className="access-tabs">
          <button
            className={mode === "login" ? "active" : ""}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            Sign in
          </button>
          <button
            className={mode === "create" ? "active" : ""}
            onClick={() => {
              setMode("create");
              setError("");
            }}
          >
            Create profile
          </button>
        </div>
        <button type="button" className="btn" onClick={() => { setMode("admin"); setPassword(""); setError(""); }}><ShieldCheck size={17} /> Admin account</button>
        <form onSubmit={submit}>
          {mode !== "admin" && <label>
            Employee name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Lyra Rahman"
              autoComplete="username"
              required
            />
          </label>}
          <label>
            {mode === "admin" ? "Admin code" : "Password"}
            <input
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              placeholder={mode === "admin" ? "Enter admin code" : "Enter your private password"}
              autoComplete={
                mode !== "create" ? "current-password" : "new-password"
              }
              minLength={6}
              required
            />
          </label>
          {error && (
            <div className="access-error">
              <AlertCircle size={15} />
              {error}
            </div>
          )}
          <button className="btn primary large" disabled={busy}>
            {busy ? (
              <>
                <RefreshCw size={17} className="spin" /> Please wait…
              </>
            ) : mode !== "create" ? (
              <>
                <Unlock size={17} /> {mode === "admin" ? "Open admin account" : "Sign in to profile"}
              </>
            ) : (
              <>
                <Plus size={17} /> Create profile
              </>
            )}
          </button>
        </form>
        <small>
          <ShieldCheck size={14} /> Passwords are protected and never displayed
          to other employees.
        </small>
      </section>
    </main>
  );
}

function Header({
  onSearch,
  currentOwner,
  onMenu,
  onNavigate,
  onLogout,
  mobileView,
  onToggleMobileView,
  notifications,
}: {
  onSearch: (query: string) => void;
  currentOwner: string;
  onMenu: () => void;
  onNavigate: (view: View) => void;
  onLogout: () => void;
  mobileView: boolean;
  onToggleMobileView: () => void;
  notifications: Array<{
    id: string;
    title: string;
    detail: string;
    view: View;
    tone: "new" | "urgent" | "warning";
  }>;
}) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [inventoryQuery, setInventoryQuery] = useState("");
  const inventorySearchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inventorySearchRef.current?.focus();
        inventorySearchRef.current?.select();
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const [notificationsCleared, setNotificationsCleared] = useState(false);
  const person = staff.find((item) => item.name === currentOwner);
  const initials = currentOwner
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const visibleNotifications = notificationsCleared ? [] : notifications;
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="icon-btn mobile-menu"
          onClick={onMenu}
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>
        <button
          className="brand-lockup brand-home"
          onClick={() => onNavigate("home")}
          aria-label="Go to home"
        >
          <img
            className="company-logo"
            src="/cbd-logo-blue.png"
            alt="CBD Property Consultancy Corp."
          />
          <span className="product-wordmark">
            INTERNAL
            <br />
            PROPERTY HUB
          </span>
        </button>
      </div>
      <div className="topbar-actions">
        <form className="quick-search" role="search" onSubmit={event => { event.preventDefault(); onSearch(inventoryQuery.trim()); }}>
          <input ref={inventorySearchRef} value={inventoryQuery} onChange={event => setInventoryQuery(event.target.value)} placeholder="Search inventory" aria-label="Search inventory" />
          <kbd title="Ctrl+K or Command+K">⌘ K</kbd>
          <button type="submit" aria-label="Search inventory listings"><Search size={17} /></button>
        </form>
        <button
          className={`icon-btn notification ${notificationsOpen ? "active" : ""}`}
          onClick={() => setNotificationsOpen((value) => !value)}
          aria-expanded={notificationsOpen}
          aria-label="Notifications"
        >
          <Bell size={19} />
          {visibleNotifications.length > 0 && <i />}
        </button>
        {notificationsOpen && (
          <div className="notification-panel">
            <header>
              <div>
                <strong>Notifications</strong>
                <small>
                  {visibleNotifications.length
                    ? `${visibleNotifications.length} item${visibleNotifications.length === 1 ? "" : "s"} need attention`
                    : "You’re all caught up"}
                </small>
              </div>
              {visibleNotifications.length > 0 && (
                <button onClick={() => setNotificationsCleared(true)}>
                  Clear all
                </button>
              )}
            </header>
            {visibleNotifications.length ? (
              <div>
                {visibleNotifications.map((notification) => (
                  <button
                    key={notification.id}
                    onClick={() => {
                      onNavigate(notification.view);
                      setNotificationsOpen(false);
                    }}
                  >
                    <span className={`notification-dot ${notification.tone}`} />{" "}
                    <span>
                      <strong>{notification.title}</strong>
                      <small>{notification.detail}</small>
                    </span>
                    <ChevronRight size={14} />
                  </button>
                ))}
              </div>
            ) : (
              <p>
                <Check size={18} /> No new alerts right now.
              </p>
            )}
          </div>
        )}
        <button
          className={`icon-btn view-mode-toggle ${mobileView ? "active" : ""}`}
          onClick={onToggleMobileView}
          aria-pressed={mobileView}
          aria-label={
            mobileView ? "Use automatic responsive view" : "Force mobile view"
          }
          title={
            mobileView
              ? "Mobile view on · switch to automatic"
              : "Preview mobile view"
          }
        >
          <Smartphone size={18} />
        </button>
        <div className="owner-select-wrap">
          <div className={`avatar ${person?.color ?? "blue"}`}>
            {person?.initials ?? initials}
          </div>
          <div className="owner-copy">
            <span>Private profile</span>
            <strong>{currentOwner}</strong>
          </div>
          <Lock size={15} />
          <button
            className="profile-logout"
            onClick={onLogout}
            aria-label="Log out of profile"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}

function Sidebar({
  view,
  setView,
  open,
  setOpen,
  listingCount,
  requirementCount,
  matchCount,
  showSamples,
  sampleCount,
  onToggleSamples,
}: {
  view: View;
  setView: (view: View) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  listingCount: number;
  requirementCount: number;
  matchCount: number;
  showSamples: boolean;
  sampleCount: number;
  onToggleSamples: () => void;
}) {
  return (
    <>
      {open && (
        <button
          className="sidebar-overlay"
          onClick={() => setOpen(false)}
          aria-label="Close navigation"
        />
      )}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-head mobile-only">
          <span>Workspace</span>
          <button className="icon-btn" onClick={() => setOpen(false)}>
            <X size={18} />
          </button>
        </div>
        <nav>
          <p className="nav-label">Workspace</p>
          {navItems.slice(0, 7).map((item) => {
            const Icon = item.icon;
            const badge =
              item.key === "marketplace"
                ? listingCount
                : item.key === "requirements"
                  ? requirementCount
                  : item.key === "matches"
                    ? matchCount
                    : undefined;
            return (
              <button
                key={item.key}
                className={view === item.key ? "active" : ""}
                onClick={() => {
                  setView(item.key);
                  setOpen(false);
                }}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {badge !== undefined && <em>{badge}</em>}
              </button>
            );
          })}
          <p className="nav-label secondary">Business department</p>
          <button className={view === 'business' ? 'active' : ''} onClick={()=>{setView('business');setOpen(false);}}><Clipboard size={18}/><span>Business Services</span></button>
          <button className={view === 'studio' ? 'active' : ''} onClick={()=>{setView('studio');setOpen(false);}}><Palette size={18}/><span>CBD Studio</span></button>
          <p className="nav-label secondary">Manage</p>
          {navItems.slice(7).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                className={view === item.key ? "active" : ""}
                onClick={() => {
                  setView(item.key);
                  setOpen(false);
                }}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="sidebar-help">
          <div className="help-icon">
            <Bot size={19} />
          </div>
          <strong>AI workspace</strong>
          <p>Turn unstructured messages into ready-to-share listings.</p>
          <button onClick={() => setView("add")}>
            Add a property <ArrowRight size={15} />
          </button>
        </div>
        <button
          className={`sample-control ${showSamples ? "on" : ""}`}
          onClick={onToggleSamples}
          aria-pressed={showSamples}
        >
          <span className="sample-control-icon">
            <Sparkles size={16} />
          </span>
          <span>
            <strong>Sample data</strong>
            <small>
              {showSamples
                ? `${sampleCount} samples visible`
                : "All samples hidden"}
            </small>
          </span>
          <i>
            <b />
          </i>
        </button>
        <div className="privacy-note">
          <ShieldCheck size={16} />
          <span>
            Internal workspace
            <br />
            <small>Private by default</small>
          </span>
        </div>
      </aside>
    </>
  );
}

function PageTitle({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="page-title">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

function WorkspaceHome({
  currentOwner,
  properties,
  requirementsData,
  onNavigate,
  onAddRequirement,
  onOpenMyListings,
  onOpenMyRequirements,
  onOpenProperty,
  onOpenRequirement,
  onOwnerProfile,
}: {
  currentOwner: string;
  properties: Property[];
  requirementsData: Requirement[];
  onNavigate: (view: View) => void;
  onAddRequirement: () => void;
  onOpenMyListings: () => void;
  onOpenMyRequirements: () => void;
  onOpenProperty: (property: Property) => void;
  onOpenRequirement: (requirement: Requirement) => void;
  onOwnerProfile: (name: string) => void;
}) {
  const firstName = currentOwner.split(" ")[0];
  const myListings = newestFirst(
    properties.filter((property) => property.owner === currentOwner),
  );
  const myRequirements = newestFirst(
    requirementsData.filter(
      (requirement) => requirement.owner === currentOwner,
    ),
  );
  const [query, setQuery] = useState("");
  const [transaction, setTransaction] = useState("All");
  const [category, setCategory] = useState("All categories");
  const [location, setLocation] = useState("All locations");
  const [propertyType, setPropertyType] = useState("All property types");
  const [beds, setBeds] = useState("Any");
  const [baths, setBaths] = useState("Any");
  const [minimumPrice, setMinimumPrice] = useState("");
  const [listingScope, setListingScope] = useState("all");
  const [maximumPrice, setMaximumPrice] = useState("");
  const locationOptions = listingLocationFilters(properties);
  const typeOptions = Array.from(
    new Set(
      properties
        .filter((property) => category === "All categories" || property.category === category)
        .map((property) => property.type)
        .filter((value) => value && value !== "Not provided"),
    ),
  ).sort();
  const homeCandidates = sortPropertiesBySearchRelevance(
    properties.filter((property) => {
      return (
        matchesListingScope(property, listingScope, currentOwner) &&
        matchesListingTransaction(property, transaction) &&
        (category === "All categories" || property.category === category) &&
        (location === "All locations" ||
          matchesLocationFilter(property,location)) &&
        (propertyType === "All property types" ||
          property.type === propertyType) &&
        (!residentialFilters(category) || beds === "Any" ||
          Number(propertyBedroomCount(property) ?? -1) === Number(beds)) &&
        (!residentialFilters(category) || baths === "Any" ||
          Number(propertyBathroomCount(property) || 0) >= Number(baths)) &&
        (!minimumPrice || property.price >= Number(minimumPrice)) &&
        (!maximumPrice || property.price <= Number(maximumPrice))
      );
    }),
    query,
  );
  const { matches: matchingProperties, suggestions: homeSuggestions } = splitPropertySearchResults(homeCandidates, query);
  const newestRequirements = newestFirst(
    requirementsData.filter((requirement) => requirement.status !== "Closed"),
  ).slice(0, 4);
  function showResults(event: React.FormEvent) {
    event.preventDefault();
    document
      .querySelector(".home-market-section")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function clearSearch() {
    setQuery("");
    setTransaction("All");
    setCategory("All categories");
    setLocation("All locations");
    setPropertyType("All property types");
    setBeds("Any");
    setBaths("Any");
    setMinimumPrice("");
    setListingScope("all");
    setMaximumPrice("");
  }
  return (
    <div className="page home-page">
      <MarketPriorities onViewGaps={()=>onNavigate("dashboard")} properties={properties.map(property => ({ ...property, category: canonicalPropertyCategory(property.category, property.type, property.rawText), projectName: detectProjectName(property) }))} onOpen={selection => { const property = properties.find(item => item.id === selection.id); if (property) onOpenProperty(property); }} />
      <section className="home-market-section">
        <div className="home-section-heading">
          <div>
            <span className="eyebrow">FRESH INVENTORY</span>
            <h2>
              {!query.trim() && matchingProperties.length === properties.length
                ? "Newest property listings"
                : "Matching property listings"}
            </h2>
            <p>
              {matchingProperties.length} propert
              {matchingProperties.length === 1 ? "y" : "ies"} found · {query.trim() ? "best matches first" : "arranged by most recent upload"}
            </p>
          </div>
          <div>
            {(query.trim() || matchingProperties.length !== properties.length) && (
              <button className="text-btn" onClick={clearSearch}>
                Clear search
              </button>
            )}
            <button
              className="btn secondary"
              onClick={() => onNavigate("marketplace")}
            >
              View all listings <ChevronRight size={15} />
            </button>
          </div>
        </div>
        {matchingProperties.length ? (
          <div className="home-listing-grid">
            {matchingProperties.slice(0, 6).map((property) => (
              <article className="home-listing-card" key={property.id}>
                <div
                  className="home-listing-photo"

                  aria-label={`View ${property.title}`}
                >
                  <ListingPhotoCarousel property={property} onOpen={() => onOpenProperty(property)} />
                  <span
                    className={`transaction ${property.transaction === "For Sale" ? "sale" : "lease"}`}
                  >
                    {listingTransactionLabel(property)}
                  </span>
                  {isRecentUpload(property) && <em>Recent upload</em>}
                </div>
                <div className="home-listing-body">
                  <span className="home-listing-category">
                    {property.category} · {property.type}
                  </span>
                  <button
                    className="home-listing-title"
                    onClick={() => onOpenProperty(property)}
                  >
                    {propertyCardTitle(property)}
                  </button>
                  <p>
                    <MapPin size={13} />
                    {shortCardLocation(property)}
                  </p>
                  <ProjectName property={property} />
                  <strong>{formatPropertyPrice(property)}</strong>
                  <div className="home-listing-specs">
                    <span>
                      {property.area
                        ? `${property.area.toLocaleString()} sqm`
                        : "Area not provided"}
                    </span>
                    {property.beds !== undefined && (
                      <span>
                        <BedDouble size={14} />
                        {property.beds} bed{property.beds !== 1 ? "s" : ""}
                      </span>
                    )}
                    {property.baths !== undefined && (
                      <span>
                        <Bath size={14} />
                        {property.baths} bath{property.baths !== 1 ? "s" : ""}
                      </span>
                    )}
                    <span>
                      <ParkingCircle size={14} />
                      {property.parking || "—"}
                    </span>
                  </div>
                </div>
                <footer>
                  <button onClick={() => onOwnerProfile(property.uploadedBy || property.owner)}>
                    <UserRound size={13} />
                    <span>
                      <small>Uploaded by</small>
                      {property.uploadedBy || property.owner}
                    </span>
                    <ChevronRight size={13} />
                  </button>
                  <button
                    className="home-view-details"
                    onClick={() => onOpenProperty(property)}
                  >
                    <Eye size={14} /> Full details
                  </button>
                  <CopyListingLink property={property} />
                </footer>
              </article>
            ))}
          </div>
        ) : (
          <div className="home-no-results">
            <Search size={24} />
            <h3>No matching properties</h3>
            <p>Try removing one or more filters.</p>
            <button className="btn secondary" onClick={clearSearch}>
              Clear search
            </button>
          </div>
        )}
        {homeSuggestions.length > 0 && <section className="related-search-results" aria-label="Related listings">
          <h3>Related listings</h3><p>Different property types that match your other search terms and filters. These are not direct matches.</p>
          <div className="home-listing-grid">
            {homeSuggestions.map((property) => (
              <article className="home-listing-card" key={property.id}>
                <div
                  className="home-listing-photo"

                  aria-label={`View ${property.title}`}
                >
                  <ListingPhotoCarousel property={property} onOpen={() => onOpenProperty(property)} />
                  <span
                    className={`transaction ${property.transaction === "For Sale" ? "sale" : "lease"}`}
                  >
                    {listingTransactionLabel(property)}
                  </span>
                  {isRecentUpload(property) && <em>Recent upload</em>}
                </div>
                <div className="home-listing-body">
                  <span className="home-listing-category">
                    {property.category} · {property.type}
                  </span>
                  <button
                    className="home-listing-title"
                    onClick={() => onOpenProperty(property)}
                  >
                    {propertyCardTitle(property)}
                  </button>
                  <p>
                    <MapPin size={13} />
                    {shortCardLocation(property)}
                  </p>
                  <ProjectName property={property} />
                  <strong>{formatPropertyPrice(property)}</strong>
                  <div className="home-listing-specs">
                    <span>
                      {property.area
                        ? `${property.area.toLocaleString()} sqm`
                        : "Area not provided"}
                    </span>
                    {property.beds !== undefined && (
                      <span>
                        <BedDouble size={14} />
                        {property.beds} bed{property.beds !== 1 ? "s" : ""}
                      </span>
                    )}
                    {property.baths !== undefined && (
                      <span>
                        <Bath size={14} />
                        {property.baths} bath{property.baths !== 1 ? "s" : ""}
                      </span>
                    )}
                    <span>
                      <ParkingCircle size={14} />
                      {property.parking || "—"}
                    </span>
                  </div>
                </div>
                <footer>
                  <button onClick={() => onOwnerProfile(property.uploadedBy || property.owner)}>
                    <UserRound size={13} />
                    <span>
                      <small>Uploaded by</small>
                      {property.uploadedBy || property.owner}
                    </span>
                    <ChevronRight size={13} />
                  </button>
                  <button
                    className="home-view-details"
                    onClick={() => onOpenProperty(property)}
                  >
                    <Eye size={14} /> Full details
                  </button>
                  <CopyListingLink property={property} />
                </footer>
              </article>
            ))}
          </div>
        </section>}

      </section>

      <section className="home-requirements-section">
        <div className="home-section-heading">
          <div>
            <span className="eyebrow">ACTIVE DEMAND</span>
            <h2>Recent client requirements</h2>
            <p>Latest requests from the company’s active profiles</p>
          </div>
          <button
            className="btn secondary"
            onClick={() => onNavigate("requirements")}
          >
            View all requirements <ChevronRight size={15} />
          </button>
        </div>
        {newestRequirements.length ? (
          <div className="home-requirement-grid">
            {newestRequirements.map((requirement) => (
              <article className="home-requirement-card" key={requirement.id}>
                <header>
                  <span className="req-icon">
                    <Clipboard size={16} />
                  </span>
                  <div>
                    <small>{requirement.transaction || "Client inquiry"}</small>
                    <strong>{requirement.client}</strong>
                  </div>
                  {requirement.hot && <em>Urgent</em>}
                </header>
                <p>
                  <MapPin size={14} />
                  {requirement.location}
                </p>
                <dl>
                  <div>
                    <dt>Property</dt>
                    <dd>
                      {requirement.type ||
                        requirement.category ||
                        "Not provided"}
                    </dd>
                  </div>
                  <div>
                    <dt>Budget</dt>
                    <dd>{requirement.budget}</dd>
                  </div>
                </dl>
                <footer>
                  <button
                    onClick={() =>
                      onOwnerProfile(requirement.owner || currentOwner)
                    }
                  >
                    <UserRound size={13} />
                    {requirement.owner || currentOwner}
                  </button>
                  <button onClick={() => onOpenRequirement(requirement)}>
                    Full details <ChevronRight size={14} />
                  </button>
                </footer>
              </article>
            ))}
          </div>
        ) : (
          <div className="home-no-results compact">
            <Clipboard size={22} />
            <p>No active client requirements yet.</p>
          </div>
        )}
      </section>

      <section className="home-shortcuts">
        <button onClick={() => onNavigate("add")}>
          <span className="home-shortcut-icon navy">
            <WandSparkles size={20} />
          </span>
          <strong>Add property</strong>
          <small>Paste raw details and organize a listing</small>
          <ChevronRight size={17} />
        </button>
        <button onClick={onAddRequirement}>
          <span className="home-shortcut-icon violet">
            <Clipboard size={20} />
          </span>
          <strong>Add requirement</strong>
          <small>Capture and format a client inquiry</small>
          <ChevronRight size={17} />
        </button>
        <button onClick={onOpenMyListings}>
          <span className="home-shortcut-icon green">
            <Building2 size={20} />
          </span>
          <strong>View my listings</strong>
          <small>
            {myListings.length} uploaded by {firstName}
          </small>
          <ChevronRight size={17} />
        </button>
        <button onClick={() => onNavigate("dashboard")}>
          <span className="home-shortcut-icon orange">
            <LayoutDashboard size={20} />
          </span>
          <strong>Open dashboard</strong>
          <small>
            {myRequirements.length} client record
            {myRequirements.length === 1 ? "" : "s"} · company overview
          </small>
          <ChevronRight size={17} />
        </button>
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  delta,
  icon: Icon,
  color,
  note,
  onClick,
}: {
  label: string;
  value: string;
  delta: string;
  icon: typeof Building2;
  color: string;
  note: string;
  onClick?: () => void;
}) {
  return (
    <article
      className={`stat-card ${onClick ? "clickable" : ""}`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(event) => {
        if (onClick && (event.key === "Enter" || event.key === " ")) onClick();
      }}
    >
      <div className={`stat-icon ${color}`}>
        <Icon size={20} />
      </div>
      <div className="stat-copy">
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
      <div className="stat-foot">
        <span className="positive">{delta}</span>
        <small>{note}</small>
      </div>
    </article>
  );
}

function Dashboard({
  properties,
  requirementsData,
  onNavigate,
  onOpenMyListings,
  onOpenMyRequirements,
  currentOwner,
}: {
  properties: Property[];
  requirementsData: Requirement[];
  onNavigate: (view: View) => void;
  onOpenMyListings: () => void;
  onOpenMyRequirements: () => void;
  currentOwner: string;
}) {
  const firstName = currentOwner.split(" ")[0];
  const myListings = properties.filter(
    (property) => property.owner === currentOwner,
  ).length;
  const myRequirements = requirementsData.filter(
    (requirement) => requirement.owner === currentOwner,
  );
  const residential = properties.filter(
    (property) =>
      canonicalPropertyCategory(
        property.category,
        property.type,
        property.rawText,
      ) === "Residential Condominium",
  ).length;
  const commercial = properties.filter(
    (property) => property.category === "Commercial",
  ).length;
  const warehouse = properties.filter(
    (property) => property.category === "Warehouse",
  ).length;
  const percent = (count: number) =>
    properties.length
      ? `${Math.round((count / properties.length) * 100)}%`
      : "0%";
  const potentialMatches =
    properties.length *
    requirementsData.filter((item) => item.status !== "Paused").length;
  const incomplete = properties.filter((property) => property.missing).length;
  return (
    <div className="page dashboard-page">
      <PageTitle
        eyebrow="Friday, 14 August 2026"
        title={`Good morning, ${firstName}.`}
        description="Here’s what’s happening across CBD’s property inventory today."
        actions={
          <>
            <button
              className="btn secondary"
              onClick={() => onNavigate("requirements")}
            >
              <Clipboard size={17} /> Add requirement
            </button>
            <button className="btn primary" onClick={() => onNavigate("add")}>
              <Plus size={17} /> Add property
            </button>
          </>
        }
      />

      <ProjectInventoryDashboard properties={properties.map(p=>({...p,category:canonicalPropertyCategory(p.category,p.type,p.rawText),projectName:detectProjectName(p)}))}/>
      <section className="stats-grid">
        <StatCard
          label={`${firstName}’s listings`}
          value={String(myListings)}
          delta="My profile"
          note="Click to view my listings"
          icon={UserRound}
          color="navy"
          onClick={onOpenMyListings}
        />
        <StatCard
          label="Company listings"
          value={String(properties.length)}
          delta="All employees"
          note="Shared visible inventory"
          icon={Building2}
          color="violet"
        />
        <StatCard
          label={`${firstName}’s client requirements`}
          value={String(myRequirements.length)}
          delta={`${myRequirements.filter((item) => item.hot).length} urgent`}
          note="Click to open my requirements"
          icon={Clipboard}
          color="green"
          onClick={onOpenMyRequirements}
        />
        <StatCard
          label="Potential matches"
          value={String(potentialMatches)}
          delta="Live analysis"
          note={`${incomplete} listing${incomplete === 1 ? "" : "s"} need attention`}
          icon={Sparkles}
          color="orange"
        />
      </section>

      <section className="dashboard-grid">
        <article className="panel inventory-panel">
          <div className="panel-head">
            <div>
              <h2>Inventory overview</h2>
              <p>Active listings by property category</p>
            </div>
            <button className="select-btn">
              Last 30 days <ChevronDown size={15} />
            </button>
          </div>
          <div className="inventory-body">
            <div
              className="donut"
              aria-label={`${properties.length} total active listings`}
            >
              <div>
                <strong>{properties.length}</strong>
                <span>Total active</span>
              </div>
            </div>
            <div className="legend-list">
              <div>
                <i className="dot residential" />
                <span>Residential Condominium</span>
                <strong>{residential}</strong>
                <em>{percent(residential)}</em>
              </div>
              <div>
                <i className="dot commercial" />
                <span>Commercial</span>
                <strong>{commercial}</strong>
                <em>{percent(commercial)}</em>
              </div>
              <div>
                <i className="dot warehouse" />
                <span>Warehouse</span>
                <strong>{warehouse}</strong>
                <em>{percent(warehouse)}</em>
              </div>
            </div>
          </div>
          <div className="micro-bars">
            {[42, 55, 46, 68, 62, 78, 70, 87, 73, 91, 82, 96].map(
              (height, index) => (
                <i
                  key={index}
                  style={{ height: `${height}%` }}
                  className={index > 8 ? "current" : ""}
                />
              ),
            )}
          </div>
          <div className="month-labels">
            <span>May</span>
            <span>June</span>
            <span>July</span>
            <span>August</span>
          </div>
        </article>

        <article className="panel matches-panel">
          <div className="panel-head">
            <div>
              <h2>Match performance</h2>
              <p>Quality of recent suggestions</p>
            </div>
            <button className="text-btn" onClick={() => onNavigate("matches")}>
              View matches <ChevronRight size={15} />
            </button>
          </div>
          <div className="match-score-big">
            <strong>
              {properties.length && requirementsData.length ? "86%" : "—"}
            </strong>
            <span>Average match score</span>
            <em>Based on current shared data</em>
          </div>
          <div className="score-row">
            <span>
              <i className="dot green" />
              Strong <small>90–100%</small>
            </span>
            <div>
              <i style={{ width: "68%" }} />
            </div>
            <strong>{Math.round(potentialMatches * 0.35)}</strong>
          </div>
          <div className="score-row">
            <span>
              <i className="dot amber" />
              Close <small>70–89%</small>
            </span>
            <div>
              <i style={{ width: "43%" }} />
            </div>
            <strong>{Math.round(potentialMatches * 0.4)}</strong>
          </div>
          <div className="score-row">
            <span>
              <i className="dot red" />
              Backup <small>Below 70%</small>
            </span>
            <div>
              <i style={{ width: "20%" }} />
            </div>
            <strong>{Math.round(potentialMatches * 0.25)}</strong>
          </div>
          <div className="ai-note">
            <Activity size={16} />
            <span>
              Open <strong>Market Analysis</strong> for demand and supply by
              location.
            </span>
          </div>
        </article>
      </section>

      <section className="dashboard-lower">
        <article className="panel recent-panel">
          <div className="panel-head">
            <div>
              <h2>Recently added properties</h2>
              <p>Latest inventory across the team</p>
            </div>
            <button
              className="text-btn"
              onClick={() => onNavigate("marketplace")}
            >
              View marketplace <ChevronRight size={15} />
            </button>
          </div>
          <div className="recent-table">
            {newestFirst(properties)
              .slice(0, 4)
              .map((property) => (
                <button
                  className="recent-row"
                  key={property.id}
                  onClick={() => onNavigate("marketplace")}
                >
                  <PropertyCover property={property} />
                  <span className="recent-main">
                    <strong>{propertyCardTitle(property)}</strong>
                    <small>
                      <MapPin size={12} />
                      {shortCardLocation(property)}
                    </small>
                  </span>
                  <span className="recent-type">{property.type}</span>
                  <span className="recent-price">
                    {formatPropertyPrice(property)}
                    <small>{property.area.toLocaleString()} sqm</small>
                  </span>
                  <span className="recent-owner">
                    <i>
                      {staff.find((s) => s.name === (property.uploadedBy || property.owner))?.initials}
                    </i>
                    {property.uploadedBy || property.owner}
                  </span>
                  {property.locked && <Lock size={14} className="lock-muted" />}
                </button>
              ))}
          </div>
        </article>

        <article className="panel attention-panel">
          <div className="panel-head">
            <div>
              <h2>Needs attention</h2>
              <p>Complete these listings</p>
            </div>
            <span className="count-pill">{incomplete}</span>
          </div>
          {properties
            .filter((property) => property.missing)
            .slice(0, 3)
            .map((property) => (
              <div className="attention-item" key={property.id}>
                <div className="warn-icon">
                  <AlertCircle size={17} />
                </div>
                <span>
                  <strong>{propertyCardTitle(property)}</strong>
                  <small>Missing listing information</small>
                </span>
                <em>
                  {property.missing} field{property.missing === 1 ? "" : "s"}
                </em>
                <button>
                  <Pencil size={14} />
                </button>
              </div>
            ))}
          {!incomplete && (
            <div className="attention-clear">
              <Check size={18} /> All visible listings are complete.
            </div>
          )}
          <button
            className="panel-action"
            onClick={() => onNavigate("marketplace")}
          >
            Review all incomplete listings <ArrowRight size={15} />
          </button>
        </article>
      </section>
    </div>
  );
}

type UploadPhoto = {
  id: number;
  url: string;
  name: string;
  category: string;
  file?: File;
  remoteUrl?: string;
};

const MAX_PHOTO_UPLOAD_BYTES = 620_000;

async function decodePhoto(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  close: () => void;
}> {
  try {
    const bitmap = await createImageBitmap(file);
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      close: () => bitmap.close(),
    };
  } catch {
    /* Fall back to an HTML image for browsers or formats not supported by createImageBitmap. */
  }
  const url = URL.createObjectURL(file);
  const image = new window.Image();
  image.src = url;
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () =>
      reject(
        new Error("This image format cannot be optimized in this browser."),
      );
  });
  return {
    source: image,
    width: image.naturalWidth,
    height: image.naturalHeight,
    close: () => URL.revokeObjectURL(url),
  };
}

function canvasBlob(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Unable to optimize photo.")),
      "image/jpeg",
      quality,
    ),
  );
}

async function optimizePhoto(file: File) {
  if (
    file.size <= MAX_PHOTO_UPLOAD_BYTES &&
    /image\/(jpeg|jpg|webp)/i.test(file.type)
  )
    return file;
  const decoded = await decodePhoto(file);
  try {
    let maxDimension = 1600;
    let result: Blob | null = null;
    for (const quality of [0.82, 0.72, 0.62, 0.52]) {
      const scale = Math.min(
        1,
        maxDimension / Math.max(decoded.width, decoded.height),
      );
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(decoded.width * scale));
      canvas.height = Math.max(1, Math.round(decoded.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Unable to optimize photo.");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(decoded.source, 0, 0, canvas.width, canvas.height);
      result = await canvasBlob(canvas, quality);
      if (result.size <= MAX_PHOTO_UPLOAD_BYTES) break;
      maxDimension = Math.max(900, Math.round(maxDimension * 0.82));
    }
    if (!result || result.size > 700_000)
      throw new Error(`${file.name} could not be reduced enough to upload.`);
    return new File([result], file.name.replace(/\.[^.]+$/, "") + ".jpg", {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } finally {
    decoded.close();
  }
}

type ManagedPhoto = {
  id: number;
  url: string;
  filename: string;
  category: string;
  sortOrder: number;
  isCover: boolean;
};

async function readCopiedImageFiles(includeVideos = false) {
  if (!navigator.clipboard?.read)
    throw new Error("Clipboard image reading is not available.");
  const clipboardItems = await navigator.clipboard.read();
  const pastedFiles: File[] = [];
  for (const item of clipboardItems) {
    for (const type of item.types.filter((itemType) =>
      itemType.startsWith("image/") || (includeVideos && (itemType.startsWith("video/") || itemType === "application/octet-stream")),
    )) {
      const blob = await item.getType(type);
      const extension = type.split("/")[1]?.replace("jpeg", "jpg") || "png";
      pastedFiles.push(
        new File(
          [blob],
          `pasted-photo-${Date.now()}-${pastedFiles.length + 1}.${extension}`,
          { type },
        ),
      );
    }
  }
  return pastedFiles;
}
type SensitiveListingDetails = {
  ownerContact: string;
  ownerContactPrivate: boolean;
  commissionInfo: string;
  commissionInfoPrivate: boolean;
  internalNotes: string;
  internalNotesPrivate: boolean;
};

function AddProperty({
  onSave,
  managerOptions,
  currentOwner,
}: {
  onSave: (
    raw: string,
    photos: UploadPhoto[],
    coverId: number | null,
    management: boolean,
    relationship: string,
    listingManager: string,
    sensitive: SensitiveListingDetails,
    draft: PropertyDraft,
  ) => Promise<void>;
  managerOptions: string[];
  currentOwner: string;
}) {
  const [raw, setRaw] = useState("");
  const [pdfBusy,setPdfBusy]=useState(false);
  const [pdfDragging,setPdfDragging]=useState(false);
  const [extraDetails,setExtraDetails]=useState("");
  const combinedRaw=[raw.trim(),extraDetails.trim()].filter(Boolean).join("\n\n");
  const [pdfStatus,setPdfStatus]=useState("");
  const pdfRef=useRef<HTMLInputElement>(null);
  const attachmentPasteRef=useRef<HTMLDivElement>(null);
  function pasteAttachment(event:React.ClipboardEvent<HTMLDivElement>){
    event.preventDefault();event.stopPropagation();
    if(pdfBusy||mediaBusy)return;
    const files=Array.from(event.clipboardData.files);
    if(!files.length)files.push(...Array.from(event.clipboardData.items).filter(item=>item.kind==='file').map(item=>item.getAsFile()).filter((file):file is File=>Boolean(file)));
    if(files.length!==1){setPdfStatus(files.length?'Paste one PDF or image at a time.':'No image or PDF file found on the clipboard. Copy the image itself, or use Import PDF or image.');return;}
    void importPdf(files[0]);
  }
  async function pasteAttachmentButton(){
    attachmentPasteRef.current?.focus();
    if(pdfBusy||mediaBusy)return;
    try{
      const files=await readCopiedImageFiles();
      if(!files.length){setPdfStatus('No image found. Copy an image, then paste here with Ctrl+V / Cmd+V.');return;}
      await importPdf(files[0]);
    }catch{setPdfStatus('Clipboard access is unavailable. Click this attachment area and press Ctrl+V / Cmd+V, or choose a file.');}
  }
  async function importPdf(file:File|undefined){
    if(!file||pdfBusy||mediaBusy)return;
    const isPdf=file.type==="application/pdf"||/\.pdf$/i.test(file.name);
    setPdfBusy(true);setPdfStatus("Opening attachment…");
    try{const result=isPdf?await (await import("../lib/import-property-pdf")).importPropertyPdf(file,setPdfStatus):await (await import("../lib/import-property-image")).importPropertyImage(file,setPdfStatus);
      if(result.raw)setRaw(current=>current.trim()?current+"\n\n"+result.raw:result.raw);
      if(result.files.length)await addFiles(result.files);
      setPdfStatus(result.message);
    }catch(error){setPdfStatus(error instanceof Error?error.message:"Unable to import attachment. Please retry.");}finally{setPdfBusy(false);}
  }

  const [templateEdit, setTemplateEdit] = useState<{source:string;text:string}|null>(null);
  const previewRaw=useSettledValue(combinedRaw);
  const previewDraft=useMemo(()=>organizeProperty(previewRaw),[previewRaw]);
  const generatedTemplate = useMemo(()=>previewRaw?propertyPostTemplate(previewDraft,listingTransactionLabel({rawText:previewRaw}),previewRaw):"",[previewRaw,previewDraft]);
  const templateText = templateEdit?.source===combinedRaw ? templateEdit.text : generatedTemplate;
  function useTemplate(){
    const approved=templateEdit?.source===combinedRaw?templateEdit.text:previewRaw===combinedRaw?generatedTemplate:propertyPostTemplate(organizeProperty(combinedRaw),listingTransactionLabel({rawText:combinedRaw}),combinedRaw);
    const extracted=organizeProperty(templateExtractionText(approved));
    setDraft({...extracted,approvedTemplate:approved,description:approved});
    setStep(2);
  }
  const [step, setStep] = useState<1 | 2>(1);
  const [processing, setProcessing] = useState(false);
  const [photos, setPhotos] = useState<UploadPhoto[]>([]);
  const [coverId, setCoverId] = useState<number | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [sourceMode, setSourceMode] = useState<"paste" | "link">("paste");
  const [listingUrl, setListingUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const [importNotice, setImportNotice] = useState("");
  const [pasteStatus, setPasteStatus] = useState("");
  const [mediaBusy,setMediaBusy]=useState(false);
  const mediaCompression=useRef<AbortController|null>(null);
  useEffect(()=>()=>mediaCompression.current?.abort(),[]);
  const [management, setManagement] = useState(false);
  const [relationship, setRelationship] = useState("Direct to Owner");
  const [listingManager, setListingManager] = useState(currentOwner);
  const [draft, setDraft] = useState<PropertyDraft | null>(null);
  const duplicateDraft=useMemo(()=>({... (draft||previewDraft),rawText:previewRaw,manager:listingManager,owner:currentOwner,price:moneyValue((draft||previewDraft).priceLabel),image:photos[0]?.url}),[draft,previewDraft,previewRaw,listingManager,currentOwner,photos]);
  const [sensitive, setSensitive] = useState<SensitiveListingDetails>({
    ownerContact: "",
    ownerContactPrivate: true,
    commissionInfo: "",
    commissionInfoPrivate: true,
    internalNotes: "",
    internalNotesPrivate: true,
  });
  const fileRef = useRef<HTMLInputElement>(null);
  const pasteRef = useRef<HTMLDivElement>(null);

  function analyze() {
    setProcessing(true);
    setDraft(organizeProperty(combinedRaw));
    setProcessing(false);
    setStep(2);
  }

  async function addFiles(files: FileList | File[] | null, pasted = false) {
    if (!files || mediaCompression.current) return;
    mediaCompression.current=new AbortController();setMediaBusy(true);
    try {
    const candidates = await Promise.all(Array.from(files).map(normalizePastedMedia));
    const rejected = candidates.filter(file => file.type.startsWith('video/') && !VIDEO_TYPES.includes(file.type));
    const imageFiles = candidates.filter(file => file.type.startsWith('image/') || VIDEO_TYPES.includes(file.type) && file.size > 0);
    if (!imageFiles.length) {
      setPasteStatus(
          rejected.length ? "Video not added: choose MP4 or WebM." : "No image or video file was available to paste. Your browser may not expose copied videos; use Add files or drag the file here.",
        );
      return;
    }
    for(let i=0;i<imageFiles.length;i++){if(VIDEO_TYPES.includes(imageFiles[i].type))imageFiles[i]=await compressVideo(imageFiles[i],setPasteStatus,mediaCompression.current.signal);}
    const next = imageFiles.map((file, index) => ({
      id: Date.now() * 100 + index,
      url: URL.createObjectURL(file),
      name: file.name || `Pasted photo ${index + 1}`,
      category: file.type.startsWith("video/") ? "Video" : index === 0 ? "Living / workspace" : "AI suggestion",
      file,
    }));
    setPhotos((current) => [...current, ...next]);
    setCoverId((current) => current ?? next.find(p=>!p.file.type.startsWith("video/"))?.id ?? null);
    setPasteStatus(
      `${next.filter(p=>p.file.type.startsWith('image/')).length} images and ${next.filter(p=>p.file.type.startsWith('video/')).length} videos added.${rejected.length?' Some videos were skipped: MP4/WebM only.':''}`,
    );
   }catch(error){setPasteStatus(error instanceof Error?error.message:"Unable to prepare video.");}finally{mediaCompression.current=null;setMediaBusy(false);}
  }

  function handlePhotoPaste(event: React.ClipboardEvent<HTMLDivElement>) {
    if (step !== 1) return;
    const pastedFiles = Array.from(event.clipboardData.files);
    if(!pastedFiles.length) pastedFiles.push(...Array.from(event.clipboardData.items).filter(item=>item.kind==='file').map(item=>item.getAsFile()).filter((file):file is File=>Boolean(file)));
    if (!pastedFiles.length) {
      if((event.target as HTMLElement).closest('.media-paste-target')){event.preventDefault();setPasteStatus("No video file reached the browser. For WeChat, save/download the video to your device, then use Choose saved video or drag the saved file here. Copying a message, thumbnail or link does not attach its video.");}
      return;
    }
    event.preventDefault();
    addFiles(pastedFiles, true);
  }

  async function pasteCopiedImages() {
    pasteRef.current?.focus();
    setPasteStatus("");
    try {
      const pastedFiles = await readCopiedImageFiles(true);
      addFiles(pastedFiles, true);
    } catch {
      setPasteStatus(
        "Clipboard access is unavailable. Try Ctrl+V / Cmd+V, or use Add files / drag and drop. Some browsers do not expose copied video files.",
      );
    }
  }

  function reorder(dropId: number) {
    if (dragging === null || dragging === dropId) return;
    setPhotos((items) => {
      const copy = [...items];
      const from = copy.findIndex((item) => item.id === dragging);
      const to = copy.findIndex((item) => item.id === dropId);
      const [moved] = copy.splice(from, 1);
      copy.splice(to, 0, moved);
      return copy;
    });
    setDragging(null);
  }

  async function importListingLink() {
    setImporting(true);
    setImportError("");
    setImportNotice("");
    try {
      const response = await fetch("/api/import-listing", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: listingUrl }),
      });
      const data = (await response.json()) as {
        rawText?: string;
        images?: string[];
        title?: string;
        error?: string;
        imagesOnly?: boolean;
        notice?: string;
      };
      if (!response.ok) {
        setImportError(data.error || "Unable to import this link.");
        return;
      }
      const imported = (data.images ?? []).slice(0, data.imagesOnly?60:12).map((url, index) => ({
        id: Date.now() + index,
        url,
        remoteUrl: url,
        name: `Imported photo ${index + 1}`,
        category: index === 0 ? "Cover suggestion" : "AI suggestion",
      }));
      if(data.imagesOnly){
        setPhotos(current=>[...current,...imported.filter(photo=>!current.some(existing=>existing.remoteUrl===photo.remoteUrl))]);
        setCoverId(current=>current??imported[0]?.id??null);
      }else{
        setRaw(data.rawText || data.title || "");setPhotos(imported);setCoverId(imported[0]?.id ?? null);
      }
      setImportNotice(data.notice||'');
      setSourceMode("paste");
    } catch {
      setImportError("Unable to reach the listing importer. Please try again.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="page add-page" onPaste={handlePhotoPaste}>
      <DuplicateNotice record={duplicateDraft} onMerged={()=>{setPasteStatus("Managers and selected details merged. Your draft and photos are kept here until you choose to clear them.");}}/>
      <PageTitle
        eyebrow="AI listing assistant"
        title={step === 1 ? "Add a raw property" : "Review extracted property"}
        description={
          step === 1
            ? "Paste details exactly as you received them. AI will organize, translate and flag what’s missing."
            : "Check every field before this listing reaches the marketplace."
        }
        actions={
          step === 2 ? (
            <button className="btn secondary" onClick={() => setStep(1)}>
              <ArrowLeft size={17} /> Back to raw input
            </button>
          ) : undefined
        }
      />

      <div className="workflow-steps">
        <div className="done">
          <i>
            <Check size={14} />
          </i>
          <span>
            Raw input<small>Text & photos</small>
          </span>
        </div>
        <b />
        <div className={step === 2 ? "active" : ""}>
          <i>2</i>
          <span>
            AI review<small>Verify fields</small>
          </span>
        </div>
        <b />
        <div>
          <i>3</i>
          <span>
            Marketplace<small>Save & share</small>
          </span>
        </div>
      </div>

      {step === 1 && (
        <div className="source-methods panel">
          <div>
            <strong>Choose how to add this property</strong>
            <span>Both methods continue to the same editable review.</span>
          </div>
          <div className="pdf-import" style={{padding:"12px 0"}}>
            <div ref={attachmentPasteRef} tabIndex={0} onPaste={pasteAttachment} onClick={event=>{if(event.target===event.currentTarget)attachmentPasteRef.current?.focus();}} className={`pdf-drop-zone ${pdfDragging?"dragging":""}`} role="region" aria-label="Drop property PDF or image" aria-busy={pdfBusy}
              onDragOver={event=>{event.preventDefault();event.stopPropagation();if(!pdfBusy&&!mediaBusy){event.dataTransfer.dropEffect="copy";setPdfDragging(true);}}}
              onDragLeave={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node))setPdfDragging(false);}}
              onDrop={event=>{event.preventDefault();event.stopPropagation();setPdfDragging(false);if(pdfBusy||mediaBusy)return;const files=Array.from(event.dataTransfer.files);if(files.length!==1){setPdfStatus("Drop one PDF or image at a time. You can import another after it finishes.");return;}importPdf(files[0]);}}>
            <strong>{pdfBusy?"Reading your attachment…":"Drop or paste a property PDF or image here"}</strong><span>Click this area and press Ctrl+V / Cmd+V, or choose a file below</span>
            <button type="button" className="btn secondary" disabled={pdfBusy||mediaBusy} onClick={()=>pdfRef.current?.click()}>{pdfBusy?"Reading attachment…":"Import PDF or image"}</button>
            <button type="button" className="btn secondary" disabled={pdfBusy||mediaBusy} onClick={pasteAttachmentButton}><Clipboard size={16}/> Paste image & extract details</button>
            <input ref={pdfRef} type="file" accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" hidden onChange={event=>{importPdf(event.target.files?.[0]);event.target.value="";}}/>
            </div>
            <p style={{marginTop:8}}>PDF: extract text and embedded photos (up to 50 MB / 50 pages). Image: attach the full JPG, PNG or WebP and read its English text (up to 25 MB). Review extracted details before approving. Scanned PDFs may require pasted text.</p>
            {pdfStatus&&<p role="status" aria-live="polite">{pdfStatus}</p>}
            <label className="pdf-extra-details"><strong>Additional details (optional)</strong><span>Paste missing rates, CUSA, terms, availability, or corrections. These are combined with the attachment text in the template preview. Review conflicting values before approving.</span><textarea aria-label="Additional details" value={extraDetails} onChange={event=>setExtraDetails(event.target.value)} placeholder="Rental Rate: ₱1,300/sqm/month + VAT\nCUSA: ₱189/sqm/month + VAT" rows={4}/></label>
          </div>
          <div className="source-tabs">
            <button
              className={sourceMode === "paste" ? "active" : ""}
              onClick={() => setSourceMode("paste")}
            >
              <MessageSquareText size={16} /> Paste raw details
            </button>
            <button
              className={sourceMode === "link" ? "active" : ""}
              onClick={() => setSourceMode("link")}
            >
              <Link2 size={16} /> Import listing link
            </button>
          </div>
          {importNotice&&<p role="status">{importNotice}</p>}
          {sourceMode === "link" && (
            <div className="link-import-row">
              <label>
                <Link2 size={17} />
                <input
                  type="url"
                  value={listingUrl}
                  onChange={(event) => setListingUrl(event.target.value)}
                  placeholder="Paste a public Google Photos album or Facebook, Lamudi, DotProperty link"
                />
              </label>
              <button
                className="btn primary"
                disabled={!listingUrl.trim() || importing}
                onClick={importListingLink}
              >
                {importing ? (
                  <>
                    <RefreshCw size={16} className="spin" /> Importing…
                  </>
                ) : (
                  <>
                    <Download size={16} /> Import details & photos
                  </>
                )}
              </button>
              {importError && (
                <p>
                  <AlertCircle size={14} />
                  {importError}
                </p>
              )}
              <small>
                Publicly accessible pages only. Nothing is saved until you
                review and approve it.
              </small>
            </div>
          )}
        </div>
      )}

      {step === 1 ? (
        <div className="add-grid">
          <section className="panel input-panel">
            <div className="section-title">
              <div className="number-icon">1</div>
              <div>
                <h2>Paste property details</h2>
                <p>English, Chinese or mixed language all work.</p>
              </div>
              <span className="language-chip">
                <Sparkles size={13} /> Auto-detect language
              </span>
            </div>
            <textarea
              value={raw}
              onChange={(event) => setRaw(event.target.value)}
              placeholder="Paste a chat message, owner’s notes, listing caption or any unstructured property details here…"
            />
            <div className="textarea-foot">
              <span>{raw.length} characters</span>
              <button onClick={() => setRaw("")}>
                <Trash2 size={14} /> Clear
              </button>
            </div>
            <div className="privacy-strip">
              <ShieldCheck size={17} />
              <span>
                <strong>Private content stays separate.</strong> Contact
                details, commission and internal notes will never appear in the
                public-style listing.
              </span>
            </div>
            <div className={`management-control ${management ? "active" : ""}`}>
              <span className="management-icon">
                <ShieldCheck size={18} />
              </span>
              <span>
                <strong>Management listing</strong>
                <small>
                  Turn on for company-managed inventory. A visible tag will
                  appear across the marketplace.
                </small>
              </span>
              <button
                className={`switch ${management ? "on" : ""}`}
                onClick={() => setManagement(!management)}
                aria-pressed={management}
                aria-label="Mark as management listing"
              >
                <i />
              </button>
            </div>
            <label className="record-choice">
              <span>
                <strong>Listing relationship</strong>
                <small>Choose how this property was sourced.</small>
              </span>
              <select
                value={relationship}
                onChange={(event) => setRelationship(event.target.value)}
              >
                <option>Exclusive Listing</option>
                <option>Direct to Owner</option>
                <option>Open Listing</option>
                <option>Indirect Listing</option>
                <option>Co-broker Listing</option>
              </select>
            </label>
            <label className="record-choice">
              <span>
                <strong>Listing manager</strong>
                <small>
                  Select an active profile or type a new manager name.
                </small>
              </span>
              <ManagerInput value={listingManager} onChange={setListingManager} options={managerOptions} />
            </label>
          </section>

          <section className="panel photo-panel">
            <div className="section-title">
              <div className="number-icon">2</div>
              <div>
                <h2>Add property photos & videos</h2>
                <p>
                  Optional · Photos are optimized; videos over 25 MB are compressed automatically, then uploaded after the listing saves. Keep this tab open during compression.
                </p>
              </div>
            </div>
            {photos.length === 0 ? (
              <>
                <button
                  className="upload-zone"
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    addFiles(event.dataTransfer.files);
                  }}
                >
                  <span>
                    <Upload size={23} />
                  </span>
                  <strong>Drop photos or videos here, or click to browse</strong>
                  <small>
                    JPG, PNG, WEBP · MP4, WebM · Larger videos compress automatically
                  </small>
                </button>
                <div className="photo-paste-row">
                  <button type="button" onClick={pasteCopiedImages}>
                    <Clipboard size={15} /> Paste copied images / videos
                  </button>
                  <small>or press Ctrl+V / Cmd+V. If your browser cannot paste a video file, drag it here or browse.</small>
                </div>
              </>
            ) : (
              <>
                <div className="photo-tools">
                  <span>
                    <ImageIcon size={15} />
                    {photos.length} file{photos.length > 1 ? "s" : ""}
                  </span>
                  <div>
                    <button type="button" onClick={pasteCopiedImages}>
                      <Clipboard size={14} /> Paste images / videos
                    </button>
                    <button onClick={() => fileRef.current?.click()}>
                      <Plus size={14} /> Add files
                    </button>
                  </div>
                </div>
                <div className="photo-grid">
                  {photos.map((photo) => (
                    <div
                      className={`upload-thumb ${coverId === photo.id ? "cover" : ""}`}
                      key={photo.id}
                      draggable
                      onDragStart={() => setDragging(photo.id)}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={() => reorder(photo.id)}
                    >
                      {photo.file?.type.startsWith("video/") ? <video src={photo.url} controls playsInline preload="metadata" aria-label={photo.name}/> : <img src={photo.url} alt={photo.name} />}
                      {coverId === photo.id && (
                        <span className="cover-badge">
                          <Star size={11} fill="currentColor" /> Cover
                        </span>
                      )}
                      <div className="thumb-actions">
                        <button
                          onClick={() => setCoverId(photo.id)}
                          disabled={photo.file?.type.startsWith("video/")}
                          title="Set as cover (photos only)"
                        >
                          <Star size={13} />
                        </button>
                        <button
                          onClick={() =>
                            setPhotos((list) =>
                              list.filter((item) => item.id !== photo.id),
                            )
                          }
                          title="Remove"
                        >
                          <X size={13} />
                        </button>
                      </div>
                      <select
                        value={photo.category}
                        onChange={(event) =>
                          setPhotos((list) =>
                            list.map((item) =>
                              item.id === photo.id
                                ? { ...item, category: event.target.value }
                                : item,
                            ),
                          )
                        }
                      >
                        {photo.file?.type.startsWith("video/") && <option>Video</option>}
                        <option>AI suggestion</option>
                        <option>Exterior</option>
                        <option>Living / workspace</option>
                        <option>Bedroom</option>
                        <option>Kitchen</option>
                        <option>Bathroom</option>
                        <option>Amenity</option>
                        <option>Floor plan</option>
                      </select>
                    </div>
                  ))}
                </div>
                <p className="drag-hint">
                  Drag photos to reorder · Choose a cover · AI categories remain
                  editable
                </p>
              </>
            )}
            <div ref={pasteRef} className="media-paste-target" tabIndex={0} role="group" aria-label="Paste image or video files" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void addFiles(e.dataTransfer.files);}}>
              <strong>Click here, then press Ctrl+V / Cmd+V</strong>
              <p>Paste or drop image/video files. From WeChat: save the video to your device first if pasting only copies a message, link or thumbnail.</p>
              <button type="button" className="btn secondary" onClick={()=>fileRef.current?.click()}>Choose saved video or image</button>
            </div>
            {mediaBusy && <button type="button" className="btn secondary" onClick={()=>mediaCompression.current?.abort()}>Cancel compression</button>}
            {pasteStatus && (
              <p
                className={`photo-paste-status ${pasteStatus.includes("added") ? "success" : ""}`}
              >
                {pasteStatus.includes("added") ? (
                  <Check size={13} />
                ) : (
                  <AlertCircle size={13} />
                )}
                {pasteStatus}
              </p>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*,video/mp4,video/webm,.mp4,.webm"
              multiple
              hidden
              onChange={(event) => {addFiles(event.target.files);event.target.value="";}}
            />
          </section>

          {combinedRaw && <section className="panel template-preview" style={{gridColumn:"1 / -1"}}>
            <div className="panel-head"><div><h2>Default template preview</h2><p>Review or edit your post, then use it to populate extracted information. Your original raw details and attached media are preserved.</p></div></div>
            <AssistWithAI raw={combinedRaw} disabled={pdfBusy||mediaBusy}/>
            <label><span>Generated property post</span><textarea aria-label="Generated property post" value={templateText} onChange={event=>setTemplateEdit({source:combinedRaw,text:event.target.value})} style={{width:"100%",minHeight:420,lineHeight:1.7,padding:18,whiteSpace:"pre-wrap"}} /></label>
            <div className="preview-actions"><button type="button" className="btn secondary" onClick={()=>setTemplateEdit(null)}>Reset from raw details</button><button type="button" className="btn primary" disabled={!templateText.trim()||mediaBusy||pdfBusy} onClick={useTemplate}>Use in extracted information <ArrowRight size={16}/></button></div>
          </section>}

          <aside className="ai-explainer">
            <div className="spark-orb">
              <Sparkles size={20} />
            </div>
            <div>
              <strong>What AI will do</strong>
              <p>
                Organize stated facts into a reviewable template. Use Assist with AI
                to translate and refine it in your ChatGPT account.
              </p>
            </div>
            <ul>
              <li>
                <Check size={14} /> Never invent missing data
              </li>
              <li>
                <Check size={14} /> Flag confidence per field
              </li>
              <li>
                <Check size={14} /> Keep originals editable
              </li>
            </ul>
          </aside>

          <div className="analyze-row">
            <span>
              <ShieldCheck size={16} /> Nothing saves until you approve the
              review.
            </span>
            <button
              className="btn primary large"
              onClick={analyze}
              disabled={!combinedRaw || processing || mediaBusy || pdfBusy}
            >
              {processing ? (
                <>
                  <RefreshCw size={18} className="spin" /> Analyzing details…
                </>
              ) : (
                <>
                  <Sparkles size={18} /> Analyze with AI
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        draft && (
          <ReviewScreen
            draft={draft}
            setDraft={setDraft}
            management={management}
            setManagement={setManagement}
            relationship={relationship}
            setRelationship={setRelationship}
            listingManager={listingManager}
            setListingManager={setListingManager}
            managerOptions={managerOptions}
            sensitive={sensitive}
            setSensitive={setSensitive}
            onSave={() =>
              onSave(
                combinedRaw,
                photos,
                coverId,
                management,
                relationship,
                listingManager || currentOwner,
                sensitive,
                draft,
              )
            }
          />
        )
      )}
    </div>
  );
}

function Confidence({ value }: { value: string }) {
  return (
    <span className={`confidence ${value.toLowerCase().replaceAll(" ", "-")}`}>
      {value === "Confirmed" && <Check size={11} />}
      {value}
    </span>
  );
}

type PropertyReviewField = { key: keyof PropertyDraft; label: string };

const coreReviewFields: PropertyReviewField[] = [
  { key: "title", label: "Title" },
  { key: "transaction", label: "Transaction" },
  { key: "category", label: "Category" },
  { key: "type", label: "Property type" },
  { key: "location", label: "Location" },
  { key: "projectName", label: "Project / village / building" },
  { key: "area", label: "Floor / lot area" },
  { key: "priceLabel", label: "Price / rental rate" },
];

function reviewFieldsFor(draft: PropertyDraft): PropertyReviewField[] {
  const kind = requirementKind(draft.category, draft.type);
  const specific: PropertyReviewField[] =
    kind === "residential"
      ? [
          { key: "beds", label: "Bedrooms" },
          { key: "baths", label: "Toilet & baths" },
          { key: "parking", label: "Parking" },
          { key: "furnishing", label: "Furnishing" },
        ]
      : kind === "warehouse"
        ? [
            { key: "intendedUse", label: "Warehouse use" },
            { key: "ceilingHeight", label: "Clear height" },
            { key: "truckAccess", label: "Truck access" },
            { key: "loadingBays", label: "Loading bays" },
            { key: "powerRequirement", label: "Power supply" },
            { key: "officeComponent", label: "Office component" },
            { key: "floodFree", label: "Flood-free" },
            { key: "parking", label: "Parking / staging slots" },
            { key: "furnishing", label: "Warehouse condition" },
          ]
        : kind === "office"
          ? [
              { key: "intendedUse", label: "Office use" },
              { key: "workstations", label: "Workstations" },
              { key: "privateRooms", label: "Private rooms" },
              { key: "meetingRooms", label: "Meeting rooms" },
              { key: "operatingHours", label: "Operating hours" },
              { key: "backupPower", label: "Backup power" },
              { key: "parking", label: "Parking" },
              { key: "furnishing", label: "Fit-out condition" },
            ]
          : draft.category === "Building"
            ? [
                { key: "intendedUse", label: "Building use" },
                { key: "floorLevel", label: "Floors / storeys" },
                { key: "frontage", label: "Road frontage" },
                { key: "backupPower", label: "Backup power" },
                { key: "parking", label: "Parking" },
                { key: "furnishing", label: "Building condition" },
              ]
            : draft.category === "Lot Only"
              ? [
                  { key: "intendedUse", label: "Land use / zoning" },
                  { key: "frontage", label: "Road frontage" },
                  { key: "floodFree", label: "Flood-free" },
                  { key: "furnishing", label: "Site condition" },
                ]
              : draft.category === "Island"
                ? [
                    { key: "intendedUse", label: "Island use / concept" },
                    { key: "frontage", label: "Beach / shoreline frontage" },
                    { key: "floorLevel", label: "Terrain / topography" },
                    { key: "furnishing", label: "Development status" },
                  ]
                : draft.category === "Resort"
                  ? [
                      { key: "intendedUse", label: "Resort concept / use" },
                      { key: "frontage", label: "Beach / road frontage" },
                      { key: "operatingHours", label: "Operating status" },
                      { key: "backupPower", label: "Backup power" },
                      { key: "parking", label: "Guest parking" },
                      { key: "furnishing", label: "Resort condition" },
                    ]
                  : [
                      { key: "intendedUse", label: "Intended use" },
                      { key: "frontage", label: "Frontage" },
                      { key: "floorLevel", label: "Floor level" },
                      {
                        key: "foodUseAllowed",
                        label: "Food / F&B use allowed",
                      },
                      { key: "parking", label: "Parking" },
                      { key: "furnishing", label: "Handover condition" },
                    ];
  return [
    ...coreReviewFields,
    ...specific,
    { key: "availability", label: "Availability" },
    { key: "terms", label: "Terms" },
    { key: "features", label: "Property features" },
    { key: "amenities", label: "Amenities" },
  ];
}

const reviewSelectOptions: Partial<Record<keyof PropertyDraft, string[]>> = {
  transaction: ["For Lease", "For Sale"],
  category: [...propertyCategories],
  beds: [
    "Studio",
    "1 Bedroom",
    "2 Bedrooms",
    "3 Bedrooms",
    "4 Bedrooms",
    "5 Bedrooms",
    "6+ Bedrooms",
  ],
  baths: [
    "1 Bathroom",
    "2 Bathrooms",
    "3 Bathrooms",
    "4 Bathrooms",
    "5+ Bathrooms",
  ],
  parking: [
    "No parking",
    "1 Parking Slot",
    "2 Parking Slots",
    "3 Parking Slots",
    "4+ Parking Slots",
  ],
  furnishing: [
    "Fully Furnished",
    "Semi-Furnished",
    "Unfurnished",
    "Fully Fitted",
    "Semi-Fitted",
    "Warm Shell",
    "Shell and Core",
    "Bare",
  ],
  truckAccess: ["40-footer access", "20-footer access", "Light truck only"],
  floodFree: ["true", "false"],
  foodUseAllowed: ["true", "false"],
  availability: [
    "Ready for Occupancy",
    "Available Immediately",
    "Available by Appointment",
    "To Be Confirmed",
  ],
};

const reviewDatalistOptions: Partial<Record<keyof PropertyDraft, string[]>> = {
  type: [
    "Condominium Unit",
    "House and Lot",
    "Residential Lot",
    "Office Space",
    "Retail Space",
    "Commercial Space",
    "Commercial Lot",
    "Warehouse",
    "Industrial Lot",
    "Building",
  ],
  location: [
    "Bonifacio Global City, Taguig City",
    "Makati City",
    "Pasay City",
    "Pasig City",
    "Parañaque City",
    "Mandaluyong City",
    "Quezon City",
    "Muntinlupa City",
    "Carmona, Cavite",
    "Calamba, Laguna",
    "Sta. Rosa, Laguna",
    "Tagaytay City",
  ],
  area: [
    "20 sqm",
    "30 sqm",
    "50 sqm",
    "80 sqm",
    "100 sqm",
    "150 sqm",
    "200 sqm",
    "500 sqm",
    "1,000 sqm",
    "1,500 sqm",
  ],
  terms: [
    "1 Year Minimum Lease",
    "2 Years Minimum Lease",
    "3 Years Minimum Lease",
    "5 Years Minimum Lease",
    "2 Months Security Deposit · 2 Months Advance",
    "3 Months Security Deposit · 3 Months Advance",
    "Negotiable",
  ],
};

function ReviewScreen({
  draft,
  setDraft,
  onSave,
  management,
  setManagement,
  relationship,
  setRelationship,
  listingManager,
  setListingManager,
  managerOptions,
  sensitive,
  setSensitive,
}: {
  draft: PropertyDraft;
  setDraft: (draft: PropertyDraft) => void;
  onSave: () => Promise<void>;
  management: boolean;
  setManagement: (value: boolean) => void;
  relationship: string;
  setRelationship: (value: string) => void;
  listingManager: string;
  setListingManager: (value: string) => void;
  managerOptions: string[];
  sensitive: SensitiveListingDetails;
  setSensitive: (value: SensitiveListingDetails) => void;
}) {
  const [tab, setTab] = useState<"listing" | "private">("listing");
  const [saving, setSaving] = useState(false);
  const reviewFields = reviewFieldsFor(draft);
  const missingFields = reviewFields.filter(
    (field) => !draft[field.key] || draft[field.key] === "Not provided",
  );
  const updateField = (key: keyof PropertyDraft, value: string) => {
    if (key === "category") {
      const category = value as PropertyDraft["category"];
      const type = requirementTypeOptions(category)[0] || "Not provided";
      const kind = requirementKind(category, type);
      setDraft({
        ...draft,
        category,
        type,
        furnishing: furnishingChoices(category).length ? "Not provided" : "Not applicable",
        beds: kind === "residential" ? draft.beds : "Not provided",
        baths: kind === "residential" ? draft.baths : "Not provided",
      });
      return;
    }
    if (key === "type") {
      const kind = requirementKind(draft.category, value);
      setDraft({
        ...draft,
        type: value,
        beds: kind === "residential" ? draft.beds : "Not provided",
        baths: kind === "residential" ? draft.baths : "Not provided",
      });
      return;
    }
    setDraft({ ...draft, [key]: value });
  };
  return (
    <div className="review-grid">
      <div className="demo-review-note">
        <Sparkles size={16} />
        <span>
          <strong>Editable review</strong> — confirm every extracted field
          before saving. Missing information stays marked as Not provided.
        </span>
      </div>
      <section className="panel extracted-panel">
        <div className="panel-head review-head">
          <div>
            <h2>Extracted information</h2>
            <p>
              {reviewFields.length - missingFields.length} fields found · Review
              anything marked not provided.
            </p>
          </div>
          <span className="ai-chip">
            <Sparkles size={13} /> Organized
          </span>
        </div>
        {draft.approvedTemplate && <label style={{display:"block",padding:"0 20px 20px"}}><strong>Approved property post</strong><textarea aria-label="Approved property post" value={draft.approvedTemplate} onChange={event=>setDraft({...draft,approvedTemplate:event.target.value,description:event.target.value})} style={{width:"100%",minHeight:260,lineHeight:1.6,marginTop:10,padding:14}}/><small>This post will be saved as the listing description. If you change extracted fields below, update this post to match.</small></label>}
        <div className="fields-grid">
          {reviewFields.map((field) => {
            const value = draft[field.key];
            const missing = !value || value === "Not provided";
            const selectOptions = field.key === "furnishing" ? (furnishingChoices(draft.category).length ? furnishingChoices(draft.category) : ["Not applicable"]) : reviewSelectOptions[field.key];
            const datalistOptions = reviewDatalistOptions[field.key];
            const listId = datalistOptions
              ? `review-${field.key}-options`
              : undefined;
            return (
              <label className={missing ? "missing-field" : ""} key={field.key}>
                <span>
                  {field.label}
                  <Confidence value={missing ? "Not provided" : "Confirmed"} />
                </span>
                {field.key === "type" ? (
                  <RequirementTypeSelect
                    category={draft.category}
                    value={value}
                    onChange={(nextValue) => updateField("type", nextValue)}
                  />
                ) : selectOptions ? (
                  <select
                    value={value}
                    onChange={(event) =>
                      updateField(field.key, event.target.value)
                    }
                  >
                    <option value="Not provided">Choose an option</option>
                    {value &&
                      value !== "Not provided" &&
                      !selectOptions.includes(value) && (
                        <option value={value}>{value}</option>
                      )}
                    {selectOptions.map((option) => (
                      <option key={option} value={option}>
                        {option === "true"
                          ? "Yes"
                          : option === "false"
                            ? "No"
                            : option}
                      </option>
                    ))}
                  </select>
                ) : datalistOptions ? (
                  <div className="review-combo-field">
                    <input
                      list={listId}
                      value={value}
                      onChange={(event) =>
                        updateField(field.key, event.target.value)
                      }
                    />
                    <select
                      aria-label={`Common ${field.label} choices`}
                      value=""
                      onChange={(event) => {
                        if (event.target.value)
                          updateField(field.key, event.target.value);
                      }}
                    >
                      <option value="">Common choices</option>
                      {datalistOptions.map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                    <datalist id={listId}>
                      {datalistOptions.map((option) => (
                        <option key={option} value={option} />
                      ))}
                    </datalist>
                  </div>
                ) : (
                  <input
                    value={value}
                    onChange={(event) =>
                      updateField(field.key, event.target.value)
                    }
                  />
                )}
              </label>
            );
          })}
        </div>
        <div className="missing-card">
          <div className="missing-icon">
            {missingFields.length ? (
              <AlertCircle size={18} />
            ) : (
              <Check size={18} />
            )}
          </div>
          <div>
            <strong>
              {missingFields.length
                ? "Missing information"
                : "Core information complete"}
            </strong>
            <p>
              {missingFields.length
                ? "These details were not found in the source text."
                : "No core extracted fields are missing."}
            </p>
            {missingFields.length > 0 && (
              <ul>
                {missingFields.map((field) => (
                  <li key={field.key}>{field.label}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section className="panel preview-panel">
        <div className="preview-tabs">
          <button
            className={tab === "listing" ? "active" : ""}
            onClick={() => setTab("listing")}
          >
            Formal listing
          </button>
          <button
            className={tab === "private" ? "active" : ""}
            onClick={() => setTab("private")}
          >
            <Lock size={13} /> Private notes
          </button>
        </div>
        {tab === "listing" ? (
          <div className="formal-preview">
            <div className="preview-label">
              <span>Generated preview</span>
              <button>
                <Pencil size={13} /> Edit
              </button>
            </div>
            <h2>{draft.title}</h2>
            <p className="formal-location">
              <MapPin size={14} /> {draft.location}
            </p>
            <h3>Introduction</h3>
            <p style={{whiteSpace:"pre-wrap"}}>{draft.approvedTemplate || draft.description}</p>
            <h3>Property Details</h3>
            <ul>
              <li>Transaction: {draft.transaction}</li>
              <li>
                Property type: {draft.category} · {draft.type}
              </li>
              <li>Floor / lot area: {draft.area}</li>
              {requirementKind(draft.category, draft.type) ===
                "residential" && <li>Bedrooms: {draft.beds}</li>}
              {requirementKind(draft.category, draft.type) ===
                "residential" && <li>Bathrooms: {draft.baths}</li>}
              <li>Parking: {draft.parking}</li>
              <li>Condition: {draft.furnishing}</li>
              {reviewFields
                .filter((field) =>
                  [
                    "intendedUse",
                    "ceilingHeight",
                    "truckAccess",
                    "loadingBays",
                    "powerRequirement",
                    "officeComponent",
                    "floodFree",
                    "workstations",
                    "privateRooms",
                    "meetingRooms",
                    "operatingHours",
                    "backupPower",
                    "frontage",
                    "floorLevel",
                    "foodUseAllowed",
                  ].includes(field.key),
                )
                .filter(
                  (field) =>
                    draft[field.key] && draft[field.key] !== "Not provided",
                )
                .map((field) => (
                  <li key={field.key}>
                    {field.label}:{" "}
                    {draft[field.key] === "true"
                      ? "Yes"
                      : draft[field.key] === "false"
                        ? "No"
                        : draft[field.key]}
                  </li>
                ))}
              <li>Availability: {draft.availability}</li>
            </ul>
            <h3>Price and Terms</h3>
            <p>
              <strong>{formatPropertyPrice({...draft,area:Number(draft.area)})}</strong>
              <br />
              {draft.terms}
            </p>
            <h3>Features and Amenities</h3>
            <p>
              {[draft.features, draft.amenities]
                .filter((value) => value && value !== "Not provided")
                .join(" · ") || "Not provided"}
            </p>
            <div className="preview-actions">
              <button className="btn secondary">
                <RefreshCw size={15} /> Regenerate
              </button>
              <button className="btn secondary">
                <Copy size={15} /> Copy preview
              </button>
            </div>
          </div>
        ) : (
          <div className="private-preview">
            <div className="privacy-header">
              <Lock size={18} />
              <span>
                <strong>Control privacy for each detail</strong>
                <small>
                  Private fields are returned only to the listing owner and are
                  excluded from copy/share output.
                </small>
              </span>
            </div>
            <SensitiveField
              label="Owner / contact information"
              value={sensitive.ownerContact}
              placeholder="Owner name, mobile number, email or WeChat"
              isPrivate={sensitive.ownerContactPrivate}
              onValue={(ownerContact) =>
                setSensitive({ ...sensitive, ownerContact })
              }
              onPrivacy={(ownerContactPrivate) =>
                setSensitive({ ...sensitive, ownerContactPrivate })
              }
            />
            <SensitiveField
              label="Commission information"
              value={sensitive.commissionInfo}
              placeholder="Commission rate, release terms or broker notes"
              isPrivate={sensitive.commissionInfoPrivate}
              onValue={(commissionInfo) =>
                setSensitive({ ...sensitive, commissionInfo })
              }
              onPrivacy={(commissionInfoPrivate) =>
                setSensitive({ ...sensitive, commissionInfoPrivate })
              }
            />
            <SensitiveField
              label="Internal notes"
              value={sensitive.internalNotes}
              placeholder="Owner instructions, access notes or follow-up reminders"
              isPrivate={sensitive.internalNotesPrivate}
              onValue={(internalNotes) =>
                setSensitive({ ...sensitive, internalNotes })
              }
              onPrivacy={(internalNotesPrivate) =>
                setSensitive({ ...sensitive, internalNotesPrivate })
              }
            />
            <div
              className={`management-control review-management ${management ? "active" : ""}`}
            >
              <span className="management-icon">
                <ShieldCheck size={18} />
              </span>
              <span>
                <strong>Management listing</strong>
                <small>
                  {management
                    ? "This listing will carry a visible Management Listing tag."
                    : "This listing will be saved as a regular owner listing."}
                </small>
              </span>
              <button
                className={`switch ${management ? "on" : ""}`}
                onClick={() => setManagement(!management)}
                aria-pressed={management}
              >
                <i />
              </button>
            </div>
            <label className="record-choice">
              <span>
                <strong>Listing relationship</strong>
                <small>This tag will be visible to authorized employees.</small>
              </span>
              <select
                value={relationship}
                onChange={(event) => setRelationship(event.target.value)}
              >
                <option>Exclusive Listing</option>
                <option>Direct to Owner</option>
                <option>Open Listing</option>
                <option>Indirect Listing</option>
                <option>Co-broker Listing</option>
              </select>
            </label>
            <label className="record-choice">
              <span>
                <strong>Listing manager</strong>
                <small>
                  The uploader remains recorded separately for accountability.
                </small>
              </span>
              <ManagerInput value={listingManager} onChange={setListingManager} options={managerOptions} />
            </label>
          </div>
        )}
      </section>

      <div className="review-footer">
        <span>
          <ShieldCheck size={16} /> Google Sheets is connected and logs the
          shareable record after saving.
        </span>
        <div>
          <button className="btn secondary">Save draft</button>
          <button
            className="btn primary"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              try {
                await onSave();
              } finally {
                setSaving(false);
              }
            }}
          >
            {saving ? (
              <>
                <RefreshCw size={17} className="spin" /> Saving…
              </>
            ) : (
              <>
                <Check size={17} /> Save to marketplace
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function SensitiveField({
  label,
  value,
  placeholder,
  isPrivate,
  onValue,
  onPrivacy,
}: {
  label: string;
  value: string;
  placeholder: string;
  isPrivate: boolean;
  onValue: (value: string) => void;
  onPrivacy: (value: boolean) => void;
}) {
  return (
    <div className="sensitive-field">
      <div className="sensitive-field-head">
        <strong>{label}</strong>
        <button
          className={`privacy-toggle ${isPrivate ? "private" : "shared"}`}
          onClick={() => onPrivacy(!isPrivate)}
          aria-pressed={isPrivate}
        >
          {isPrivate ? (
            <>
              <Lock size={13} /> Private — owner only
            </>
          ) : (
            <>
              <Users size={13} /> Shared with employees
            </>
          )}
        </button>
      </div>
      <textarea
        value={value}
        placeholder={placeholder}
        onChange={(event) => onValue(event.target.value)}
      />
      <small>
        {isPrivate
          ? "Hidden from other profiles, search, matching and copied listings."
          : "Visible to authorized employees and included when the listing is copied."}
      </small>
    </div>
  );
}

function ProjectName({ property }: { property: Property }) {
  const name = detectProjectName(property);
  return name ? <p className="listing-project"><Building2 size={14} /><span>{name}</span></p> : null;
}

function ProjectNameEditor({ property, onSave }: { property: Property; onSave: (id: number, name: string) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  return <div className="project-name-editor">
    <ProjectName property={property} />
    {!editing ? <button type="button" onClick={() => { setValue(detectProjectName(property)); setError(""); setEditing(true); }}>
      <Pencil size={12} />{detectProjectName(property) ? "Edit project" : "Add project name"}
    </button> : <div>
      <input aria-label="Project name" maxLength={120} value={value} onChange={(event) => setValue(event.target.value)} placeholder="Project / village / building name" />
      <button type="button" disabled={saving} onClick={async () => {
        setSaving(true); setError("");
        try { await onSave(property.id, value); setEditing(false); }
        catch (error) { setError(error instanceof Error ? error.message : "Unable to save project name"); }
        finally { setSaving(false); }
      }}>{saving ? "Saving…" : "Save"}</button>
      <button type="button" disabled={saving} onClick={() => setEditing(false)}>Cancel</button>
      <small>Leave blank to use automatic detection.</small>
      {error && <p role="alert">{error}</p>}
    </div>}
  </div>;
}

function AddressEditor({ property, onSave }: { property: Property; onSave: (id: number, name: string) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  return <div className="project-name-editor">
    <p className="location"><MapPin size={14} />{cardAddress(property)}</p>
    {!editing ? <button type="button" onClick={() => { setValue((property.location === "Not provided" ? "" : property.location)); setError(""); setEditing(true); }}>
      <Pencil size={12} />{(property.location === "Not provided" ? "" : property.location) ? "Edit address" : "Add address"}
    </button> : <div>
      <input aria-label="Address" maxLength={500} value={value} onChange={(event) => setValue(event.target.value)} placeholder="Street, barangay, city / full property address" />
      <button type="button" disabled={saving} onClick={async () => {
        setSaving(true); setError("");
        try { await onSave(property.id, value); setEditing(false); }
        catch (error) { setError(error instanceof Error ? error.message : "Unable to save address"); }
        finally { setSaving(false); }
      }}>{saving ? "Saving…" : "Save"}</button>
      <button type="button" disabled={saving} onClick={() => setEditing(false)}>Cancel</button>
      <small>This updates the listing address / location. Separate multiple locations with | (for example: Makati | BGC).</small>
      {error && <p role="alert">{error}</p>}
    </div>}
  </div>;
}

function ListingScopeFilter({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <label><span>Listing source</span><select value={value} onChange={(event) => onChange(event.target.value)}>
    <option value="all">All listings</option>
    <option value="management">Management listings</option>
    <option value="non-management">Non-management listings</option>
    <option value="other-users">Other users’ listings</option>
  </select></label>;
}

function CopyListingLink({ property, className = "" }: { property: Property; className?: string }) {
  const [copied, setCopied] = useState(false);
  const [manualLink, setManualLink] = useState("");
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);
  async function copyLink(event: React.MouseEvent) {
    event.stopPropagation();
    const url = property.source ? property.sourceUrl : listingLink(window.location.origin, property.id);
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setManualLink("");
    } catch {
      setManualLink(url);
    }
  }
  return <span className="listing-copy-control" onClick={(event) => event.stopPropagation()}>
    <button type="button" className={className} onClick={copyLink} aria-label={`Copy link to ${property.title}`}>
      {copied ? <Check size={15} /> : <Link2 size={15} />}
      <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
    </button>
    {manualLink && <label className="manual-listing-link">Select and copy this link:
      <input aria-label="Listing link" value={manualLink} readOnly onFocus={(event) => event.target.select()} autoFocus />
    </label>}
  </span>;
}

const PropertyCard = memo(PropertyCardView);
function PropertyCardView({
  onProjectNameSave,
  onAddressSave,
  property,
  marketHighlight,
  currentOwner,
  list,
  onLock,
  onStatusChange,
  onDelete,
  onCopy,
  onOpen,
  onEdit,
  onOwnerProfile,
  selected,
  onSelect,
  mergeSelected,
  onMergeSelect,
  pdfSelected,
  onPdfSelect,
}: {
  onProjectNameSave?: (id: number, name: string) => Promise<void>;
  onAddressSave?: (id: number, name: string) => Promise<void>;
  property: Property;
  marketHighlight?: string;
  currentOwner: string;
  list: boolean;
  onLock: (id: number) => void;
  onStatusChange?: (id: number, status: string) => Promise<void>;
  onDelete?: (id: number) => Promise<void>;
  onCopy: (property: Property) => void;
  onOpen: (property: Property) => void;
  onEdit?: (property: Property) => void;
  onOwnerProfile?: (name: string) => void;
  mergeSelected?: boolean;
  onMergeSelect?: (id:number)=>void;
  pdfSelected?: boolean;
  onPdfSelect?: (id:number)=>void;
  selected?: boolean;
  onSelect?: (id: number) => void;
}) {
  const locationOptions = useMemo(() => listingLocationOptions(property), [property.location, property.rawText]);
  const unitOptions = useMemo(() => listingUnitOptions(property), [property.rawText, property.type, property.title]);
  const dualOffer = listingTransactions(property).length === 2;
  const canLock = property.owner === currentOwner && !property.source;
  const canEdit = (property.canEdit || property.owner === currentOwner) && !property.source;
  return (
    <article
      className={`property-card ${list ? "list" : ""} ${property.source ? "external" : ""} ${marketHighlight ? "market-top-card" : ""}`}
    >
      {onMergeSelect&&<label className="pdf-card-select"><input type="checkbox" checked={!!mergeSelected} onChange={()=>onMergeSelect(property.id)} aria-label={`Select listing ${property.id} for merge`}/><span>{mergeSelected?'Selected for merge':'Select for merge'}</span></label>}
      {onPdfSelect&&<label className="pdf-card-select"><input type="checkbox" checked={!!pdfSelected} onChange={()=>onPdfSelect(property.id)} aria-label={`Select listing ${property.id} for PDF`}/><span>{pdfSelected?"Selected for PDF":"Select for combined PDF"}</span></label>}
      <div className="property-photo">
        <ListingPhotoCarousel property={property} onOpen={() => onOpen(property)} />
        <span
          className={`transaction ${dualOffer ? "dual" : property.transaction === "For Sale" ? "sale" : "lease"}`}
        >
          {listingTransactionLabel(property)}
        </span>
        {property.featured && (
          <span className="featured">
            <Star size={11} fill="currentColor" /> Featured
          </span>
        )}
        {property.source && (
          <span className="source-badge">
            <ExternalLink size={11} /> External · {property.source}
          </span>
        )}
        {property.sample && (
          <span className="sample-badge">
            <Sparkles size={11} /> Sample only
          </span>
        )}
        {isRecentUpload(property) && (
          <span className="recent-upload-badge">
            <Sparkles size={11} /> Recent upload
          </span>
        )}
        {property.management && (
          <span className="management-badge">
            <ShieldCheck size={11} /> Management Listing
          </span>
        )}
        {property.locked && (
          <span className="private-badge">
            <Lock size={12} /> Private
          </span>
        )}
        {canLock && (
          <button
            className="photo-lock"
            onClick={(event) => {
              event.stopPropagation();
              onLock(property.id);
            }}
            title={property.locked ? "Unlock listing" : "Lock listing"}
          >
            {property.locked ? <Lock size={16} /> : <Unlock size={16} />}
          </button>
        )}
      </div>
      <div className="property-content">
        <DuplicateNotice record={property} compact/>
        {marketHighlight && <div className="market-top-label"><Star size={14} fill="currentColor" />{marketHighlight}</div>}
        <div className="property-head">
          <span>{property.type}</span>
          {property.relationship && (
            <em className="record-tag relationship-tag" data-relationship={property.relationship.trim()}>{property.relationship}</em>
          )}
        </div>
        <h3 onClick={() => onOpen(property)}>{propertyCardTitle(property)}</h3>
        {canEdit && !property.sample && onAddressSave ? <AddressEditor property={property} onSave={onAddressSave}/> : <p className="location"><MapPin size={14}/>{cardAddress(property)}</p>}
        {canEdit && !property.sample && onProjectNameSave ? <ProjectNameEditor property={property} onSave={onProjectNameSave} /> : <ProjectName property={property} />}
        {dualOffer && <div className="dual-offer-indicator" aria-label="Available for both sale and lease"><span>For Sale</span><b>+</b><span>For Lease</span></div>}
        {locationOptions && <div className="unit-options-indicator" aria-label="Multiple locations"><strong>{locationOptions.label}</strong><span>{locationOptions.details}</span></div>}
        {unitOptions && <div className="unit-options-indicator"><strong>{unitOptions.label}</strong><span>{unitOptions.details}</span></div>}
        <ListingRates property={property}/>
        <div className="property-specs">
          <span>
            <Building2 size={14} />
            {property.area.toLocaleString()} sqm
          </span>
          {property.beds !== undefined && (
            <span>
              <BedDouble size={14} />
              {property.beds} bed{property.beds !== 1 ? "s" : ""}
            </span>
          )}
          {property.baths !== undefined && (
            <span>
              <Bath size={14} />
              {property.baths} bath{property.baths !== 1 ? "s" : ""}
            </span>
          )}
          <span>
            <ParkingCircle size={14} />
            {property.parking || "—"}
          </span>
        </div>
        <div className="property-meta">
          <span>{property.furnishing}</span>
          <i /> <span>{property.availability}</span>
        </div>
        <div className="record-status-row">
          <span
            className={`record-status ${String(property.status || "Active")
              .toLowerCase()
              .replaceAll(" ", "-")}`}
          >
            <i />
            {property.status || "Active"}
          </span>
          {currentOwner &&
            !property.sample &&
            !property.source &&
            onStatusChange && (
              <label>
                <small>Change status</small>
                <select
                  value={property.status || "Active"}
                  onChange={(event) =>
                    onStatusChange(property.id, event.target.value)
                  }
                >
                  <option>Active</option>
                  <option>Reserved</option>
                  <option>
                    {property.transaction === "For Sale" ? "Sold" : "Leased"}
                  </option>
                  <option>Inactive</option>
                </select>
              </label>
            )}
        </div>
        {managerNames(property.manager).map(manager => (
          <button key={manager}
            className="manager-chip"
            onClick={() => onOwnerProfile?.(manager)}
          >
            <ShieldCheck size={13} /> Managed by{" "}
            <strong>{manager}</strong>
            <ChevronRight size={12} />
          </button>
        ))}
        <div className="property-foot">
          {property.source ? (
            <span className="owner-mini">
              <i>EX</i>Sourced via {property.source}
            </span>
          ) : (
            <button
              className="owner-mini owner-link"
              onClick={() => onOwnerProfile?.(property.uploadedBy || property.owner)}
              title={`View ${property.uploadedBy || property.owner}'s profile`}
            >
              <i>
                {staff.find((member) => member.name === (property.uploadedBy || property.owner))
                  ?.initials ?? "EX"}
              </i>
              <span>
                <small>Uploaded by</small>
                {property.uploadedBy || property.owner}
              </span>
              <ChevronRight size={13} />
            </button>
          )}
          <div>
            {onSelect && (
              <button
                className={`select-check ${selected ? "selected" : ""}`}
                onClick={() => onSelect(property.id)}
              >
                {selected ? <Check size={14} /> : <Plus size={14} />}
              </button>
            )}
            {canEdit && !property.sample && onEdit && (
              <button
                className="edit-record-action"
                onClick={() => onEdit(property)}
                title="Edit listing"
              >
                <Pencil size={15} />
              </button>
            )}
            <button
              className="full-details-action"
              onClick={() => onOpen(property)}
            >
              <Eye size={14} /> Full details
            </button>
            <button onClick={() => onCopy(property)} title="Copy listing">
              <Copy size={15} />
            </button>
            <CopyListingLink property={property} />
            <OnePagerButton property={property} compact />
            {canLock && !property.sample && onDelete && (
              <button
                className="delete-record"
                onClick={() => onDelete(property.id)}
                title="Delete listing"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function Marketplace({
  initialQuery = "",
  onProjectNameSave,
  onAddressSave,
  properties,
  currentOwner,
  initialTab,
  onLock,
  onStatusChange,
  onDelete,
  onCopy,
  onOpen,
  onEdit,
  onOwnerProfile,
  onAdd,
  showSamples,
}: {
  initialQuery?: string;
  onProjectNameSave: (id: number, name: string) => Promise<void>;
  onAddressSave: (id: number, name: string) => Promise<void>;
  properties: Property[];
  currentOwner: string;
  initialTab: "inventory" | "mine";
  onLock: (id: number) => void;
  onStatusChange: (id: number, status: string) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onCopy: (property: Property) => void;
  onOpen: (property: Property) => void;
  onEdit: (property: Property) => void;
  onOwnerProfile: (name: string) => void;
  onAdd: () => void;
  showSamples: boolean;
}) {
  const filterLocations=useMemo(()=>listingLocationFilters(properties),[properties]);
  const [mergeMode,setMergeMode]=useState(false);
  const [mergeIds,setMergeIds]=useState<Set<number>>(()=>new Set());
  const [mergeSelectionError,setMergeSelectionError]=useState('');
  const selectedForMerge=properties.filter(p=>mergeIds.has(p.id)&&!p.source&&!p.sample&&p.owner===currentOwner);
  const toggleMerge=(id:number)=>{setMergeSelectionError('');if(!mergeIds.has(id)&&selectedForMerge.length>=2){setMergeSelectionError('Select two listings at a time. Deselect one to choose another.');return;}setMergeIds(previous=>{const next=new Set(previous);if(next.has(id))next.delete(id);else next.add(id);return next;});};
  const [selectionMode,setSelectionMode]=useState(false);
  const [pdfIds,setPdfIds]=useState<Set<number>>(()=>new Set());
  const togglePdf=useCallback((id:number)=>setPdfIds(previous=>{const next=new Set(previous);if(next.has(id))next.delete(id);else next.add(id);return next;}),[]);
  const eligibleForPdf=(p:Property)=>!p.source&&!p.sample&&(!p.locked||p.owner===currentOwner||p.canEdit);
  const selectedForPdf=properties.filter(p=>pdfIds.has(p.id)&&eligibleForPdf(p));
  const [rankingPeriod]=useMarketPeriod();
  const rankingRange=reportSelection(rankingPeriod).range;
  const highlighted=useMemo(()=>{
    const input=properties.map(p=>({...p,category:canonicalPropertyCategory(p.category,p.type,p.rawText),projectName:detectProjectName(p)}));
    const ranking=marketDashboard(input,rankingPeriod);
    const labels=new Map<number,string>();
    ranking.overall.forEach((r,i)=>labels.set(r.property.id,`Top ${i+1} overall · Report-based priority`));
    if(ranking.topSale)labels.set(ranking.topSale.property.id,'Top 1 for sale · Report-based priority');
    return labels;
  },[properties,rankingPeriod]);
  const [tab, setTab] = useState<"inventory" | "mine" | "private" | "external">(
    initialTab,
  );
  const [query, setQuery] = useState(initialQuery);
  const [transaction, setTransaction] = useState("All");
  const [category, setCategory] = useState("All categories");
  const [location, setLocation] = useState("All locations");
  const [furnishing, setFurnishing] = useState("Any furnishing");
  const [listingScope, setListingScope] = useState("all");
  const [maxPrice, setMaxPrice] = useState("");
  const [minPrice,setMinPrice]=useState("");
  const [minArea,setMinArea]=useState("");
  const [maxArea,setMaxArea]=useState("");
  const [bedrooms,setBedrooms]=useState("");
  const [bathrooms,setBathrooms]=useState("");
  const limits=useMemo(()=>{
    const visible=properties.filter(p=>(!p.locked||p.owner===currentOwner||p.canEdit)&&matchesListingTransaction(p,transaction)&&(category==="All categories"||p.category===category));
    return {area:Math.max(100,...visible.map(p=>p.area||0)),price:Math.max(100000,...visible.flatMap(p=>inventoryPrices(p,transaction)))};
  },[properties,currentOwner,transaction,category]);
  const conditionOptions = furnishingChoices(category);
  const [list, setList] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sort, setSort] = useState("Newest first");

  const candidates = useMemo(() => {
    const tabProperties =
      tab === "external"
        ? showSamples
          ? externalSuggestions
          : []
        : properties.filter((property) =>
            tab === "mine"
              ? property.owner === currentOwner
              : tab === "private"
                ? property.owner === currentOwner && property.locked
                : true,
          );
    let result = tabProperties.filter((property) => {
      if (property.locked && property.owner !== currentOwner && !property.canEdit) return false;
      return (
        matchesListingScope(property, listingScope, currentOwner) &&
        matchesListingTransaction(property, transaction) &&
        (category === "All categories" || property.category === category) &&
        (location === "All locations" ||
          matchesLocationFilter(property,location)) &&
        (!conditionOptions.length || furnishing === "Any furnishing" || property.furnishing.toLowerCase().replace(/[- ]/g, "") === furnishing.toLowerCase().replace(/[- ]/g, "")) &&
        (!bedrooms || (bedrooms==='5+' ? (property.beds||0)>=5 : property.beds===Number(bedrooms) || listingUnitOptions(property)?.details.split(' · ').includes(`${bedrooms}BR`))) &&
        (!bathrooms || (bathrooms==='5+' ? (property.baths||0)>=5 : property.baths===Number(bathrooms))) &&
        (!minArea || property.area>=Number(minArea)) && (!maxArea || (property.area>0&&property.area<=Number(maxArea))) &&
        ((!minPrice&&!maxPrice)||inventoryPrices(property,transaction).some(price=>(!minPrice||price>=Number(minPrice))&&(!maxPrice||price<=Number(maxPrice))))
      );
    });
    if (sort === "Newest first")
      result = sortPropertiesBySearchRelevance(result, query);
    if (sort === "Price: low to high")
      result = result.sort((a, b) => (propertyPrice(a).total ?? Infinity) - (propertyPrice(b).total ?? Infinity));
    if (sort === "Price: high to low")
      result = result.sort((a, b) => (propertyPrice(b).total ?? -Infinity) - (propertyPrice(a).total ?? -Infinity));
    if (sort === "Largest area")
      result = result.sort((a, b) => b.area - a.area);
    return result;
  }, [
    properties,
    currentOwner,
    tab,
    query,
    transaction,
    category,
    location,
    furnishing,
    listingScope,
    minPrice,minArea,maxArea,bedrooms,bathrooms,
    maxPrice,
    sort,
    showSamples,
  ]);

  const { matches: filtered, suggestions } = useMemo(() => splitPropertySearchResults(candidates, query), [candidates, query]);
  const [visibleCount, setVisibleCount] = useState(24);
  useEffect(() => setVisibleCount(24), [query, tab, transaction, category, location, furnishing, listingScope, minPrice,minArea,maxArea,bedrooms,bathrooms,maxPrice, sort]);

  return (
    <div className="page marketplace-page">
      <PageTitle
        title="Property marketplace"
        description="Search and share CBD’s active property inventory."
        actions={
          <button className="btn primary" onClick={onAdd}>
            <Plus size={17} /> Add property
          </button>
        }
      />
      <InventoryCounts properties={properties} currentOwner={currentOwner}/>
      <InventoryDownload/>
      <DuplicateInventoryCheck/>
      <section className="listing-pdf-selection" aria-label="Merge selected listings"><button type="button" className="btn secondary" aria-pressed={mergeMode} onClick={()=>{setMergeMode(v=>!v);setMergeIds(new Set());setMergeSelectionError('');setSelectionMode(false);}}> {mergeMode?'Close merge selection':'Select listings to merge'}</button>{mergeMode&&<><strong>{selectedForMerge.length} / 2 selected</strong><small>Select two of your listing cards, then choose which listing to keep. Selection stays when you change filters.</small><button type="button" className="btn secondary" onClick={()=>{setMergeIds(new Set());setMergeSelectionError('');}}>Clear selection</button>{mergeSelectionError&&<p role="status">{mergeSelectionError}</p>}<SelectedListingMerge records={selectedForMerge} onMerged={()=>{setMergeIds(new Set());setMergeSelectionError('');}}/></>}</section>
      <section className="listing-pdf-selection" aria-label="Combined listing PDF">
        <button type="button" className="btn secondary" aria-pressed={selectionMode} onClick={()=>{setSelectionMode(v=>!v);setPdfIds(new Set());setMergeMode(false);}}>{selectionMode?'Close selection':'Select listings for PDF'}</button>
        {selectionMode&&<><strong>{selectedForPdf.length} selected</strong><button type="button" className="btn secondary" onClick={()=>setPdfIds(previous=>new Set([...previous,...filtered.slice(0,visibleCount).filter(eligibleForPdf).map(p=>p.id)]))}>Select shown listings</button><button type="button" className="btn secondary" disabled={!pdfIds.size} onClick={()=>setPdfIds(new Set())}>Clear selection</button><SelectedPdfDownload properties={selectedForPdf}/><small>One property per page, combined into one branded PDF. Selection is kept when you change search filters.</small></>}
      </section>
      <p className="market-highlight-legend"><Star size={15} /> Gold cards identify the overall top 5 and Top 1 sale for {rankingRange.start} to {rankingRange.end}. Change the calendar on Home to update these highlights.</p>
      <div className="market-tabs">
        <button
          className={tab === "inventory" ? "active" : ""}
          onClick={() => setTab("inventory")}
        >
          CBD Inventory <span>{properties.length}</span>
        </button>
        <button
          className={tab === "mine" ? "active" : ""}
          onClick={() => setTab("mine")}
        >
          My listings{" "}
          <span>
            {properties.filter((p) => p.owner === currentOwner).length}
          </span>
        </button>
        <button
          className={tab === "private" ? "active" : ""}
          onClick={() => setTab("private")}
        >
          Private{" "}
          <span>
            {
              properties.filter((p) => p.owner === currentOwner && p.locked)
                .length
            }
          </span>
        </button>
        <button
          className={tab === "external" ? "active" : ""}
          onClick={() => setTab("external")}
        >
          External suggestions{" "}
          <span>{showSamples ? externalSuggestions.length : 0}</span>
        </button>
      </div>

      <section className="filter-panel">
        <div className="filter-top">
          <label className="search-field">
            <Search size={18} />
            <BufferedSearchInput
              value={query}
              onValue={setQuery}
              placeholder="Search #515, 2BR, BGC, title or building…"
            />
          </label>
          <div className="segmented">
            {["All", "For Lease", "For Sale"].map((item) => (
              <button
                className={transaction === item ? "active" : ""}
                key={item}
                onClick={() => setTransaction(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <button
            className={`filter-toggle ${filtersOpen ? "active" : ""}`}
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            <SlidersHorizontal size={17} /> Filters <span>{[category !== "All categories", location !== "All locations", furnishing !== "Any furnishing", Boolean(minPrice || maxPrice), Boolean(minArea || maxArea), listingScope !== "all"].filter(Boolean).length}</span>
          </button>
        </div>
        <div className={`advanced-filters ${filtersOpen ? "show" : ""}`}>
          <ListingScopeFilter value={listingScope} onChange={setListingScope} />
          <label>
            <span>Category</span>
            <select
              value={category}
              onChange={(event) => { setCategory(event.target.value); setFurnishing("Any furnishing"); }}
            >
              <option>All categories</option>
              {propertyCategories.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Location</span>
            <select
              value={location}
              onChange={(event) => setLocation(event.target.value)}
            >
              <option>All locations</option>
              {filterLocations.map(place=><option key={place} value={place}>{place}</option>)}
            </select>
          </label>
          {conditionOptions.length > 0 && <label>
            <span>{residentialFilters(category) ? "Furnishing" : "Fit-out condition"}</span>
            <select value={furnishing} onChange={(event) => setFurnishing(event.target.value)}>
              <option value="Any furnishing">Any condition</option>
              {conditionOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>}
          <label>
            <span>Max price / rent</span>
            <input
              type="number"
              value={maxPrice}
              onChange={(event) => setMaxPrice(event.target.value)}
              placeholder="No maximum"
            />
          </label>
          <label>
            <span>Min {category === "Lot Only" || category === "Island" ? "land area" : "area"} (sqm)</span>
            <BufferedSearchInput type="number" min="0" step="any" value={minArea} onValue={setMinArea} placeholder="No minimum" />
          </label>
          <label>
            <span>Max {category === "Lot Only" || category === "Island" ? "land area" : "area"} (sqm)</span>
            <BufferedSearchInput type="number" min="0" step="any" value={maxArea} onValue={setMaxArea} placeholder="No maximum" />
          </label>
          <button
            className="clear-filters"
            onClick={() => {
              setQuery("");
              setTransaction("All");
              setCategory("All categories");
              setLocation("All locations");
              setFurnishing("Any furnishing");
              setListingScope("all");
              setMaxPrice("");setMinPrice("");setMinArea("");setMaxArea("");setBedrooms("");setBathrooms("");
            }}
          >
            Clear all
          </button>
        </div>
      </section>

      <section className="inventory-visual-filters" aria-label="Property specifications filters">
        <label>Bedrooms<select aria-label="Bedrooms" value={bedrooms} onChange={e=>setBedrooms(e.target.value)}><option value="">Any</option>{[1,2,3,4].map(n=><option key={n} value={n}>{n}</option>)}<option>5+</option></select></label>
        <label>Bathrooms<select aria-label="Bathrooms" value={bathrooms} onChange={e=>setBathrooms(e.target.value)}><option value="">Any</option>{[1,2,3,4].map(n=><option key={n} value={n}>{n}</option>)}<option>5+</option></select></label>
        <InventoryRange label="Property area" min={minArea} max={maxArea} limit={limits.area} onMin={setMinArea} onMax={setMaxArea}/>
        <InventoryRange label="Price / rent" min={minPrice} max={maxPrice} limit={limits.price} onMin={setMinPrice} onMax={setMaxPrice} money/>
        <button className="btn secondary" onClick={()=>{setMinPrice("");setMaxPrice("");setMinArea("");setMaxArea("");setBedrooms("");setBathrooms("");}}>Reset ranges</button>
        <small>Filters update automatically. Choose For Sale or For Lease above to narrow the transaction.</small>
      </section>
      <div className="result-bar">
        <span>
          <strong>{filtered.length}</strong> {query.trim() ? "matching listings" : "properties shown"}{" "}
          <small>
            ·{" "}
            {tab === "external"
              ? "Sourced suggestions are not saved to CBD inventory"
              : "Private listings are visible only to their uploader and admin"}
          </small>
        </span>
        <div>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="Newest first">{query.trim() ? "Best match" : "Newest first"}</option>
            <option>Price: low to high</option>
            <option>Price: high to low</option>
            <option>Largest area</option>
          </select>
          <span className="view-toggle">
            <button
              className={!list ? "active" : ""}
              onClick={() => setList(false)}
              aria-label="Grid view"
            >
              <Grid2X2 size={16} />
            </button>
            <button
              className={list ? "active" : ""}
              onClick={() => setList(true)}
              aria-label="List view"
            >
              <List size={17} />
            </button>
          </span>
        </div>
      </div>

      {filtered.length ? (
        <div className={`property-grid ${list ? "list-view" : ""}`}>
          {filtered.slice(0, visibleCount).map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              mergeSelected={mergeIds.has(property.id)}
              onMergeSelect={mergeMode&&!property.source&&!property.sample&&property.owner===currentOwner?toggleMerge:undefined}
              pdfSelected={pdfIds.has(property.id)}
              onPdfSelect={selectionMode&&eligibleForPdf(property)?togglePdf:undefined}
              marketHighlight={highlighted.get(property.id)}
              currentOwner={currentOwner}
              list={list}
              onLock={onLock}
              onStatusChange={onStatusChange}
              onDelete={onDelete}
              onCopy={onCopy}
              onOpen={onOpen}
              onProjectNameSave={onProjectNameSave} onAddressSave={onAddressSave}
              onEdit={onEdit}
              onOwnerProfile={onOwnerProfile}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Search size={26} />
          <h3>No matching listings</h3>
          <p>Try widening your filters or clearing the price limit.</p>
          <button
            className="btn secondary"
            onClick={() => {
              setQuery("");
              setTransaction("All");
              setCategory("All categories");
              setLocation("All locations");
              setFurnishing("Any furnishing");
              setMaxPrice("");setMinPrice("");setMinArea("");setMaxArea("");setBedrooms("");setBathrooms("");
              setListingScope("all");
            }}
          >
            Clear filters
          </button>
        </div>
      )}
      {filtered.length > 0 && <div className="market-load-more"><span>Showing {Math.min(visibleCount, filtered.length)} of {filtered.length} matching listings</span>{visibleCount < filtered.length && <button className="btn secondary" onClick={() => setVisibleCount(count => count + 24)}>Show 24 more listings</button>}</div>}
      {suggestions.length > 0 && <section className="related-search-results" aria-label="Related listings">
        <h3>Related listings</h3>
        <p>Different property types that match your other search terms and filters. These are not direct matches.</p>
        <div className={`property-grid ${list ? "list-view" : ""}`}>
          {suggestions.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              mergeSelected={mergeIds.has(property.id)}
              onMergeSelect={mergeMode&&!property.source&&!property.sample&&property.owner===currentOwner?toggleMerge:undefined}
              pdfSelected={pdfIds.has(property.id)}
              onPdfSelect={selectionMode&&eligibleForPdf(property)?togglePdf:undefined}
              marketHighlight={highlighted.get(property.id)}
              currentOwner={currentOwner}
              list={list}
              onLock={onLock}
              onStatusChange={onStatusChange}
              onDelete={onDelete}
              onCopy={onCopy}
              onOpen={onOpen}
              onProjectNameSave={onProjectNameSave} onAddressSave={onAddressSave}
              onEdit={onEdit}
              onOwnerProfile={onOwnerProfile}
            />
          ))}
        </div>
      </section>}

    </div>
  );
}

type RequirementDraft = {
  client: string;
  transaction: string;
  category: string;
  type: string;
  location: string;
  unitRequirement: string;
  size: string;
  furnishing: string;
  budget: string;
  move: string;
  leaseDuration: string;
  notes: string;
  maxBudget: number | null;
  minArea: number | null;
  maxArea: number | null;
  bedrooms: number | null;
  bedroomsMax: number | null;
  preferredProjects: string[];
  bathrooms: number | null;
  parkingSpaces: number | null;
  intendedUse: string;
  ceilingHeight: number | null;
  truckAccess: string;
  loadingBays: number | null;
  powerRequirement: string;
  officeComponent: string;
  floodFree: boolean | null;
  workstations: number | null;
  privateRooms: number | null;
  meetingRooms: number | null;
  operatingHours: string;
  backupPower: string;
  frontage: string;
  floorLevel: string;
  foodUseAllowed: boolean | null;
};

function extractNumberRange(value: string, mode: "area" | "budget") {
  const values = Array.from(
    value.matchAll(/([0-9][0-9,]*(?:\.[0-9]+)?)\s*([km])?/gi),
  )
    .map((match) => {
      let number = Number(match[1].replaceAll(",", ""));
      if (mode === "budget" && match[2]?.toLowerCase() === "k") number *= 1_000;
      if (mode === "budget" && match[2]?.toLowerCase() === "m")
        number *= 1_000_000;
      return number;
    })
    .filter(Number.isFinite);
  return {
    min: values.length ? Math.min(...values) : null,
    max: values.length ? Math.max(...values) : null,
  };
}

function firstExtractedNumber(value: string) {
  const match = value.match(/[0-9][0-9,]*(?:\.[0-9]+)?/);
  return match ? Number(match[0].replaceAll(",", "")) : null;
}

function nullableRequirementBoolean(value: string) {
  if (!value || value === "Not provided") return null;
  if (/\b(?:no|not required|not allowed|false)\b/i.test(value)) return false;
  if (/\b(?:yes|required|must|allowed|true|flood[- ]?free)\b/i.test(value))
    return true;
  return null;
}

function organizeRequirement(raw: string): RequirementDraft {
  raw = raw.normalize("NFKC");
  const preferences = extractRequirementPreferences(raw);
  const { values } = extractLabeledValues(raw);
  const pick = (...keys: string[]) => pickExtracted(values, ...keys);
  const inquiry = pick(
    "inquiry",
    "inquiry type",
    "transaction",
    "transaction type",
    "deal type",
    "询价类型",
    "交易",
    "交易类型",
  );
  const transactionSource = inquiry !== "Not provided" ? inquiry : raw;
  const transaction = /sale|buy|purchase|出售|购买|求购/i.test(
    transactionSource,
  )
    ? "For Sale"
    : /lease|rent|租|出租/i.test(transactionSource)
      ? "For Lease"
      : "Not provided";
  const labeledType = pick(
    "property type",
    "type of property",
    "space type",
    "unit type",
    "物业类型",
    "房产类型",
    "单位类型",
    "户型",
  );
  const extractedType =
    labeledType !== "Not provided"
      ? labeledType
      : explicitMatch(
          raw,
          /\b((?:\d+\s*[- ]?bedroom\s+)?(?:condominium unit|condo(?:minium)?|apartment|townhouse|penthouse|house and lot|villa|mansion|office space|serviced office|coworking space|bpo office|warehouse|cold storage|logistics facility|factory|commercial space|retail space|showroom|shop|restaurant space|commercial building|office building|mixed-use building|apartment building|vacant lot|residential lot|commercial lot|industrial lot|agricultural lot|private island|island resort site|beach resort|mountain resort|hotel resort|farm resort))\b/i,
        );
  const labeledLocation = pick(
    "preferred location",
    "target location",
    "location",
    "area preferred",
    "首选地点",
    "目标地点",
    "地点",
    "位置",
    "地址",
  );
  const location =
    labeledLocation !== "Not provided"
      ? labeledLocation
      : explicitMatch(
          raw,
          /\b(?:BGC|Bonifacio Global City|Makati(?: City)?|Ortigas|Pasig(?: City)?|Taguig(?: City)?|Quezon City|Alabang|Muntinlupa(?: City)?|Parañaque(?: City)?|Pasay(?: City)?|Manila|Cavite|Laguna|Batangas|Rizal|Cebu|Davao|Palawan|Boracay|Tagaytay)\b/i,
        );
  const labeledUnitRequirement = pick(
    "unit requirement",
    "bedroom requirement",
    "bedrooms",
    "bedroom",
    "卧室",
    "房间",
  );
  const unitRequirement =
    labeledUnitRequirement !== "Not provided"
      ? labeledUnitRequirement
      : explicitMatch(raw, /(\d+\s*[- ]?(?:bedrooms?|br\b|卧室|房间))/i);
  const bedroomSource =
    pick(
      "bedrooms",
      "bedroom",
      "bedroom requirement",
      "beds",
      "卧室",
      "房间",
    ) !== "Not provided"
      ? pick(
          "bedrooms",
          "bedroom",
          "bedroom requirement",
          "beds",
          "卧室",
          "房间",
        )
      : unitRequirement;
  const bathroomSource =
    pick(
      "bathrooms",
      "bathroom",
      "baths",
      "toilet and bath",
      "toilets",
      "浴室",
      "卫生间",
    ) !== "Not provided"
      ? pick(
          "bathrooms",
          "bathroom",
          "baths",
          "toilet and bath",
          "toilets",
          "浴室",
          "卫生间",
        )
      : explicitMatch(
          raw,
          /(\d+(?:\.\d+)?\s*(?:bathrooms?|baths?|toilets?|t&b))/i,
        );
  const parkingSource =
    pick(
      "parking slots",
      "parking slot",
      "parking",
      "car parks",
      "停车位",
      "车位",
    ) !== "Not provided"
      ? pick(
          "parking slots",
          "parking slot",
          "parking",
          "car parks",
          "停车位",
          "车位",
        )
      : explicitMatch(raw, /(\d+\s*(?:parking(?:\s*slots?)?|car\s*parks?))/i);
  const labeledSize = pick(
    "size requirement",
    "area requirement",
    "size",
    "floor area",
    "lot area",
    "面积要求",
    "建筑面积",
    "土地面积",
    "面积",
  );
  const size =
    labeledSize !== "Not provided"
      ? labeledSize
      : explicitMatch(
          raw,
          /((?:[0-9][0-9,.]*\s*(?:-|–|to)\s*)?[0-9][0-9,.]*\s*(?:sqm|sq\.?\s*m|m²|平方米)|\b(?:large|medium|small)\s+(?:size\s+)?unit\b)/i,
        );
  const labeledFurnishing = pick(
    "furnishing",
    "furnished",
    "condition",
    "fit out",
    "fit-out",
    "家具",
    "装修",
  );
  const furnishing =
    labeledFurnishing !== "Not provided"
      ? labeledFurnishing
      : explicitMatch(
          raw,
          /\b(fully furnished|semi[- ]?furnished|unfurnished|fully fitted|semi[- ]?fitted|warm shell|shell and core|bare)\b/i,
        );
  const labeledBudget = pick(
    "budget",
    "rental budget",
    "price range",
    "price",
    "预算",
    "租金",
    "价格",
  );
  const budget =
    labeledBudget !== "Not provided"
      ? labeledBudget
      : explicitMatch(
          raw,
          /((?:₱|php\s*|p\s*)[0-9][0-9,.]*(?:\s*(?:-|–|to)\s*(?:₱|php\s*|p\s*)?[0-9][0-9,.]*)?(?:\s*\/\s*(?:month|mo|sqm))?)/i,
        );
  const labeledMove = pick(
    "target move in",
    "target move-in",
    "move in",
    "move-in",
    "movein",
    "availability",
    "needed by",
    "入住时间",
    "可入住",
  );
  const move =
    labeledMove !== "Not provided"
      ? labeledMove
      : explicitMatch(
          raw,
          /\b(?:move[- ]?in|needed|required|available)\s+(?:by|on|from)?\s*(?:January|February|March|April|May|June|July|August|September|October|November|December|ASAP|immediately|Q[1-4])(?:\s+[0-9]{1,2})?(?:,?\s+[0-9]{4})?\b/i,
        );
  const labeledLeaseDuration = pick(
    "lease duration",
    "lease term",
    "contract term",
    "租期",
    "租赁期限",
  );
  const leaseDuration =
    labeledLeaseDuration !== "Not provided"
      ? labeledLeaseDuration
      : explicitMatch(
          raw,
          /\b(?:minimum\s+)?[0-9]+\s*(?:year|month)s?\s+(?:lease|contract|term)\b/i,
        );
  const notes = pick(
    "special notes",
    "notes",
    "remarks",
    "use",
    "purpose",
    "requirements",
    "用途",
    "备注",
    "特殊要求",
    "需求",
  );
  const clientName = pick(
    "inquirer",
    "client",
    "client name",
    "company name",
    "client brand",
    "company",
    "客户",
    "客户姓名",
    "客户品牌",
    "公司",
    "公司名称",
  );
  const signalText = `${extractedType} ${raw}`;
  const bedroomSignal =
    firstExtractedNumber(bedroomSource) != null ||
    /\b(?:bedrooms?|beds?|br\b|studio|卧室|房间)\b/i.test(signalText);
  const category =
    /\b(?:private island|island property|island resort site|undeveloped island)\b/i.test(
      signalText,
    )
      ? "Island"
      : /\b(?:beach resort|mountain resort|hotel resort|farm resort|operating resort|resort property)\b/i.test(
            signalText,
          )
        ? "Resort"
        : /\b(?:warehouse|cold storage|logistics facility|distribution center|factory|loading bays?|truck access|clear height|industrial warehouse|仓库)\b/i.test(
              signalText,
            )
          ? "Warehouse"
          : /\b(?:house and lot|villa|mansion|house compound)\b/i.test(
                signalText,
              )
            ? "House and Lot"
            : /\b(?:vacant lot|lot only|residential lot|commercial lot|industrial lot|agricultural lot|beachfront lot)\b/i.test(
                  signalText,
                )
              ? "Lot Only"
              : /\b(?:whole building|entire building|commercial building|office building|mixed-use building|apartment building|industrial building)\b/i.test(
                    signalText,
                  )
                ? "Building"
                : /\b(?:office space|serviced office|coworking|bpo office|workstations?|meeting rooms?|conference rooms?|private rooms?|fit[- ]?out|办公室)\b/i.test(
                      signalText,
                    )
                  ? "Office Space"
                  : bedroomSignal ||
                      /\b(?:condo(?:minium)?|apartment|townhouse|penthouse|residential unit|公寓|住宅)\b/i.test(
                        signalText,
                      )
                    ? "Residential Condominium"
                    : /\b(?:retail|commercial space|shop|showroom|restaurant|f\s*&\s*b|商铺|餐厅)\b/i.test(
                          signalText,
                        )
                      ? "Commercial"
                      : "Not provided";
  const type =
    extractedType !== "Not provided"
      ? extractedType
      : category === "Residential Condominium"
        ? bedroomSignal
          ? "Residential Unit"
          : "Condominium Unit"
        : category === "Office Space"
          ? "Office Space"
          : category === "Warehouse"
            ? "Warehouse"
            : category === "House and Lot"
              ? "House and Lot"
              : category === "Lot Only"
                ? "Lot Only"
                : category === "Building"
                  ? "Commercial Building"
                  : category === "Island"
                    ? "Private Island"
                    : category === "Resort"
                      ? "Resort"
                      : category === "Commercial"
                        ? "Commercial Space"
                        : "Not provided";
  const area = extractNumberRange(size, "area");
  const money = extractNumberRange(budget, "budget");
  const client =
    clientName === "Not provided"
      ? [type, location]
          .filter((item) => item !== "Not provided")
          .join(" · ") || "New client requirement"
      : clientName;
  const labeledIntendedUse = pick(
    "intended use",
    "property use",
    "warehouse use",
    "office use",
    "use",
    "purpose",
  );
  const intendedUse =
    labeledIntendedUse !== "Not provided"
      ? labeledIntendedUse
      : explicitMatch(
          raw,
          /\b(?:for|use(?:d)?\s+as)\s+(?:storage|logistics|manufacturing|head office|bpo|coworking|retail|restaurant|showroom|residential use|resort development)\b/i,
        );
  const ceilingHeight = firstExtractedNumber(
    pick("ceiling height", "clear height") !== "Not provided"
      ? pick("ceiling height", "clear height")
      : explicitMatch(
          raw,
          /([0-9]+(?:\.[0-9]+)?\s*(?:m|meter)s?\s*(?:clear|ceiling)?\s*height)/i,
        ),
  );
  const labeledTruckAccess = pick(
    "truck access",
    "40 footer access",
    "40ft access",
  );
  const truckAccess =
    labeledTruckAccess !== "Not provided"
      ? labeledTruckAccess
      : explicitMatch(
          raw,
          /\b(?:40|20)[- ]?(?:footer|foot|ft)\s+truck\s+access\b/i,
        );
  const loadingBays = firstExtractedNumber(
    pick("loading bays", "loading bay", "loading docks", "loading dock") !==
      "Not provided"
      ? pick("loading bays", "loading bay", "loading docks", "loading dock")
      : explicitMatch(raw, /([0-9]+\s*(?:loading bays?|loading docks?))/i),
  );
  const labeledPowerRequirement = pick(
    "power requirement",
    "power",
    "three phase",
    "3 phase",
  );
  const powerRequirement =
    labeledPowerRequirement !== "Not provided"
      ? labeledPowerRequirement
      : explicitMatch(raw, /\b(?:three|3)[- ]?phase\s+power\b/i);
  const officeComponent = pick("office component", "built in office");
  const floodFree = /flood[- ]?free/i.test(raw)
    ? true
    : nullableRequirementBoolean(pick("flood free", "flood-free"));
  const workstations = firstExtractedNumber(
    pick("workstations", "workstation count", "seats", "seat count") !==
      "Not provided"
      ? pick("workstations", "workstation count", "seats", "seat count")
      : explicitMatch(raw, /([0-9]+\s*(?:workstations?|seats?))/i),
  );
  const privateRooms = firstExtractedNumber(
    pick("private rooms", "enclosed rooms") !== "Not provided"
      ? pick("private rooms", "enclosed rooms")
      : explicitMatch(raw, /([0-9]+\s*(?:private|enclosed)\s+rooms?)/i),
  );
  const meetingRooms = firstExtractedNumber(
    pick("meeting rooms", "conference rooms") !== "Not provided"
      ? pick("meeting rooms", "conference rooms")
      : explicitMatch(raw, /([0-9]+\s*(?:meeting|conference)\s+rooms?)/i),
  );
  const labeledOperatingHours = pick("operating hours", "business hours");
  const operatingHours =
    labeledOperatingHours !== "Not provided"
      ? labeledOperatingHours
      : explicitMatch(
          raw,
          /\b(?:24\s*\/\s*7|24-hour)\s+(?:access|operations?)\b/i,
        );
  const labeledBackupPower = pick("backup power", "generator");
  const backupPower =
    labeledBackupPower !== "Not provided"
      ? labeledBackupPower
      : explicitMatch(raw, /\b(?:100%\s+)?backup\s+power|generator\b/i);
  const labeledFrontage = pick("frontage");
  const frontage =
    labeledFrontage !== "Not provided"
      ? labeledFrontage
      : explicitMatch(
          raw,
          /\b(?:main road|highway|beach|shoreline|corner)\s+frontage\b/i,
        );
  const labeledFloorLevel = pick("floor level", "floor", "storeys", "stories");
  const floorLevel =
    labeledFloorLevel !== "Not provided"
      ? labeledFloorLevel
      : explicitMatch(
          raw,
          /\b(?:ground|podium|high|low)[- ]?floor|[0-9]+\s*(?:storeys?|stories?)\b/i,
        );
  const foodUseAllowed = nullableRequirementBoolean(
    pick("food use", "food use allowed", "f and b allowed", "f&b allowed"),
  );
  return {
    client,
    transaction: transaction || "Not provided",
    category,
    type,
    location,
    unitRequirement: preferences.bedrooms != null ? bedroomRangeLabel(preferences) : unitRequirement,
    size,
    furnishing,
    budget,
    move,
    leaseDuration,
    notes,
    maxBudget: money.max,
    minArea: area.min,
    maxArea: area.max,
    bedrooms: preferences.bedrooms ?? firstExtractedNumber(bedroomSource),
    bedroomsMax: preferences.bedroomsMax ?? firstExtractedNumber(bedroomSource),
    preferredProjects: preferences.preferredProjects,
    bathrooms: firstExtractedNumber(bathroomSource),
    parkingSpaces: firstExtractedNumber(parkingSource),
    intendedUse: intendedUse === "Not provided" ? "" : intendedUse,
    ceilingHeight,
    truckAccess: truckAccess === "Not provided" ? "" : truckAccess,
    loadingBays,
    powerRequirement:
      powerRequirement === "Not provided" ? "" : powerRequirement,
    officeComponent: officeComponent === "Not provided" ? "" : officeComponent,
    floodFree,
    workstations,
    privateRooms,
    meetingRooms,
    operatingHours: operatingHours === "Not provided" ? "" : operatingHours,
    backupPower: backupPower === "Not provided" ? "" : backupPower,
    frontage: frontage === "Not provided" ? "" : frontage,
    floorLevel: floorLevel === "Not provided" ? "" : floorLevel,
    foodUseAllowed,
  };
}

type RequirementKind = "residential" | "warehouse" | "office" | "commercial";

function requirementKind(category?: string, type?: string): RequirementKind {
  const canonical = canonicalPropertyCategory(category, type);
  if (canonical === "Warehouse") return "warehouse";
  if (canonical === "Residential Condominium" || canonical === "House and Lot")
    return "residential";
  if (canonical === "Office Space") return "office";
  return "commercial";
}

function requirementTypeOptions(category?: string) {
  if (category === "Residential Condominium" || category === "Residential")
    return [
      "Residential Unit",
      "Condominium Unit",
      "Apartment",
      "Townhouse",
      "Penthouse",
    ];
  if (category === "Office Space")
    return [
      "Office Space",
      "Serviced Office",
      "Coworking Space",
      "BPO Office",
      "Whole Floor Office",
    ];
  if (category === "Warehouse")
    return [
      "Warehouse",
      "Industrial Warehouse",
      "Cold Storage",
      "Logistics Facility",
      "Factory",
    ];
  if (category === "Building")
    return [
      "Commercial Building",
      "Office Building",
      "Mixed-Use Building",
      "Apartment Building",
      "Industrial Building",
    ];
  if (category === "House and Lot")
    return [
      "House and Lot",
      "Luxury House",
      "Villa",
      "Mansion",
      "House Compound",
    ];
  if (category === "Lot Only")
    return [
      "Residential Lot",
      "Commercial Lot",
      "Industrial Lot",
      "Agricultural Lot",
      "Beachfront Lot",
    ];
  if (category === "Island")
    return ["Private Island", "Island Resort Site", "Undeveloped Island"];
  if (category === "Resort")
    return [
      "Beach Resort",
      "Mountain Resort",
      "Hotel Resort",
      "Farm Resort",
      "Operating Resort",
    ];
  return [
    "Retail Space",
    "Restaurant Space",
    "Showroom",
    "Commercial Space",
    "Retail Kiosk",
  ];
}

function RequirementTypeSelect({
  category,
  value,
  onChange,
}: {
  category?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const options = requirementTypeOptions(category);
  return (
    <select value={value} onChange={(event) => onChange(event.target.value)}>
      {value && !options.includes(value) && (
        <option value={value}>{value}</option>
      )}
      <option value="Not provided">Choose property type</option>
      {options.map((option) => (
        <option key={option}>{option}</option>
      ))}
    </select>
  );
}

function projectSuggestions(properties: Property[]) {
  const counts = new Map<string, number>();
  properties.filter(p => !p.sample && !p.source).forEach(p => { const name = detectProjectName(p); if (name && name !== "Not provided") counts.set(name, (counts.get(name) || 0) + 1); });
  return [...counts].sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0])).map(([name]) => name);
}
function PreferredProjectsPicker({value,options,onChange}:{value:string[];options:string[];onChange:(value:string[])=>void}) {
  const [name,setName] = useState("");
  const available = useMemo(() => options.filter(p=>!value.some(v=>samePreferredProject(p,v))), [options,value]);
  const add = (text:string) => { if(text.trim()) onChange(cleanPreferredProjects([...value,text])); setName(""); };
  return <div className="preferred-project-picker"><strong>Preferred projects / buildings (any of these)</strong><p>Leave empty for any project. Matches must be in one of the selected projects.</p><div className="preferred-project-controls"><select aria-label="Choose saved project" value="" onChange={e=>add(e.target.value)}><option value="">Choose a saved project · most used first</option>{available.map(p=><option key={p}>{p}</option>)}</select><input aria-label="Type preferred project" placeholder="Type another project name" value={name} onChange={e=>setName(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();add(name);}}}/><button type="button" className="btn secondary" disabled={!name.trim()} onClick={()=>add(name)}>Add project</button></div><div className="preferred-project-tags">{value.map(p=><button type="button" key={p} onClick={()=>onChange(value.filter(v=>v!==p))} aria-label={`Remove ${p}`}>{p} ×</button>)}</div></div>;
}
function changedBedroomRange(current:RequirementDraft,key:string,value:unknown) {
  const min = key === "bedrooms" ? value == null ? null : Number(value) : current.bedrooms;
  const max = min == null ? null : key === "bedroomsMax" ? Math.max(min, value == null ? min : Number(value)) : Math.max(min,current.bedroomsMax ?? min);
  return {bedrooms:min,bedroomsMax:max,unitRequirement:bedroomRangeLabel({bedrooms:min,bedroomsMax:max})};
}
function CopyTextButton({text,label}:{text:string;label:string}) {
  const [state,setState] = useState("");
  return <button type="button" disabled={!text} onClick={async()=>{try { await navigator.clipboard.writeText(text); setState("Copied"); } catch {setState("Copy failed — try again");} }}><Copy size={14}/>{state || label}</button>;
}
function RequirementNeedFields({
  projectOptions = [],
  values,
  onChange,
}: {
  projectOptions?: string[];
  values: RequirementDraft;
  onChange: <K extends keyof RequirementDraft>(
    key: K,
    value: RequirementDraft[K],
  ) => void;
}) {
  const kind = requirementKind(values.category, values.type);
  const isBuilding = values.category === "Building";
  const isLot = values.category === "Lot Only";
  const isIsland = values.category === "Island";
  const isResort = values.category === "Resort";
  const isGeneralCommercial =
    kind === "commercial" && !isBuilding && !isLot && !isIsland && !isResort;
  const numberValue = (value: number | null) =>
    value == null ? "" : String(value);
  const setNumber = (key: keyof RequirementDraft, value: string) =>
    onChange(key, (value === "" ? null : Number(value)) as never);
  const setBoolean = (key: keyof RequirementDraft, value: string) =>
    onChange(key, (value === "" ? null : value === "true") as never);
  return (
    <div className={`requirement-specific-fields ${kind}`}>
      <div className="specific-fields-head">
        <span>
          <SlidersHorizontal size={16} />
        </span>
        <div>
          <strong>
            {kind === "residential"
              ? "Residential unit requirements"
              : kind === "warehouse"
                ? "Warehouse operating requirements"
                : kind === "office"
                  ? "Office space requirements"
                  : isBuilding
                    ? "Building requirements"
                    : isLot
                      ? "Lot requirements"
                      : isIsland
                        ? "Island requirements"
                        : isResort
                          ? "Resort requirements"
                          : "Commercial space requirements"}
          </strong>
          <small>
            Only fields relevant to this property type are used for matching.
          </small>
        </div>
      </div>
      <PreferredProjectsPicker value={values.preferredProjects} options={projectOptions} onChange={v=>onChange("preferredProjects",v)}/>
      <div className="requirement-review-grid">
        <label>
          <span>
            {isBuilding
              ? "Building use"
              : isLot
                ? "Land use / zoning"
                : isIsland
                  ? "Island use / concept"
                  : isResort
                    ? "Resort concept / use"
                    : "Intended use"}
          </span>
          <input
            value={values.intendedUse}
            placeholder={
              kind === "warehouse"
                ? "Storage, logistics, manufacturing…"
                : kind === "office"
                  ? "Head office, BPO, live streaming…"
                  : isBuilding
                    ? "Office, mixed-use, apartment building…"
                    : isLot
                      ? "Residential, commercial, industrial…"
                      : isIsland
                        ? "Private retreat, resort development…"
                        : isResort
                          ? "Operating resort, redevelopment…"
                          : "Client’s intended use"
            }
            onChange={(event) => onChange("intendedUse", event.target.value)}
          />
        </label>
        {kind === "residential" && (
          <>
            <label>
              <span>Minimum bedrooms</span>
              <select
                value={numberValue(values.bedrooms)}
                onChange={(event) => setNumber("bedrooms", event.target.value)}
              >
                <option value="">Not specified</option>
                <option value="0">Studio</option>
                {[1, 2, 3, 4, 5, 6].map((value) => (
                  <option key={value} value={value}>
                    {value} bedroom{value === 1 ? "" : "s"}
                  </option>
                ))}
              </select>
            </label>
            <label><span>Maximum bedrooms</span><select aria-label="Maximum bedrooms" value={numberValue(values.bedroomsMax)} disabled={values.bedrooms == null} onChange={e=>setNumber("bedroomsMax",e.target.value)}><option value="">Same as minimum</option>{[0,1,2,3,4,5,6,7,8,9,10].filter(n=>n >= (values.bedrooms ?? 0)).map(n=><option key={n} value={n}>{n===0 ? "Studio" : `${n} bedrooms`}</option>)}</select></label>
            <label>
              <span>Minimum toilet & baths</span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={numberValue(values.bathrooms)}
                onChange={(event) => setNumber("bathrooms", event.target.value)}
              />
            </label>
            <label>
              <span>Minimum parking slots</span>
              <input
                type="number"
                min="0"
                value={numberValue(values.parkingSpaces)}
                onChange={(event) =>
                  setNumber("parkingSpaces", event.target.value)
                }
              />
            </label>
            <label>
              <span>Furnishing</span>
              <select
                value={values.furnishing}
                onChange={(event) => onChange("furnishing", event.target.value)}
              >
                <option>Not provided</option>
                <option>Fully Furnished</option>
                <option>Semi-Furnished</option>
                <option>Unfurnished</option>
              </select>
            </label>
          </>
        )}
        {kind === "warehouse" && (
          <>
            <label>
              <span>Minimum clear ceiling height (m)</span>
              <input
                type="number"
                min="0"
                step="0.1"
                value={numberValue(values.ceilingHeight)}
                onChange={(event) =>
                  setNumber("ceilingHeight", event.target.value)
                }
              />
            </label>
            <label>
              <span>Truck access</span>
              <select
                value={values.truckAccess}
                onChange={(event) =>
                  onChange("truckAccess", event.target.value)
                }
              >
                <option value="">Not specified</option>
                <option>40-footer truck access</option>
                <option>20-footer truck access</option>
                <option>Small delivery trucks only</option>
              </select>
            </label>
            <label>
              <span>Minimum loading bays / docks</span>
              <input
                type="number"
                min="0"
                value={numberValue(values.loadingBays)}
                onChange={(event) =>
                  setNumber("loadingBays", event.target.value)
                }
              />
            </label>
            <label>
              <span>Power requirement</span>
              <input
                value={values.powerRequirement}
                placeholder="3-phase, required capacity…"
                onChange={(event) =>
                  onChange("powerRequirement", event.target.value)
                }
              />
            </label>
            <label>
              <span>Office component</span>
              <input
                value={values.officeComponent}
                placeholder="Built-in office, 100 sqm office…"
                onChange={(event) =>
                  onChange("officeComponent", event.target.value)
                }
              />
            </label>
            <label>
              <span>Must be flood-free</span>
              <select
                value={values.floodFree == null ? "" : String(values.floodFree)}
                onChange={(event) =>
                  setBoolean("floodFree", event.target.value)
                }
              >
                <option value="">Not specified</option>
                <option value="true">Yes, required</option>
                <option value="false">Not required</option>
              </select>
            </label>
          </>
        )}
        {kind === "office" && (
          <>
            <label>
              <span>Fit-out condition</span>
              <select
                value={values.furnishing}
                onChange={(event) => onChange("furnishing", event.target.value)}
              >
                <option>Not provided</option>
                <option>Fully Fitted</option>
                <option>Semi-Fitted</option>
                <option>Warm Shell</option>
                <option>Shell and Core</option>
                <option>Bare</option>
              </select>
            </label>
            <label>
              <span>Required workstations / seats</span>
              <input
                type="number"
                min="0"
                value={numberValue(values.workstations)}
                onChange={(event) =>
                  setNumber("workstations", event.target.value)
                }
              />
            </label>
            <label>
              <span>Minimum private / enclosed rooms</span>
              <input
                type="number"
                min="0"
                value={numberValue(values.privateRooms)}
                onChange={(event) =>
                  setNumber("privateRooms", event.target.value)
                }
              />
            </label>
            <label>
              <span>Minimum meeting rooms</span>
              <input
                type="number"
                min="0"
                value={numberValue(values.meetingRooms)}
                onChange={(event) =>
                  setNumber("meetingRooms", event.target.value)
                }
              />
            </label>
            <label>
              <span>Minimum parking slots</span>
              <input
                type="number"
                min="0"
                value={numberValue(values.parkingSpaces)}
                onChange={(event) =>
                  setNumber("parkingSpaces", event.target.value)
                }
              />
            </label>
            <label>
              <span>Operating hours</span>
              <input
                value={values.operatingHours}
                placeholder="Business hours, 24/7…"
                onChange={(event) =>
                  onChange("operatingHours", event.target.value)
                }
              />
            </label>
            <label>
              <span>Backup power</span>
              <input
                value={values.backupPower}
                placeholder="100% backup power, preferred…"
                onChange={(event) =>
                  onChange("backupPower", event.target.value)
                }
              />
            </label>
          </>
        )}
        {kind === "commercial" && (
          <>
            <label>
              <span>
                {isBuilding
                  ? "Building condition"
                  : isLot
                    ? "Site condition"
                    : isIsland
                      ? "Development status"
                      : isResort
                        ? "Resort condition"
                        : "Handover condition"}
              </span>
              <select
                value={values.furnishing}
                onChange={(event) => onChange("furnishing", event.target.value)}
              >
                <option>Not provided</option>
                <option>Fully Fitted</option>
                <option>Warm Shell</option>
                <option>Shell and Core</option>
                <option>Bare</option>
              </select>
            </label>
            <label>
              <span>
                {isBuilding
                  ? "Required floors / storeys"
                  : isLot || isIsland
                    ? "Terrain / topography"
                    : isResort
                      ? "Operating status"
                      : "Preferred floor level"}
              </span>
              <input
                value={values.floorLevel}
                placeholder={
                  isBuilding
                    ? "Minimum storeys, whole building…"
                    : isLot || isIsland
                      ? "Flat, sloping, elevated…"
                      : isResort
                        ? "Operating, closed, for redevelopment…"
                        : "Ground floor, podium…"
                }
                onChange={(event) => onChange("floorLevel", event.target.value)}
              />
            </label>
            <label>
              <span>
                {isIsland
                  ? "Beach / shoreline frontage"
                  : isResort
                    ? "Beach / road frontage"
                    : "Road frontage requirement"}
              </span>
              <input
                value={values.frontage}
                placeholder={
                  isIsland
                    ? "White beach, shoreline length…"
                    : isResort
                      ? "Beachfront, highway access…"
                      : "Main road frontage, corner…"
                }
                onChange={(event) => onChange("frontage", event.target.value)}
              />
            </label>
            {!isLot && !isIsland && (
              <label>
                <span>Minimum parking slots</span>
                <input
                  type="number"
                  min="0"
                  value={numberValue(values.parkingSpaces)}
                  onChange={(event) =>
                    setNumber("parkingSpaces", event.target.value)
                  }
                />
              </label>
            )}
            {(isLot || isBuilding) && (
              <label>
                <span>Must be flood-free</span>
                <select
                  value={
                    values.floodFree == null ? "" : String(values.floodFree)
                  }
                  onChange={(event) =>
                    setBoolean("floodFree", event.target.value)
                  }
                >
                  <option value="">Not specified</option>
                  <option value="true">Yes, required</option>
                  <option value="false">Not required</option>
                </select>
              </label>
            )}
            {(isBuilding || isResort) && (
              <label>
                <span>Backup power</span>
                <input
                  value={values.backupPower}
                  placeholder="100% backup, generator capacity…"
                  onChange={(event) =>
                    onChange("backupPower", event.target.value)
                  }
                />
              </label>
            )}
            {isGeneralCommercial && (
              <label>
                <span>Food / F&amp;B use allowed</span>
                <select
                  value={
                    values.foodUseAllowed == null
                      ? ""
                      : String(values.foodUseAllowed)
                  }
                  onChange={(event) =>
                    setBoolean("foodUseAllowed", event.target.value)
                  }
                >
                  <option value="">Not specified</option>
                  <option value="true">Required</option>
                  <option value="false">Not needed</option>
                </select>
              </label>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function requirementSpecificItems(requirement: Partial<Requirement>) {
  const kind = requirementKind(requirement.category, requirement.type);
  const items: Array<{ label: string; value: string }> = [];
  const add = (label: string, value: unknown, suffix = "") => {
    if (
      value !== null &&
      value !== undefined &&
      value !== "" &&
      value !== "Not provided"
    )
      items.push({ label, value: `${value}${suffix}` });
  };
  add("Preferred projects", (requirement.preferredProjects ?? extractRequirementPreferences(requirement.rawText || "").preferredProjects).join(", "));
  add("Intended use", requirement.intendedUse);
  if (kind === "residential") {
    add(
      "Bedrooms",
      bedroomRangeLabel(requirement),
    );
    add("Toilet & baths", requirement.bathrooms);
    add("Furnishing", requirement.furnishing);
    add("Parking", requirement.parkingSpaces, " slot(s)");
  } else if (kind === "warehouse") {
    add("Clear height", requirement.ceilingHeight, " m minimum");
    add("Truck access", requirement.truckAccess);
    add("Loading bays", requirement.loadingBays);
    add("Power", requirement.powerRequirement);
    add("Office component", requirement.officeComponent);
    if (requirement.floodFree != null)
      add("Flood-free", requirement.floodFree ? "Required" : "Not required");
  } else if (kind === "office") {
    add("Fit-out", requirement.furnishing);
    add("Workstations", requirement.workstations);
    add("Private rooms", requirement.privateRooms);
    add("Meeting rooms", requirement.meetingRooms);
    add("Parking", requirement.parkingSpaces, " slot(s)");
    add("Operating hours", requirement.operatingHours);
    add("Backup power", requirement.backupPower);
  } else {
    const category = requirement.category;
    add(
      category === "Building"
        ? "Building condition"
        : category === "Lot Only"
          ? "Site condition"
          : category === "Island"
            ? "Development status"
            : category === "Resort"
              ? "Resort condition"
              : "Condition",
      requirement.furnishing,
    );
    add(
      category === "Building"
        ? "Floors / storeys"
        : category === "Lot Only" || category === "Island"
          ? "Terrain / topography"
          : category === "Resort"
            ? "Operating status"
            : "Floor level",
      requirement.floorLevel,
    );
    add(
      category === "Island"
        ? "Beach / shoreline frontage"
        : category === "Resort"
          ? "Beach / road frontage"
          : "Road frontage",
      requirement.frontage,
    );
    add("Parking", requirement.parkingSpaces, " slot(s)");
    if (requirement.floodFree != null)
      add("Flood-free", requirement.floodFree ? "Required" : "Not required");
    add("Backup power", requirement.backupPower);
    if (category === "Commercial" && requirement.foodUseAllowed != null)
      add(
        "Food / F&B use",
        requirement.foodUseAllowed ? "Required" : "Not needed",
      );
  }
  return items;
}

type MatchCriterion = {
  label: string;
  earned: number;
  weight: number;
  status: "match" | "partial" | "miss" | "unknown";
  mandatory?: boolean;
};
type PropertyRequirementMatch = {
  property: Property;
  score: number;
  label: string;
  criteria: MatchCriterion[];
  reasons: string[];
  issues: string[];
};

function comparableText(value: string) {
  return normalizePropertySearch(value)
    .replace(/\bspace\b|\bunit\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function propertyRequirementMatch(
  property: Property,
  requirement: Requirement,
): PropertyRequirementMatch {
  const kind = requirementKind(requirement.category, requirement.type);
  const criteria: MatchCriterion[] = [];
  const add = (
    label: string,
    earned: number,
    weight: number,
    status: MatchCriterion["status"],
    mandatory = false,
  ) => criteria.push({ label, earned, weight, status, mandatory });
  const propertyText = comparableText(
    [
      property.title,
      property.type,
      property.category,
      property.location,
      property.furnishing,
      property.intendedUse,
      property.truckAccess,
      property.powerRequirement,
      property.officeComponent,
      property.operatingHours,
      property.backupPower,
      property.frontage,
      property.floorLevel,
      property.description,
      property.rawText,
    ]
      .filter(Boolean)
      .join(" "),
  );
  const requirementTypeValue = hasRecordValue(requirement.type)
    ? requirement.type
    : rawRecordValue(
        requirement.rawText,
        "property type",
        "type",
        "requirement type",
      );
  const propertyTypeValue = hasRecordValue(property.type)
    ? property.type
    : rawRecordValue(property.rawText, "property type", "type", "unit type");
  const requirementType = comparableText(requirementTypeValue || "");
  const propertyType = comparableText(propertyTypeValue || "");
  const transactionMatch =
    !requirement.transaction ||
    requirement.transaction === "Not provided" ||
    property.transaction === requirement.transaction;
  add(
    transactionMatch
      ? property.transaction
      : `Needs ${requirement.transaction}; listing is ${listingTransactionLabel(property)}`,
    transactionMatch ? 8 : 0,
    8,
    transactionMatch ? "match" : "miss",
    true,
  );
  const requiredCategory = canonicalPropertyCategory(
    requirement.category,
    requirement.type,
    requirement.rawText,
  );
  const listingCategory = canonicalPropertyCategory(
    property.category,
    property.type,
    property.rawText,
  );
  const categoryMatch =
    requiredCategory === "Not provided" || listingCategory === requiredCategory;
  const typeMatch =
    !requirementType ||
    requirementType === "not provided" ||
    propertyType.includes(requirementType) ||
    requirementType.includes(propertyType) ||
    propertyText.includes(requirementType) ||
    (kind === "office" && /office/.test(propertyType));
  add(
    typeMatch
      ? `${property.type} matches property type`
      : categoryMatch
        ? `${property.type} is in the correct category`
        : `Needs ${requirement.type}; listing is ${property.type}`,
    typeMatch ? 20 : categoryMatch ? 8 : 0,
    20,
    typeMatch ? "match" : categoryMatch ? "partial" : "miss",
    true,
  );
  const requirementLocation = hasRecordValue(requirement.location)
    ? requirement.location
    : rawRecordValue(
        requirement.rawText,
        "preferred location",
        "target location",
        "location",
      );
  const propertyLocation = hasRecordValue(property.location)
    ? property.location
    : rawRecordValue(property.rawText, "location", "address", "area");
  const locationMatch = matchesPreferredLocation(propertyLocation || "",requirementLocation || "");
  add(
    locationMatch
      ? property.location
      : `Outside preferred location: ${property.location}`,
    locationMatch ? 25 : 0,
    25,
    locationMatch ? "match" : "miss",
    true,
  );
  const maximumBudget = requirementBudgetValue(requirement);
  const listingPrice = propertyPriceValue(property);
  if (maximumBudget != null && maximumBudget > 0 && listingPrice != null) {
    const ratio = listingPrice / maximumBudget;
    const earned = ratio <= 1 ? 20 : ratio <= 1.1 ? 9 : 0;
    add(
      ratio <= 1
        ? `Within budget · ${formatPropertyPrice(property)}`
        : `${formatPropertyPrice(property)} exceeds ₱${maximumBudget.toLocaleString()} budget`,
      earned,
      20,
      ratio <= 1 ? "match" : ratio <= 1.1 ? "partial" : "miss",
      true,
    );
  }
  const requiredArea = requirementAreaRange(requirement);
  const listingArea = propertyAreaValue(property);
  if (
    listingArea != null &&
    (requiredArea.min != null || requiredArea.max != null)
  ) {
    const areaWeight =
      requirement.category === "Lot Only" || kind === "warehouse"
        ? 30
        : kind === "residential"
          ? 12
          : 25;
    const aboveMin =
      requiredArea.min == null || listingArea >= requiredArea.min;
    const belowMax =
      requiredArea.max == null || listingArea <= requiredArea.max;
    const close =
      (requiredArea.min != null && listingArea >= requiredArea.min * 0.9) ||
      (requiredArea.max != null && listingArea <= requiredArea.max * 1.1);
    add(
      aboveMin && belowMax
        ? `${listingArea.toLocaleString()} sqm fits required area`
        : `${listingArea.toLocaleString()} sqm outside required area`,
      aboveMin && belowMax
        ? areaWeight
        : close
          ? Math.round(areaWeight / 2)
          : 0,
      areaWeight,
      aboveMin && belowMax ? "match" : close ? "partial" : "miss",
      true,
    );
  }
  const preferred = requirement.preferredProjects ?? extractRequirementPreferences(requirement.rawText || "").preferredProjects;
  if (preferred.length) { const fits = preferred.some(p=>samePreferredProject(detectProjectName(property),p)); add(fits ? `Preferred project: ${detectProjectName(property)}` : "Outside preferred projects",fits ? 25 : 0,25,fits ? "match" : "miss",true); }
  if (kind === "residential") {
    const requiredBedrooms = bedroomRange(requirement).min;
    const listingBedrooms = propertyBedroomCount(property);
    if (requiredBedrooms != null) {
      const exact = matchesBedroomRange(listingBedrooms,requirement);
      add(
        exact
          ? `${bedroomRangeLabel(requirement)} match`
          : `Requires ${bedroomRangeLabel(requirement)}; listing has ${listingBedrooms ?? "unconfirmed"}`,
        exact ? 30 : 0,
        30,
        exact ? "match" : "miss",
        true,
      );
    }
    const requiredBathrooms = requirementBathroomCount(requirement);
    const listingBathrooms = propertyBathroomCount(property);
    if (requiredBathrooms != null) {
      const fits =
        listingBathrooms != null && listingBathrooms >= requiredBathrooms;
      add(
        fits
          ? `${listingBathrooms} toilet & bath${listingBathrooms === 1 ? "" : "s"}`
          : `Needs ${requiredBathrooms} bath; listing has ${listingBathrooms ?? "unconfirmed"}`,
        fits ? 6 : 0,
        6,
        fits ? "match" : listingBathrooms == null ? "unknown" : "miss",
      );
    }
    if (hasRecordValue(requirement.furnishing)) {
      const fits = comparableText(property.furnishing).includes(
        comparableText(requirement.furnishing || ""),
      );
      add(
        fits
          ? property.furnishing
          : `Needs ${requirement.furnishing}; listing is ${property.furnishing}`,
        fits ? 6 : 0,
        6,
        fits ? "match" : "miss",
      );
    }
    if (requirement.parkingSpaces != null) {
      const fits = property.parking >= requirement.parkingSpaces;
      add(
        fits
          ? `${property.parking} parking slot${property.parking === 1 ? "" : "s"}`
          : `Needs ${requirement.parkingSpaces} parking; listing has ${property.parking}`,
        fits ? 4 : 0,
        4,
        fits ? "match" : "miss",
      );
    }
  } else if (kind === "warehouse") {
    if (hasRecordValue(requirement.intendedUse)) {
      const fits = comparableText(requirement.intendedUse || "")
        .split(" ")
        .filter((token) => token.length >= 3)
        .some((token) =>
          comparableText(property.intendedUse || propertyText).includes(token),
        );
      add(
        fits
          ? `Warehouse use: ${requirement.intendedUse}`
          : `Warehouse use unconfirmed: ${requirement.intendedUse}`,
        fits ? 5 : 0,
        5,
        fits ? "match" : "unknown",
      );
    }
    if (hasRecordValue(requirement.truckAccess)) {
      const fits = comparableText(requirement.truckAccess || "")
        .split(" ")
        .filter((token) => token.length >= 3)
        .some((token) =>
          comparableText(property.truckAccess || propertyText).includes(token),
        );
      add(
        fits
          ? `Truck access: ${requirement.truckAccess}`
          : `Truck access unconfirmed: ${requirement.truckAccess}`,
        fits ? 8 : 0,
        8,
        fits ? "match" : "unknown",
        true,
      );
    }
    if (requirement.ceilingHeight != null) {
      const found = propertyText.match(
        /(?:ceiling|clear height)[^0-9]{0,12}([0-9]+(?:\.[0-9]+)?)/,
      )?.[1];
      const height = property.ceilingHeight ?? (found ? Number(found) : null);
      const fits = height != null && height >= requirement.ceilingHeight;
      add(
        fits
          ? `${height} m clear height`
          : `Minimum ${requirement.ceilingHeight} m clear height unconfirmed`,
        fits ? 6 : 0,
        6,
        fits ? "match" : "unknown",
      );
    }
    if (requirement.loadingBays != null) {
      const found = propertyText.match(
        /([0-9]+)\s*(?:loading bays?|loading docks?)/,
      )?.[1];
      const bays = property.loadingBays ?? (found ? Number(found) : null);
      const fits = bays != null && bays >= requirement.loadingBays;
      add(
        fits
          ? `${bays} loading bay${bays === 1 ? "" : "s"}`
          : `${requirement.loadingBays} loading bay requirement unconfirmed`,
        fits ? 4 : 0,
        4,
        fits ? "match" : "unknown",
      );
    }
    for (const [label, value, listingValue, weight] of [
      ["Power", requirement.powerRequirement, property.powerRequirement, 4],
      [
        "Office component",
        requirement.officeComponent,
        property.officeComponent,
        3,
      ],
      [
        "Flood-free",
        requirement.floodFree === true ? "flood free" : "",
        property.floodFree === true ? "flood free" : "",
        3,
      ],
    ] as const)
      if (value) {
        const fits = comparableText(String(value))
          .split(" ")
          .filter((token) => token.length >= 3)
          .some((token) =>
            comparableText(String(listingValue || propertyText)).includes(
              token,
            ),
          );
        add(
          fits ? `${label}: ${value}` : `${label} requirement unconfirmed`,
          fits ? weight : 0,
          weight,
          fits ? "match" : "unknown",
        );
      }
  } else if (kind === "office") {
    if (hasRecordValue(requirement.intendedUse)) {
      const fits = comparableText(requirement.intendedUse || "")
        .split(" ")
        .filter((token) => token.length >= 3)
        .some((token) =>
          comparableText(property.intendedUse || propertyText).includes(token),
        );
      add(
        fits
          ? `Office use: ${requirement.intendedUse}`
          : `Office use unconfirmed: ${requirement.intendedUse}`,
        fits ? 5 : 0,
        5,
        fits ? "match" : "unknown",
      );
    }
    if (hasRecordValue(requirement.furnishing)) {
      const fits = comparableText(property.furnishing).includes(
        comparableText(requirement.furnishing || ""),
      );
      add(
        fits
          ? property.furnishing
          : `Needs ${requirement.furnishing}; listing is ${property.furnishing}`,
        fits ? 10 : 0,
        10,
        fits ? "match" : "miss",
      );
    }
    if (requirement.parkingSpaces != null) {
      const fits = property.parking >= requirement.parkingSpaces;
      add(
        fits
          ? `${property.parking} parking slot${property.parking === 1 ? "" : "s"}`
          : `Needs ${requirement.parkingSpaces} parking; listing has ${property.parking}`,
        fits ? 5 : 0,
        5,
        fits ? "match" : "miss",
      );
    }
    for (const [label, value, listingValue, weight] of [
      ["Workstations", requirement.workstations, property.workstations, 4],
      ["Private rooms", requirement.privateRooms, property.privateRooms, 3],
      ["Meeting rooms", requirement.meetingRooms, property.meetingRooms, 3],
    ] as const)
      if (value != null) {
        const regex = new RegExp(
          `([0-9]+)\\s*(?:${label.toLowerCase().replace("private rooms", "private rooms?|enclosed rooms?").replace("meeting rooms", "meeting rooms?|conference rooms?").replace("workstations", "workstations?|seats?")})`,
        );
        const found = propertyText.match(regex)?.[1];
        const count = listingValue ?? (found ? Number(found) : null);
        const fits = count != null && count >= value;
        add(
          fits
            ? `${count} ${label.toLowerCase()}`
            : `${value} ${label.toLowerCase()} required · unconfirmed`,
          fits ? weight : 0,
          weight,
          fits ? "match" : "unknown",
        );
      }
    for (const [label, value, listingValue, weight] of [
      [
        "Operating hours",
        requirement.operatingHours,
        property.operatingHours,
        2,
      ],
      ["Backup power", requirement.backupPower, property.backupPower, 3],
    ] as const)
      if (hasRecordValue(value)) {
        const fits = comparableText(value || "")
          .split(" ")
          .filter((token) => token.length >= 3)
          .some((token) =>
            comparableText(String(listingValue || propertyText)).includes(
              token,
            ),
          );
        add(
          fits ? `${label}: ${value}` : `${label} requirement unconfirmed`,
          fits ? weight : 0,
          weight,
          fits ? "match" : "unknown",
        );
      }
  } else {
    const category = requirement.category;
    if (hasRecordValue(requirement.furnishing)) {
      const fits = comparableText(property.furnishing).includes(
        comparableText(requirement.furnishing || ""),
      );
      add(
        fits
          ? property.furnishing
          : `Needs ${requirement.furnishing}; listing is ${property.furnishing}`,
        fits ? 8 : 0,
        8,
        fits ? "match" : "miss",
      );
    }
    for (const [label, value, listingValue, weight] of [
      [
        category === "Building"
          ? "Building use"
          : category === "Lot Only"
            ? "Land use / zoning"
            : category === "Island"
              ? "Island use / concept"
              : category === "Resort"
                ? "Resort concept / use"
                : "Intended use",
        requirement.intendedUse,
        property.intendedUse,
        6,
      ],
      [
        category === "Building"
          ? "Floors / storeys"
          : category === "Lot Only" || category === "Island"
            ? "Terrain / topography"
            : category === "Resort"
              ? "Operating status"
              : "Floor level",
        requirement.floorLevel,
        property.floorLevel,
        5,
      ],
      [
        category === "Island"
          ? "Beach / shoreline frontage"
          : category === "Resort"
            ? "Beach / road frontage"
            : "Road frontage",
        requirement.frontage,
        property.frontage,
        5,
      ],
    ] as const)
      if (hasRecordValue(value)) {
        const fits = comparableText(value || "")
          .split(" ")
          .filter((token) => token.length >= 3)
          .some((token) =>
            comparableText(String(listingValue || propertyText)).includes(
              token,
            ),
          );
        add(
          fits ? `${label}: ${value}` : `${label} requirement unconfirmed`,
          fits ? weight : 0,
          weight,
          fits ? "match" : "unknown",
        );
      }
    if (requirement.parkingSpaces != null) {
      const fits = property.parking >= requirement.parkingSpaces;
      add(
        fits
          ? `${property.parking} parking slot${property.parking === 1 ? "" : "s"}`
          : `Needs ${requirement.parkingSpaces} parking; listing has ${property.parking}`,
        fits ? 4 : 0,
        4,
        fits ? "match" : "miss",
      );
    }
    if (requirement.floodFree === true) {
      const fits =
        property.floodFree === true || /flood free/.test(propertyText);
      add(
        fits ? "Flood-free" : "Flood-free status unconfirmed",
        fits ? 4 : 0,
        4,
        fits ? "match" : "unknown",
        true,
      );
    }
    if (hasRecordValue(requirement.backupPower)) {
      const fits = comparableText(requirement.backupPower || "")
        .split(" ")
        .filter((token) => token.length >= 3)
        .some((token) =>
          comparableText(property.backupPower || propertyText).includes(token),
        );
      add(
        fits
          ? `Backup power: ${requirement.backupPower}`
          : "Backup power requirement unconfirmed",
        fits ? 4 : 0,
        4,
        fits ? "match" : "unknown",
      );
    }
    if (category === "Commercial" && requirement.foodUseAllowed === true) {
      const fits =
        property.foodUseAllowed === true ||
        /food|f b|restaurant|commercial/.test(propertyText);
      add(
        fits
          ? "Potential F&B-compatible listing"
          : "F&B use permission unconfirmed",
        fits ? 4 : 0,
        4,
        fits ? "partial" : "unknown",
        true,
      );
    }
  }
  const max =
    criteria.reduce((sum, criterion) => sum + criterion.weight, 0) || 1;
  let score = Math.round(
    (criteria.reduce((sum, criterion) => sum + criterion.earned, 0) / max) *
      100,
  );
  if (
    criteria.some(
      (criterion) => criterion.mandatory && criterion.status === "miss",
    )
  )
    score = Math.min(score, 69);
  const reasons = criteria
    .filter((criterion) => criterion.status === "match")
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 5)
    .map((criterion) => criterion.label);
  const issues = criteria
    .filter((criterion) => criterion.status !== "match")
    .sort(
      (a, b) =>
        Number(b.mandatory) - Number(a.mandatory) || b.weight - a.weight,
    )
    .slice(0, 4)
    .map((criterion) => criterion.label);
  return {
    property,
    score,
    label:
      score >= 90
        ? "Strong match"
        : score >= 70
          ? "Close alternative"
          : "Backup option",
    criteria,
    reasons,
    issues,
  };
}

function lotSubtype(value: string) {
  const signal = normalizePropertySearch(value);
  const hasLotSignal = /\b(?:lot|land|vacant)\b/.test(signal);
  if (
    /\bresidential lot\b/.test(signal) ||
    (hasLotSignal && /\bresidential\b/.test(signal))
  )
    return "residential";
  if (
    /\bcommercial lot\b/.test(signal) ||
    (hasLotSignal && /\bcommercial\b/.test(signal))
  )
    return "commercial";
  if (
    /\bindustrial lot\b/.test(signal) ||
    (hasLotSignal && /\bindustrial\b/.test(signal))
  )
    return "industrial";
  if (
    /\bagricultural lot\b/.test(signal) ||
    (hasLotSignal && /\bagricultural\b/.test(signal))
  )
    return "agricultural";
  if (
    /\bbeachfront lot\b/.test(signal) ||
    (hasLotSignal && /\bbeachfront\b/.test(signal))
  )
    return "beachfront";
  return "generic";
}

function isEligibleRequirementProperty(
  property: Property,
  requirement: Requirement,
) {
  if (isLeasedListing(property)) return false;
  if(requirement.location?.includes(" | ") && !matchesPreferredLocation(property.location,requirement.location))return false;
  const preferred = requirement.preferredProjects ?? extractRequirementPreferences(requirement.rawText || "").preferredProjects;
  if (preferred.length && !preferred.some(p=>samePreferredProject(detectProjectName(property),p))) return false;
  if (
    hasRecordValue(requirement.transaction) &&
    property.transaction !== requirement.transaction
  )
    return false;

  const requiredCategory = canonicalPropertyCategory(
    requirement.category,
    requirement.type,
    requirement.rawText,
  );
  const listingCategory = canonicalPropertyCategory(
    property.category,
    property.type,
    property.rawText,
  );
  if (
    requiredCategory !== "Not provided" &&
    listingCategory !== requiredCategory
  )
    return false;

  if (requiredCategory === "Lot Only") {
    const requiredLotSubtype = lotSubtype(
      `${requirement.type || ""} ${requirement.rawText || ""}`,
    );
    const listingLotSubtype = lotSubtype(
      `${property.type || ""} ${property.title || ""} ${property.intendedUse || ""} ${property.rawText || ""} ${property.description || ""}`,
    );
    if (
      requiredLotSubtype !== "generic" &&
      listingLotSubtype !== requiredLotSubtype
    )
      return false;
  }

  if (
    requirementKind(requirement.category, requirement.type) === "residential"
  ) {
    const requiredBedrooms = bedroomRange(requirement).min;
    if (
      requiredBedrooms != null &&
      !matchesBedroomRange(propertyBedroomCount(property),requirement)
    )
      return false;
  }
  return true;
}

function rankedRequirementMatches(
  properties: Property[],
  requirement: Requirement,
) {
  return properties
    .filter((property) => isEligibleRequirementProperty(property, requirement))
    .map((property) => propertyRequirementMatch(property, requirement))
    .filter((match) => match.score > 0)
    .sort((a, b) => {
      return (
        b.score - a.score || recordTime(b.property) - recordTime(a.property)
      );
    });
}

function ClientRequirements({
  requirementsData,
  properties,
  currentOwner,
  scope,
  startAdding,
  onScopeChange,
  onSave,
  onStatusChange,
  onDelete,
  onOpen,
  onEdit,
  onViewMatches,
  onOwnerProfile,
}: {
  requirementsData: Requirement[];
  properties: Property[];
  currentOwner: string;
  scope: "mine" | "all";
  startAdding: number;
  onScopeChange: (scope: "mine" | "all") => void;
  onSave: (
    requirement: Omit<Requirement, "id" | "matches"> & { rawText: string },
  ) => Promise<void>;
  onStatusChange: (id: number, status: string) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onOpen: (requirement: Requirement) => void;
  onEdit: (requirement: Requirement) => void;
  onViewMatches: (requirement: Requirement) => void;
  onOwnerProfile: (name: string) => void;
}) {
  const [adding, setAdding] = useState(startAdding > 0);
  const [text, setText] = useState("");
  const [draft, setDraft] = useState<RequirementDraft | null>(null);
  const [management, setManagement] = useState(false);
  const [urgent, setUrgent] = useState(false);
  const [clientStatus, setClientStatus] = useState("New Client");
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [sort, setSort] = useState("Newest first");
  const projectOptions = useMemo(() => projectSuggestions(properties), [properties]);
  const locationOptions = useMemo(() => properties.map(p => p.location), [properties]);
  const matchCounts = useMemo(() => new Map(requirementsData.map(requirement => [
    requirement.id, rankedRequirementMatches(properties, requirement).filter(match => match.score >= 70).length,
  ])), [properties, requirementsData]);
  const scopedRequirements = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const base =
      scope === "mine"
        ? requirementsData.filter(
            (requirement) => requirement.owner === currentOwner,
          )
        : requirementsData;
    const filtered = base.filter(
      (requirement) =>
        (!normalized ||
          [
            requirement.client,
            requirement.need,
            requirement.location,
            requirement.type,
            requirement.category,
            requirement.intendedUse,
            requirement.rawText,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(normalized)) &&
        (statusFilter === "All statuses" || statusFilter === "Urgent"
          ? statusFilter !== "Urgent" || requirement.hot
          : requirement.status === statusFilter),
    );
    if (sort === "Most matches")
      return [...filtered].sort((a,b) => (matchCounts.get(b.id) || 0) - (matchCounts.get(a.id) || 0));
    return newestFirst(filtered);
  }, [
    scope,
    requirementsData,
    currentOwner,
    query,
    statusFilter,
    sort,
    matchCounts,
  ]);
  function updateDraft<K extends keyof RequirementDraft>(
    key: K,
    value: RequirementDraft[K],
  ) {
    setDraft((current) =>
      current
        ? (() => {
            if (key === "category") {
              const category = String(value);
              const type =
                requirementTypeOptions(category)[0] || "Not provided";
              const residential =
                requirementKind(category, type) === "residential";
              return {
                ...current,
                category,
                type,
                bedrooms: residential ? current.bedrooms : null,
                bedroomsMax: residential ? current.bedroomsMax : null,
                bathrooms: residential ? current.bathrooms : null,
                unitRequirement: residential
                  ? current.unitRequirement
                  : "Not provided",
              };
            }
            if (key === "type") {
              const residential =
                requirementKind(current.category, String(value)) ===
                "residential";
              return {
                ...current,
                type: String(value),
                bedrooms: residential ? current.bedrooms : null,
                bedroomsMax: residential ? current.bedroomsMax : null,
                bathrooms: residential ? current.bathrooms : null,
                unitRequirement: residential
                  ? current.unitRequirement
                  : "Not provided",
              };
            }
            return {
              ...current,
              [key]: value,
              ...(key === "bedrooms" || key === "bedroomsMax" ? changedBedroomRange(current,key,value) : {}),
            };
          })()
        : current,
    );
  }
  async function saveOrganizedRequirement() {
    if (!draft) return;
    setSaving(true);
    const need =
      [
        draft.transaction,
        draft.type,
        draft.bedrooms != null ? bedroomRangeLabel(draft) : "",
        draft.size,
        draft.location,
        draft.intendedUse,
      ]
        .filter((item) => item && item !== "Not provided")
        .join(" · ") || "Client requirement";
    await onSave({
      ...draft,
      need,
      management,
      hot: urgent,
      clientStatus,
      rawText: text,
    });
    setSaving(false);
    setAdding(false);
    setText("");
    setDraft(null);
    setManagement(false);
    setUrgent(false);
    setClientStatus("New Client");
  }
  return (
    <div className="page requirements-page">
      <PageTitle
        title="Client requirements"
        description="Paste any inquiry, review the organized fields, then save it for matching."
        actions={
          <button className="btn primary" onClick={() => setAdding(true)}>
            <Sparkles size={17} /> Add raw requirement
          </button>
        }
      />
      {adding && (
        <section className="panel requirement-composer">
          <div className="composer-head">
            <div className="spark-orb">
              <Sparkles size={18} />
            </div>
            <div>
              <h2>
                {draft
                  ? "Review organized requirement"
                  : "New client requirement"}
              </h2>
              <p>
                {draft
                  ? "Confirm or edit every extracted field before saving."
                  : "Paste the client’s message in any language or labeled format."}
              </p>
            </div>
            <button
              className="icon-btn"
              onClick={() => {
                setAdding(false);
                setDraft(null);
              }}
            >
              <X size={18} />
            </button>
          </div>
          {!draft ? (
            <>
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="Paste the client’s exact requirement here…"
              />
              {text.trim() && (
                <div className="extracted-chips">
                  <span>
                    <Check size={12} /> Raw requirement captured
                  </span>
                  <span>
                    It will be converted into editable fields before saving
                  </span>
                </div>
              )}
              <div className="composer-actions">
                <small>
                  <ShieldCheck size={14} /> Original text is preserved privately
                  for reference.
                </small>
                <button
                  className="btn primary"
                  disabled={!text.trim()}
                  onClick={() => setDraft(organizeRequirement(text))}
                >
                  <Sparkles size={16} /> Organize requirement
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="requirement-review-grid">
                <label>
                  <span>Client / requirement name</span>
                  <input
                    value={draft.client}
                    onChange={(event) =>
                      updateDraft("client", event.target.value)
                    }
                  />
                </label>
                <label>
                  <span>Transaction</span>
                  <select
                    value={draft.transaction}
                    onChange={(event) =>
                      updateDraft("transaction", event.target.value)
                    }
                  >
                    <option>For Lease</option>
                    <option>For Sale</option>
                    <option>Not provided</option>
                  </select>
                </label>
                <label>
                  <span>Category</span>
                  <select
                    value={draft.category}
                    onChange={(event) =>
                      updateDraft("category", event.target.value)
                    }
                  >
                    {propertyCategories.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                    <option>Not provided</option>
                  </select>
                </label>
                <label>
                  <span>Property type</span>
                  <RequirementTypeSelect
                    category={draft.category}
                    value={draft.type}
                    onChange={(value) => updateDraft("type", value)}
                  />
                </label>
                <PreferredLocations value={draft.location} onChange={v=>updateDraft("location",v)} options={locationOptions}/>
                <label>
                  <span>Size requirement</span>
                  <input
                    value={draft.size}
                    onChange={(event) =>
                      updateDraft("size", event.target.value)
                    }
                  />
                </label>
                <label>
                  <span>Budget</span>
                  <input
                    value={draft.budget}
                    onChange={(event) =>
                      updateDraft("budget", event.target.value)
                    }
                  />
                </label>
                <label>
                  <span>Target move-in</span>
                  <input
                    value={draft.move}
                    onChange={(event) =>
                      updateDraft("move", event.target.value)
                    }
                  />
                </label>
                <label>
                  <span>Lease duration</span>
                  <input
                    value={draft.leaseDuration}
                    onChange={(event) =>
                      updateDraft("leaseDuration", event.target.value)
                    }
                  />
                </label>
                <label>
                  <span>Client status</span>
                  <select
                    value={clientStatus}
                    onChange={(event) => setClientStatus(event.target.value)}
                  >
                    <option>New Client</option>
                    <option>Repeat Client</option>
                  </select>
                </label>
                <label className="wide">
                  <span>Use / special notes</span>
                  <textarea
                    value={draft.notes}
                    onChange={(event) =>
                      updateDraft("notes", event.target.value)
                    }
                  />
                </label>
              </div>
              <RequirementNeedFields values={draft} onChange={updateDraft} projectOptions={projectOptions} />
              <div
                className={`management-control requirement-management ${management ? "active" : ""}`}
              >
                <span className="management-icon">
                  <ShieldCheck size={18} />
                </span>
                <span>
                  <strong>Management client</strong>
                  <small>
                    Turn on to show a visible Management Client tag on this
                    requirement and its matches.
                  </small>
                </span>
                <button
                  className={`switch ${management ? "on" : ""}`}
                  onClick={() => setManagement(!management)}
                  aria-pressed={management}
                >
                  <i />
                </button>
              </div>
              <div
                className={`management-control requirement-management ${urgent ? "active urgent" : ""}`}
              >
                <span className="management-icon">
                  <AlertCircle size={18} />
                </span>
                <span>
                  <strong>Urgent requirement</strong>
                  <small>
                    Turn on when the client needs priority sourcing and
                    follow-up.
                  </small>
                </span>
                <button
                  className={`switch ${urgent ? "on" : ""}`}
                  onClick={() => setUrgent(!urgent)}
                  aria-pressed={urgent}
                >
                  <i />
                </button>
              </div>
              <div className="composer-actions">
                <button
                  className="btn secondary"
                  onClick={() => setDraft(null)}
                >
                  <ArrowLeft size={16} /> Back to raw text
                </button>
                <button
                  className="btn primary"
                  disabled={saving}
                  onClick={saveOrganizedRequirement}
                >
                  {saving ? (
                    <>
                      <RefreshCw size={16} className="spin" /> Saving…
                    </>
                  ) : (
                    <>
                      <Check size={16} /> Save organized requirement
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </section>
      )}
      <div className="requirement-scope-tabs">
        <button
          className={scope === "mine" ? "active" : ""}
          onClick={() => onScopeChange("mine")}
        >
          My requirements{" "}
          <span>
            {
              requirementsData.filter((item) => item.owner === currentOwner)
                .length
            }
          </span>
        </button>
        <button
          className={scope === "all" ? "active" : ""}
          onClick={() => onScopeChange("all")}
        >
          All company <span>{requirementsData.length}</span>
        </button>
      </div>
      <div className="requirement-toolbar">
        <label className="search-field">
          <Search size={17} />
          <BufferedSearchInput
            value={query}
            onValue={setQuery}
            placeholder="Search client or requirement…"
          />
        </label>
        <div>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option>All statuses</option>
            <option>Urgent</option>
            <option>Active</option>
            <option>Paused</option>
            <option>Fulfilled</option>
            <option>Closed</option>
          </select>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option>Newest first</option>
            <option>Most matches</option>
          </select>
        </div>
      </div>
      <RequirementResults scopedRequirements={scopedRequirements} matchCounts={matchCounts} currentOwner={currentOwner} scope={scope} onEdit={onEdit} onDelete={onDelete} onOpen={onOpen} onStatusChange={onStatusChange} onOwnerProfile={onOwnerProfile} onViewMatches={onViewMatches}/>

    </div>
  );
}

const RequirementResults = memo(function RequirementResults({scopedRequirements,matchCounts,currentOwner,scope,onEdit,onDelete,onOpen,onStatusChange,onOwnerProfile,onViewMatches}:{
  scopedRequirements:Requirement[];matchCounts:Map<number,number>;currentOwner:string;scope:"mine"|"all";
  onEdit:(r:Requirement)=>void;onDelete:(id:number)=>Promise<void>;onOpen:(r:Requirement)=>void;
  onStatusChange:(id:number,status:string)=>Promise<void>;onOwnerProfile:(name:string)=>void;onViewMatches:(r:Requirement)=>void;
}) { return <>
      <div className="requirements-grid">
        {scopedRequirements.map((requirement) => (
          <article className="requirement-card" key={requirement.id}>
            <div className="req-top">
              <span className="req-icon">
                <UserRound size={18} />
              </span>
              <div>
                <span
                  className={`status-dot ${String(requirement.status || "Active").toLowerCase()}`}
                >
                  <i />
                  {requirement.status || "Active"}
                </span>
                {isRecentUpload(requirement) && (
                  <span className="recent-upload-inline">
                    <Sparkles size={11} />
                    Recent upload
                  </span>
                )}
                {requirement.hot && <em>Urgent</em>}
                {requirement.clientStatus && (
                  <span className="client-status-tag">
                    {requirement.clientStatus}
                  </span>
                )}
                {requirement.management && (
                  <span className="management-badge inline">
                    <ShieldCheck size={11} /> Management Client
                  </span>
                )}
                {requirement.sample && (
                  <span className="sample-inline">
                    <Sparkles size={11} />
                    Sample only
                  </span>
                )}
              </div>
              {requirement.owner === currentOwner && !requirement.sample ? (
                <span className="requirement-owner-actions">
                  <button
                    className="edit-record-action"
                    onClick={() => onEdit(requirement)}
                    title="Edit requirement"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    className="delete-record"
                    onClick={() => onDelete(requirement.id)}
                    title="Delete requirement"
                  >
                    <Trash2 size={16} />
                  </button>
                </span>
              ) : (
                <span className="record-options-placeholder">
                  <MoreHorizontal size={18} />
                </span>
              )}
            </div>
            {requirement.image && (
              <button
                className="requirement-card-image"
                onClick={() => onOpen(requirement)}
              >
                <img
                  src={requirement.image}
                  alt={`${requirement.client} reference`}
                />
                <span>
                  <ImageIcon size={13} /> View attached picture
                </span>
              </button>
            )}
            <h3>{requirement.client}</h3>
            <p>{requirement.need}</p>
            <dl>
              <div>
                <dt>
                  <MapPin size={14} />
                  Location
                </dt>
                <dd>{requirement.location}</dd>
              </div>
              <div>
                <dt>
                  <Building2 size={14} />
                  Property type
                </dt>
                <dd>{requirement.type || "Not provided"}</dd>
              </div>
              <div>
                <dt>
                  <Building2 size={14} />
                  Size requirement
                </dt>
                <dd>{requirement.size || "Not provided"}</dd>
              </div>
              {requirementSpecificItems(requirement)
                .slice(0, 4)
                .map((item) => (
                  <div key={item.label}>
                    <dt>{item.label}</dt>
                    <dd>{item.value}</dd>
                  </div>
                ))}
              <div>
                <dt>₱ Budget</dt>
                <dd>{requirement.budget}</dd>
              </div>
              <div>
                <dt>
                  <CalendarDays size={14} />
                  Target move-in
                </dt>
                <dd>{requirement.move}</dd>
              </div>
              <div>
                <dt>
                  <CalendarDays size={14} />
                  Lease duration
                </dt>
                <dd>{requirement.leaseDuration || "Not provided"}</dd>
              </div>
            </dl>
            {requirement.notes && requirement.notes !== "Not provided" && (
              <div className="requirement-notes">
                <strong>Notes</strong>
                <span>{requirement.notes}</span>
              </div>
            )}
            {requirement.owner === currentOwner && !requirement.sample && (
              <label className="owner-status-control">
                <span>Change status</span>
                <select
                  value={requirement.status || "Active"}
                  onChange={(event) =>
                    onStatusChange(requirement.id, event.target.value)
                  }
                >
                  <option>Active</option>
                  <option>Paused</option>
                  <option>Fulfilled</option>
                  <option>Closed</option>
                </select>
              </label>
            )}
            {requirement.owner && (
              <button
                className="requirement-uploader owner-link"
                onClick={() => onOwnerProfile(requirement.owner!)}
              >
                <span className="avatar mini">
                  {requirement.owner
                    .split(/\s+/)
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </span>
                <span>
                  <small>Uploaded by</small>
                  <strong>{requirement.owner}</strong>
                </span>
                <ChevronRight size={14} />
              </button>
            )}
            <div className="req-foot">
              <span>
                <Sparkles size={15} />
                <strong>
                  {
                    matchCounts.get(requirement.id) || 0
                  }
                </strong>{" "}
                matched listings
              </span>
              <div>
                <button
                  className="full-details-action"
                  onClick={() => onOpen(requirement)}
                >
                  <Eye size={14} /> Full details
                </button>
                <button onClick={() => onViewMatches(requirement)}>
                  View matches <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {!scopedRequirements.length && (
        <div className="empty-state">
          <Clipboard size={26} />
          <h3>
            {scope === "mine"
              ? "You have no client requirements yet"
              : "No real client requirements yet"}
          </h3>
          <p>Add a requirement, or switch to all company requirements.</p>
        </div>
      )}
</>;});

function MatchedListings({
  properties,
  requirementsData,
  activeRequirementId,
  onRequirementChange,
  onCopy,
  onOpen,
  onEditRequirement,
  showSamples,
}: {
  properties: Property[];
  requirementsData: Requirement[];
  activeRequirementId: number | null;
  onRequirementChange: (requirement: Requirement) => void;
  onCopy: (property: Property) => void;
  onOpen: (property: Property) => void;
  onEditRequirement: (requirement: Requirement) => void;
  showSamples: boolean;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const [proposal, setProposal] = useState(false);
  const requirement =
    requirementsData.find((item) => item.id === activeRequirementId) ??
    requirementsData.find((item) => item.status !== "Paused") ??
    requirementsData[0];
  const matches = useMemo(() => requirement ? rankedRequirementMatches(properties, requirement).slice(0,24) : [], [properties, requirement]);
  if (!properties.length || !requirement) {
    return (
      <div className="page matches-page">
        <PageTitle
          title="Matched listings"
          description="Flexible, explainable matches — including close alternatives."
        />
        <div className="empty-state">
          <Sparkles size={28} />
          <h3>Real matching data is not available yet</h3>
          <p>
            Add at least one real property and one real client requirement, or
            turn on sample data for a guided example.
          </p>
        </div>
      </div>
    );
  }
  const areaLabel =
    requirement.minArea || requirement.maxArea
      ? `${requirement.minArea ?? "—"}–${requirement.maxArea ?? "—"} sqm`
      : "Not provided";
  const proposalProperties = selected.length
    ? properties.filter((property) => selected.includes(property.id) && !isLeasedListing(property))
    : matches.slice(0, 3).map((match) => match.property);

  function toggle(id: number) {
    setSelected((items) =>
      items.includes(id) ? items.filter((item) => item !== id) : [...items, id],
    );
  }
  function exportExcel() {
    const chosen = selected.length
      ? matches.filter((match) => selected.includes(match.property.id))
      : matches;
    const html = `<table><tr><th>Match</th><th>Record type</th><th>Listing</th><th>Location</th><th>Price</th><th>Area</th></tr>${chosen.map((m) => `<tr><td>${m.score}%</td><td>${m.property.sample || requirement.sample ? "SAMPLE ONLY" : "Real"}</td><td>${m.property.title}</td><td>${m.property.location}</td><td>${formatPropertyPrice(m.property)}</td><td>${m.property.area} sqm</td></tr>`).join("")}</table>`;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([html], { type: "application/vnd.ms-excel" }),
    );
    link.download = "CBD-matched-listings.xls";
    link.click();
  }
  return (
    <div className="page matches-page">
      <PageTitle
        title="Matched listings"
        description="Flexible, explainable matches — including close alternatives."
        actions={
          <>
            <button className="btn secondary" onClick={exportExcel}>
              <FileSpreadsheet size={17} /> Excel
            </button>
            <button className="btn secondary" onClick={() => window.print()}>
              <FileDown size={17} /> PDF
            </button>
            <button className="btn primary" onClick={() => setProposal(true)}>
              <Sparkles size={17} /> Generate proposal
            </button>
          </>
        }
      />
      <section className="match-context panel">
        <div className="client-block">
          <span className="req-icon">
            <UserRound size={19} />
          </span>
          <label>
            <small>Matching for {requirement.sample && "· SAMPLE"}</small>
            <select
              value={requirement.id}
              onChange={(event) => {
                const next = requirementsData.find(
                  (item) => item.id === Number(event.target.value),
                );
                if (next) {
                  setSelected([]);
                  onRequirementChange(next);
                }
              }}
            >
              {requirementsData.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.client}
                </option>
              ))}
            </select>
          </label>
          <ChevronDown size={16} />
        </div>
        <div className="context-items">
          <span>
            <small>Transaction</small>
            <strong>{requirement.transaction || "Not provided"}</strong>
          </span>
          <span>
            <small>Type</small>
            <strong>{requirement.type || "Not provided"}</strong>
          </span>
          <span>
            <small>Location</small>
            <strong>{requirement.location}</strong>
          </span>
          <span>
            <small>Area</small>
            <strong>{areaLabel}</strong>
          </span>
          {requirementKind(requirement.category, requirement.type) ===
            "residential" && (
            <span>
              <small>Bedrooms</small>
              <strong>
                {bedroomRangeLabel(requirement)}
              </strong>
            </span>
          )}
          <span>
            <small>Budget</small>
            <strong>{requirement.budget}</strong>
          </span>
        </div>
        {!requirement.sample && (
          <button
            className="icon-btn"
            onClick={() => onEditRequirement(requirement)}
            title="Edit requirement"
          >
            <Pencil size={16} />
          </button>
        )}
      </section>
      <div className="match-summary">
        <span>
          <Sparkles size={17} />
          <strong>
            {matches.length} suggestion{matches.length === 1 ? "" : "s"} shown
          </strong>
          {requirement.sample && " · Sample matching demonstration"}
        </span>
        <div className="match-legend">
          <span>
            <i className="green" />
            90–100
          </span>
          <span>
            <i className="amber" />
            70–89
          </span>
          <span>
            <i className="red" />
            Below 70
          </span>
        </div>
      </div>
      <div className="matched-list">
        {matches.length === 0 && (
          <div className="empty-state compact">
            <Search size={24} />
            <h3>No eligible listings match this requirement yet</h3>
            <p>
              Listings with a different transaction, property category, lot
              type, or exact bedroom count are excluded.
            </p>
          </div>
        )}
        {matches.map(({ property, score, label, reasons, issues }) => (
          <article className="matched-row" key={property.id}>
            <div className="score-column">
              <div
                className={`score-ring ${score >= 90 ? "strong" : score >= 70 ? "close" : "backup"}`}
                style={
                  { "--score": `${score * 3.6}deg` } as React.CSSProperties
                }
              >
                <span>
                  {score}
                  <small>%</small>
                </span>
              </div>
              <strong>{label}</strong>
            </div>
            <PropertyCover property={property} onClick={() => onOpen(property)} />
            <div className="matched-info">
              <span>{property.type}</span>
              {property.sample && (
                <span className="sample-inline">
                  <Sparkles size={11} />
                  Sample only
                </span>
              )}
              <h3>{propertyCardTitle(property)}</h3>
              <p>
                <MapPin size={13} />
                {shortCardLocation(property)}
              </p>
              <div>
                <strong>{formatPropertyPrice(property)}</strong>
                <span>{property.area.toLocaleString()} sqm</span>
                <span>{property.furnishing}</span>
                <span>{property.parking} parking</span>
              </div>
            </div>
            <div className="match-reasons">
              <strong>Match analysis</strong>
              {reasons.map((reason) => (
                <span key={reason}>
                  <Check size={13} />
                  {reason}
                </span>
              ))}
              {issues.map((issue) => (
                <p key={issue}>
                  <AlertCircle size={13} />
                  {issue}
                </p>
              ))}
            </div>
            <div className="matched-actions">
              <button
                className={`shortlist ${selected.includes(property.id) ? "selected" : ""}`}
                onClick={() => toggle(property.id)}
              >
                {selected.includes(property.id) ? (
                  <Check size={15} />
                ) : (
                  <Plus size={15} />
                )}{" "}
                {selected.includes(property.id) ? "Shortlisted" : "Shortlist"}
              </button>
              <button onClick={() => onCopy(property)}>
                <Copy size={15} />
                Copy
              </button>
            <CopyListingLink property={property} />
            <OnePagerButton property={property} compact />
              <button onClick={() => onOpen(property)}>
                <Eye size={15} />
                View
              </button>
            </div>
          </article>
        ))}
        {showSamples &&
          requirementKind(requirement.category, requirement.type) ===
            "office" && (
            <>
              <div className="external-divider">
                <span>External sourced sample</span>
                <small>Sample only · Not saved to CBD inventory</small>
              </div>
              <article className="matched-row external-match">
                <div className="score-column">
                  <div
                    className="score-ring close"
                    style={{ "--score": "284deg" } as React.CSSProperties}
                  >
                    <span>
                      79<small>%</small>
                    </span>
                  </div>
                  <strong>Close alternative</strong>
                </div>
                <img
                  src="https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=900&q=85"
                  alt="External office listing"
                />
                <div className="matched-info">
                  <span className="external-label">
                    <ExternalLink size={12} /> External · Lamudi
                  </span>
                  <span className="sample-inline">
                    <Sparkles size={11} />
                    Sample only
                  </span>
                  <h3>Fitted Office Space near Ayala Avenue</h3>
                  <p>
                    <MapPin size={13} />
                    Makati CBD, Makati
                  </p>
                  <div>
                    <strong>₱285,000 / month</strong>
                    <span>235 sqm</span>
                    <span>Fitted</span>
                    <span>2 parking</span>
                  </div>
                </div>
                <div className="match-reasons">
                  <strong>Match analysis</strong>
                  <span>
                    <Check size={13} />
                    Correct location
                  </span>
                  <span>
                    <Check size={13} />
                    Area and budget fit
                  </span>
                  <span>
                    <Check size={13} />
                    Fully fitted
                  </span>
                  <p>
                    <AlertCircle size={13} />
                    Availability unconfirmed
                  </p>
                </div>
                <div className="matched-actions">
                  <button
                    onClick={() =>
                      window.alert(
                        "This is a demonstration listing. Turn off sample data to show only real inventory.",
                      )
                    }
                  >
                    <ExternalLink size={15} />
                    Original
                  </button>
                  <button
                    onClick={() =>
                      navigator.clipboard?.writeText(
                        "SAMPLE ONLY — Fitted Office Space near Ayala Avenue · Makati CBD · ₱285,000/month · 235 sqm",
                      )
                    }
                  >
                    <Copy size={15} />
                    Copy
                  </button>
                </div>
              </article>
            </>
          )}
      </div>
      {selected.length > 0 && (
        <div className="selection-bar">
          <span>
            <strong>{selected.length}</strong> listing
            {selected.length > 1 ? "s" : ""} shortlisted
          </span>
          <div>
            <button onClick={() => setSelected([])}>Clear</button>
            <button className="btn secondary" onClick={() => setProposal(true)}>
              <SlidersHorizontal size={15} /> Compare
            </button>
            <button className="btn primary" onClick={() => setProposal(true)}>
              <Share2 size={15} /> Create proposal
            </button>
          </div>
        </div>
      )}
      {proposal && (
        <ProposalModal
          properties={proposalProperties}
          requirement={requirement}
          onClose={() => setProposal(false)}
        />
      )}
    </div>
  );
}

function UsersProfiles({
  properties,
  requirementsData,
  profiles,
  currentOwner,
  targetOwner,
  onOpen,
  onOpenRequirement,
}: {
  properties: Property[];
  requirementsData: Requirement[];
  profiles: ProfileSummary[];
  currentOwner: string;
  targetOwner: string;
  onOpen: (property: Property) => void;
  onOpenRequirement: (requirement: Requirement) => void;
}) {
  const team = useMemo(() => {
    const combined = profiles.map((profile) => ({
      name: profile.name,
      role: "Employee profile",
      initials: profile.name
        .split(/\s+/)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
      color:
        staff.find((member) => member.name === profile.name)?.color ?? "blue",
      listings: properties.filter(property=>(property.owner===profile.name||property.uploadedBy===profile.name)||hasManager(property.manager,profile.name)).length,
      requirements: requirementsData.filter(
        (requirement) => requirement.owner === profile.name,
      ).length,
      matches: 0,
    }));
    const names = new Set(combined.map((member) => member.name));
    if (!names.has(currentOwner)) {
      combined.unshift({
        name: currentOwner,
        role: "Employee profile",
        initials: currentOwner
          .split(/\s+/)
          .map((part) => part[0])
          .join("")
          .slice(0, 2)
          .toUpperCase(),
        color: "blue",
        listings: properties.filter(
          (property) => property.owner === currentOwner,
        ).length,
        requirements: requirementsData.filter(
          (requirement) => requirement.owner === currentOwner,
        ).length,
        matches: 0,
      });
      names.add(currentOwner);
    }
    properties.forEach((property) => managerNames(property.manager).forEach(manager => {
      if (manager && !names.has(manager)) {
        names.add(manager);
        combined.push({
          name: manager,
          role: "Listing manager",
          initials: manager
            .split(/\s+/)
            .map((part) => part[0])
            .join("")
            .slice(0, 2)
            .toUpperCase(),
          color: "green",
          listings: properties.filter(
            (item) =>
              hasManager(item.manager,manager) ||
              item.owner === manager,
          ).length,
          requirements: requirementsData.filter(
            (requirement) => requirement.owner === manager,
          ).length,
          matches: 0,
        });
      }
    }));
    return combined;
  }, [profiles, properties, requirementsData, currentOwner]);
  const [selected, setSelected] = useState(targetOwner || currentOwner);
  const person = team.find((member) => member.name === selected) ?? team[0];
  const visible = newestFirst(
    properties.filter(
      (property) =>
        (property.owner === selected || property.uploadedBy === selected || hasManager(property.manager,selected)) &&
        (!property.locked || property.owner === currentOwner || property.canEdit),
    ),
  );
  const visibleRequirements = newestFirst(
    requirementsData.filter((requirement) => requirement.owner === selected),
  );
  const selectedTotal = properties.filter(
    (property) => property.owner === selected || property.uploadedBy === selected || hasManager(property.manager,selected),
  ).length;
  return (
    <div className="page users-page">
      <PageTitle
        title="Users & profiles"
        description="Browse account owners and their shared inventory."
      />
      <div className="profiles-layout">
        <section className="staff-list panel">
          <label className="search-field">
            <Search size={17} />
            <input placeholder="Search team members…" />
          </label>
          {team.map((member) => (
            <button
              className={selected === member.name ? "active" : ""}
              key={member.name}
              onClick={() => setSelected(member.name)}
            >
              <div className={`avatar ${member.color}`}>{member.initials}</div>
              <span>
                <strong>{member.name}</strong>
                <small>{member.role}</small>
              </span>
              <em>
                {member.listings} listings · {member.requirements} requirements
              </em>
              <ChevronRight size={16} />
            </button>
          ))}
        </section>
        <section className="profile-main">
          <article className="profile-header panel">
            <div className={`avatar xl ${person.color}`}>{person.initials}</div>
            <div>
              <span className="profile-status">
                <i />
                Active account owner
              </span>
              <h2>{person.name}</h2>
              <p>{person.role} · CBD Property Consultancy Corp.</p>
            </div>
            <dl>
              <div>
                <dt>Property listings</dt>
                <dd>{selectedTotal}</dd>
              </div>
              <div>
                <dt>Client requirements</dt>
                <dd>{visibleRequirements.length}</dd>
              </div>
              <div>
                <dt>Visible records</dt>
                <dd>{visible.length + visibleRequirements.length}</dd>
              </div>
            </dl>
            {selected === currentOwner && (
              <span className="you-chip">
                <Check size={13} /> You
              </span>
            )}
          </article>
          <div className="profile-list-head">
            <div>
              <h2>Shared listings</h2>
              <p>Private listings are visible only to their owner.</p>
            </div>
            <select>
              <option>Newest first</option>
              <option>For lease</option>
              <option>For sale</option>
            </select>
          </div>
          {visible.length ? (
            <div className="profile-property-grid">
              {visible.map((property) => (
                <article
                  className="profile-property"
                  key={property.id}
                  onClick={() => onOpen(property)}
                >
                  <PropertyCover property={property} />
                  <div>
                    <span>{listingTransactionLabel(property)}</span>
                    <h3>{propertyCardTitle(property)}</h3>
                    <p>
                      <MapPin size={13} />
                      {shortCardLocation(property)}
                    </p>
                    <strong>{formatPropertyPrice(property)}</strong>
                    <small>
                      {property.area.toLocaleString()} sqm · {property.type}
                    </small>
                    {property.manager && (
                      <small>Managed by {property.manager}</small>
                    )}
                    <CopyListingLink property={property} />
                  </div>
                  {isRecentUpload(property) && (
                    <span className="profile-recent">
                      <Sparkles size={12} /> Recent upload
                    </span>
                  )}
                  {property.management && (
                    <span className="profile-management">
                      <ShieldCheck size={12} /> Management Listing
                    </span>
                  )}
                  {property.locked && (
                    <span className="profile-private">
                      <Lock size={12} /> Private
                    </span>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state compact">
              <Lock size={24} />
              <h3>No shared listings to show</h3>
              <p>This owner’s remaining listings are private.</p>
            </div>
          )}
          <div className="profile-list-head">
            <div>
              <h2>Posted client requirements</h2>
              <p>Requirements uploaded by {person.name}.</p>
            </div>
            <span className="count-pill">{visibleRequirements.length}</span>
          </div>
          {visibleRequirements.length ? (
            <div className="profile-requirement-grid">
              {visibleRequirements.map((requirement) => (
                <article
                  className="profile-requirement"
                  key={requirement.id}
                  onClick={() => onOpenRequirement(requirement)}
                >
                  <div>
                    <span
                      className={`status-dot ${String(requirement.status || "Active").toLowerCase()}`}
                    >
                      <i />
                      {requirement.status || "Active"}
                    </span>
                    {requirement.hot && <em>Urgent</em>}
                  </div>
                  <h3>{requirement.client}</h3>
                  <p>{requirement.need}</p>
                  <dl>
                    <div>
                      <dt>Location</dt>
                      <dd>{requirement.location}</dd>
                    </div>
                    <div>
                      <dt>Budget</dt>
                      <dd>{requirement.budget}</dd>
                    </div>
                    <div>
                      <dt>Unit</dt>
                      <dd>
                        {requirement.unitRequirement ||
                          requirement.size ||
                          "Not provided"}
                      </dd>
                    </div>
                  </dl>
                  <button>
                    View full details <ChevronRight size={14} />
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state compact">
              <Clipboard size={24} />
              <h3>No client requirements posted</h3>
              <p>{person.name} has not uploaded a client requirement yet.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function marketLocation(value: string) {
  const location = value.toLowerCase();
  if (
    location.includes("bgc") ||
    location.includes("bonifacio") ||
    location.includes("taguig")
  )
    return "BGC / Taguig";
  if (location.includes("makati") || location.includes("ayala"))
    return "Makati";
  if (
    location.includes("pasay") ||
    location.includes("aseana") ||
    location.includes("naia") ||
    location.includes("parañaque")
  )
    return "Pasay / Parañaque";
  if (
    location.includes("cavite") ||
    location.includes("carmona") ||
    location.includes("tagaytay")
  )
    return "Cavite / Tagaytay";
  if (location.includes("pasig") || location.includes("ortigas"))
    return "Pasig / Ortigas";
  return value.split(",")[0].trim() || "Other";
}

function MarketAnalysis({
  properties,
  requirementsData,
}: {
  properties: Property[];
  requirementsData: Requirement[];
}) {
  const locations = Array.from(
    new Set([
      ...properties.map((item) => marketLocation(item.location)),
      ...requirementsData.map((item) => marketLocation(item.location)),
    ]),
  );
  const rows = locations
    .map((location) => {
      const supply = properties.filter(
        (item) => marketLocation(item.location) === location,
      ).length;
      const demand = requirementsData.filter(
        (item) =>
          marketLocation(item.location) === location &&
          item.status !== "Paused",
      ).length;
      const status =
        demand > supply
          ? "High demand"
          : supply > demand + 1
            ? "High supply"
            : "Balanced";
      return { location, supply, demand, status, gap: demand - supply };
    })
    .sort((a, b) => b.demand - a.demand || b.supply - a.supply);
  const categories = propertyCategories.map((category) => ({
    category,
    supply: properties.filter((item) => item.category === category).length,
    demand: requirementsData.filter(
      (item) => item.category === category && item.status !== "Paused",
    ).length,
  }));
  const maxVolume = Math.max(
    1,
    ...rows.flatMap((row) => [row.supply, row.demand]),
  );
  return (
    <div className="page analytics-page">
      <PageTitle
        title="Market analysis"
        description="Live demand and supply signals calculated only from real company listings and client requirements. Samples are always excluded."
        actions={
          <button className="btn secondary">
            <Download size={16} /> Export analysis
          </button>
        }
      />
      <section className="analysis-summary">
        <article>
          <span className="analysis-icon demand">
            <Clipboard size={19} />
          </span>
          <div>
            <small>Active demand</small>
            <strong>
              {
                requirementsData.filter((item) => item.status !== "Paused")
                  .length
              }
            </strong>
            <p>Client requirements</p>
          </div>
        </article>
        <article>
          <span className="analysis-icon supply">
            <Building2 size={19} />
          </span>
          <div>
            <small>Available supply</small>
            <strong>{properties.length}</strong>
            <p>Visible company listings</p>
          </div>
        </article>
        <article>
          <span className="analysis-icon opportunity">
            <Activity size={19} />
          </span>
          <div>
            <small>High-demand areas</small>
            <strong>
              {rows.filter((row) => row.status === "High demand").length}
            </strong>
            <p>Demand exceeds supply</p>
          </div>
        </article>
      </section>
      <div className="analysis-grid">
        <section className="panel location-analysis">
          <div className="panel-head">
            <div>
              <h2>Demand vs. supply by location</h2>
              <p>Based only on real saved listings and active requirements</p>
            </div>
            <span className="live-chip">
              <i />
              Samples excluded
            </span>
          </div>
          <div className="analysis-table-head">
            <span>Location</span>
            <span>Market volume</span>
            <span>Supply</span>
            <span>Demand</span>
            <span>Signal</span>
          </div>
          {rows.map((row) => (
            <div className="analysis-row" key={row.location}>
              <strong>{row.location}</strong>
              <div className="dual-bars">
                <i
                  className="supply"
                  style={{ width: `${(row.supply / maxVolume) * 100}%` }}
                />
                <i
                  className="demand"
                  style={{ width: `${(row.demand / maxVolume) * 100}%` }}
                />
              </div>
              <b>{row.supply}</b>
              <b>{row.demand}</b>
              <em className={row.status.toLowerCase().replace(" ", "-")}>
                {row.status}
              </em>
            </div>
          ))}
          {!rows.length && (
            <div className="analysis-empty">
              Add listings and client requirements to generate location signals.
            </div>
          )}
          <div className="bar-legend">
            <span>
              <i className="supply" />
              Listings / supply
            </span>
            <span>
              <i className="demand" />
              Client requirements / demand
            </span>
          </div>
        </section>
        <section className="panel category-analysis">
          <div className="panel-head">
            <div>
              <h2>Category balance</h2>
              <p>Where the company has gaps or surplus</p>
            </div>
          </div>
          {categories.map((item) => {
            const total = Math.max(1, item.supply + item.demand);
            return (
              <div className="category-balance" key={item.category}>
                <div>
                  <strong>{item.category}</strong>
                  <span>
                    {item.demand > item.supply
                      ? "Opportunity to source"
                      : item.supply > item.demand
                        ? "More inventory than demand"
                        : "Balanced market"}
                  </span>
                </div>
                <div className="stacked-bar">
                  <i style={{ width: `${(item.supply / total) * 100}%` }} />
                  <b style={{ width: `${(item.demand / total) * 100}%` }} />
                </div>
                <small>
                  <span>{item.supply} supply</span>
                  <span>{item.demand} demand</span>
                </small>
              </div>
            );
          })}
        </section>
      </div>
      <section className="panel signal-panel">
        <div className="panel-head">
          <div>
            <h2>Location opportunity signals</h2>
            <p>Quick guidance for sourcing and client follow-up</p>
          </div>
        </div>
        <div className="signal-grid">
          {rows.slice(0, 6).map((row) => (
            <article key={row.location}>
              <span className={row.status.toLowerCase().replace(" ", "-")}>
                {row.status}
              </span>
              <h3>{row.location}</h3>
              <p>
                {row.status === "High demand"
                  ? `Source more listings: demand exceeds visible supply by ${Math.abs(row.gap)}.`
                  : row.status === "High supply"
                    ? `Prioritize marketing: ${row.supply} listings compete for ${row.demand} active requirement${row.demand === 1 ? "" : "s"}.`
                    : "Supply and active client demand are currently close."}
              </p>
              <small>
                {row.supply} listings · {row.demand} requirements
              </small>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function BackupRestorePanel({
  currentOwner,
  onRestored,
}: {
  currentOwner: string;
  onRestored: () => void;
}) {
  const [password, setPassword] = useState("");
  const [backupFile, setBackupFile] = useState<File | null>(null);
  const [busy, setBusy] = useState<"backup" | "restore" | "source" | "">("");
  const [message, setMessage] = useState("");
  const [transferProgress, setTransferProgress] = useState<{
    label: string;
    loaded: number;
    total: number | null;
  } | null>(null);
  const restoreInput = useRef<HTMLInputElement>(null);
  const formatBytes = (bytes: number) => {
    if (bytes < 1_000_000) return `${(bytes / 1_000).toFixed(1)} KB`;
    return `${(bytes / 1_000_000).toFixed(1)} MB`;
  };
  async function downloadResponse(response: Response, fallbackName: string) {
    const totalHeader = Number(response.headers.get("content-length") || 0);
    const total = totalHeader > 0 ? totalHeader : null;
    const reader = response.body?.getReader();
    if (!reader) return { blob: await response.blob(), filename: fallbackName };
    const chunks: Uint8Array[] = [];
    let loaded = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.byteLength;
      setTransferProgress({ label: "Downloading backup", loaded, total });
    }
    return { blob: new Blob(chunks, { type: "application/zip" }), filename: fallbackName };
  }
  async function downloadBackup() {
    if (!password)
      return setMessage("Enter the Backup & Restore passphrase first.");
    setBusy("backup");
    setTransferProgress({ label: "Preparing backup", loaded: 0, total: null });
    setMessage("Preparing database and uploaded images…");
    try {
      const response = await fetch("/api/backup/export", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
        signal: AbortSignal.timeout(120_000),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(data.error || "Unable to create backup.");
      }
      const disposition = response.headers.get("content-disposition") || "";
      const filename =
        disposition.match(/filename="([^"]+)"/)?.[1] ||
        `CBD-property-marketplace-backup-${new Date().toISOString().slice(0, 10)}.zip`;
      const { blob } = await downloadResponse(response, filename);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 5_000);
      setMessage(
        "Complete backup downloaded. Store this ZIP in a secure company folder.",
      );
      setTransferProgress({
        label: "Download complete",
        loaded: blob.size,
        total: blob.size,
      });
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to create backup.",
      );
    } finally {
      setBusy("");
    }
  }
  async function downloadSourceCode() {
    if (!password)
      return setMessage("Enter the Backup & Restore passphrase first.");
    setBusy("source");
    setTransferProgress({ label: "Preparing source code", loaded: 0, total: null });
    setMessage("Preparing the CBD Property Marketplace source code…");
    try {
      const response = await fetch("/api/source/export", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
        signal: AbortSignal.timeout(120_000),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(data.error || "Unable to download source code.");
      }
      const { blob } = await downloadResponse(
        response,
        "CBD-Property-Marketplace-source-code.zip",
      );
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "CBD-Property-Marketplace-source-code.zip";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 5_000);
      setMessage(
        "Source code downloaded. Use the separate Backup ZIP to transfer live records and photos.",
      );
      setTransferProgress({
        label: "Download complete",
        loaded: blob.size,
        total: blob.size,
      });
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to download source code.",
      );
    } finally {
      setBusy("");
    }
  }
  async function restoreBackup() {
    if (!backupFile || !password)
      return setMessage(
        "Choose a backup ZIP and enter the Backup & Restore passphrase.",
      );
    if (
      !window.confirm(
        "Restore this backup into the current site? Existing matching records are preserved and reused; missing records and images are added.",
      )
    )
      return;
    setBusy("restore");
    setTransferProgress({
      label: "Reading backup ZIP",
      loaded: 0,
      total: backupFile.size,
    });
    setMessage("Opening the backup and checking its contents…");
    try {
      type RestoreRow = Record<string, unknown>;
      type RestoreManifest = {
        format: string;
        version: number;
        profiles: RestoreRow[];
        listings: RestoreRow[];
        listingPhotos: RestoreRow[];
        requirements: RestoreRow[];
        requirementPhotos: RestoreRow[];
      };
      const files = unzipSync(new Uint8Array(await backupFile.arrayBuffer()));
      setTransferProgress({
        label: "Analyzing backup contents",
        loaded: 0,
        total: null,
      });
      const manifestBytes = files["manifest.json"];
      if (!manifestBytes)
        throw new Error("This ZIP does not contain a CBD backup manifest.");
      const manifest = JSON.parse(strFromU8(manifestBytes)) as RestoreManifest;
      for (const key of [
        "profiles",
        "listings",
        "listingPhotos",
        "requirements",
        "requirementPhotos",
      ] as const)
        if (!Array.isArray(manifest[key]))
          throw new Error("The backup manifest is incomplete.");

      async function restoreJson(
        action: string,
        records: RestoreRow[] = [],
        extra: RestoreRow = {},
      ) {
        const response = await fetch("/api/backup/restore", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action, records, password, ...extra }),
          signal: AbortSignal.timeout(45_000),
        });
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
          added?: number;
          reused?: number;
          mappings?: Array<{ oldId: number; newId: number }>;
        };
        if (!response.ok)
          throw new Error(data.error || "Unable to restore backup records.");
        return data;
      }

      await restoreJson("prepare", [], {
        password,
        format: manifest.format,
        version: manifest.version,
      });
      let recordsAdded = 0;
      const listingIds = new Map<number, number>();
      const requirementIds = new Map<number, number>();
      const restoreRecordBatches = async (
        action: "profiles" | "listings" | "requirements",
        records: RestoreRow[],
      ) => {
        for (let offset = 0; offset < records.length; offset += 25) {
          const data = await restoreJson(
            action,
            records.slice(offset, offset + 25),
          );
          recordsAdded += data.added || 0;
          for (const mapping of data.mappings || [])
            (action === "listings" ? listingIds : requirementIds).set(
              mapping.oldId,
              mapping.newId,
            );
        }
      };
      setMessage("Restoring profiles, listings and client requirements…");
      await restoreRecordBatches("profiles", manifest.profiles);
      await restoreRecordBatches("listings", manifest.listings);
      await restoreRecordBatches("requirements", manifest.requirements);

      const photoJobs = [
        ...manifest.listingPhotos.map((photo) => ({
          kind: "listing" as const,
          photo,
          targetId: listingIds.get(Number(photo.listingId)),
        })),
        ...manifest.requirementPhotos.map((photo) => ({
          kind: "requirement" as const,
          photo,
          targetId: requirementIds.get(Number(photo.requirementId)),
        })),
      ];
      let imagesAdded = 0;
      let imagesReused = 0;
      let imagesSkipped = 0;
      let completedPhotoBytes = 0;
      const totalPhotoBytes = photoJobs.reduce((sum, job) => {
        const path = String(job.photo.backupPath || "");
        return sum + (path && files[path] ? files[path].byteLength : 0);
      }, 0);
      const restorePhoto = async (job: (typeof photoJobs)[number]) => {
        const backupPath = String(job.photo.backupPath || "");
        const bytes = backupPath ? files[backupPath] : undefined;
        if (!job.targetId || !bytes) {
          imagesSkipped += 1;
          if (bytes) completedPhotoBytes += bytes.byteLength;
          setTransferProgress({
            label: "Skipping unavailable backup image",
            loaded: completedPhotoBytes,
            total: totalPhotoBytes || null,
          });
          return;
        }
        const byteCopy = new Uint8Array(bytes.byteLength);
        byteCopy.set(bytes);
        const filename = String(job.photo.filename || "restored-image.jpg");
        const original = new File([byteCopy.buffer], filename, {
          type: String(job.photo.mimeType || "image/jpeg"),
        });
        const optimized = original.type.startsWith("video/") ? original : await optimizePhoto(original);
        const form = new FormData();
        form.append("kind", job.kind);
        form.append("password", password);
        form.append("targetId", String(job.targetId));
        form.append("filename", filename);
        form.append("category", String(job.photo.category || "Restored image"));
        form.append("sortOrder", String(Number(job.photo.sortOrder) || 0));
        form.append("isCover", String(Boolean(job.photo.isCover)));
        form.append("photo", optimized, optimized.name);
        const data = await new Promise<{
          added?: boolean;
          reused?: boolean;
          error?: string;
        }>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("POST", "/api/backup/restore");
          xhr.timeout = original.type.startsWith("video/") ? 180_000 : 45_000;
          xhr.upload.onprogress = (event) => {
            const currentFileProgress =
              event.lengthComputable && event.total > 0
                ? bytes.byteLength * (event.loaded / event.total)
                : 0;
            setTransferProgress({
              label: `Restoring backup · ${filename}`,
              loaded: Math.min(
                totalPhotoBytes,
                completedPhotoBytes + currentFileProgress,
              ),
              total: totalPhotoBytes || null,
            });
          };
          xhr.onerror = () => reject(new Error(`Unable to restore ${filename}.`));
          xhr.ontimeout = () => reject(new Error(`${filename} upload timed out.`));
          xhr.onload = () => {
            let payload: { added?: boolean; reused?: boolean; error?: string } = {};
            try { payload = JSON.parse(xhr.responseText || "{}"); } catch {}
            if (xhr.status < 200 || xhr.status >= 300)
              return reject(new Error(payload.error || `Unable to restore ${filename}.`));
            resolve(payload);
          };
          xhr.send(form);
        });
        completedPhotoBytes += bytes.byteLength;
        setTransferProgress({
          label: `Restored ${filename}`,
          loaded: completedPhotoBytes,
          total: totalPhotoBytes || null,
        });
        if (data.reused) imagesReused += 1;
        else imagesAdded += 1;
      };

      setTransferProgress({
        label: "Starting backup upload",
        loaded: 0,
        total: totalPhotoBytes || null,
      });
      for (let index = 0; index < photoJobs.length; index += 1) {
        setMessage(
          `Restoring image ${index + 1} of ${photoJobs.length}…`,
        );
        try {
          await restorePhoto(photoJobs[index]);
        } catch {
          const path = String(photoJobs[index].photo.backupPath || "");
          const bytes = path ? files[path] : undefined;
          if (bytes) completedPhotoBytes += bytes.byteLength;
          imagesSkipped += 1;
          setTransferProgress({
            label: "Continuing after an image could not be restored",
            loaded: Math.min(completedPhotoBytes, totalPhotoBytes),
            total: totalPhotoBytes || null,
          });
        }
      }
      setMessage(
        `Restore completed. ${recordsAdded} records and ${imagesAdded} images were added; ${imagesReused} existing images were reused${imagesSkipped ? `; ${imagesSkipped} images could not be restored` : ""}.`,
      );
      setTransferProgress({
        label: "Restore complete",
        loaded: totalPhotoBytes || backupFile.size,
        total: totalPhotoBytes || backupFile.size,
      });
      window.setTimeout(onRestored, 1_200);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to restore backup.",
      );
    } finally {
      setBusy("");
    }
  }
  return (
    <section className="panel settings-section backup-restore-section">
      <div className="settings-heading">
        <div>
          <h2>Owner-only Backup & Restore</h2>
          <p>
            Complete transfer and disaster-recovery tools for {currentOwner}.
          </p>
        </div>
        <span className="secure-chip">
          <Lock size={13} /> Website owner only
        </span>
      </div>
      <div className="backup-warning">
        <ShieldCheck size={20} />
        <div>
          <strong>The backup contains confidential company data</strong>
          <p>
            It includes profiles, protected password hashes, public and private
            listing details, client requirements, and every stored image. Keep
            it in a restricted company drive.
          </p>
        </div>
      </div>
      <label className="backup-password">
        <span>Backup &amp; Restore passphrase</span>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="off"
          placeholder="Required for every backup and restore"
        />
      </label>
      <div className="backup-actions-grid">
        <article>
          <span className="backup-action-icon">
            <Download size={21} />
          </span>
          <h3>Download complete backup</h3>
          <p>
            Creates one ZIP containing the structured database manifest and all
            listing and requirement images.
          </p>
          <button
            className="btn primary"
            onClick={downloadBackup}
            disabled={Boolean(busy)}
          >
            {busy === "backup" ? (
              <>
                <RefreshCw className="spin" size={16} /> Preparing backup…
              </>
            ) : (
              <>
                <Download size={16} /> Download complete backup
              </>
            )}
          </button>
        </article>
        <article>
          <span className="backup-action-icon restore">
            <Upload size={21} />
          </span>
          <h3>Restore or transfer backup</h3>
          <p>
            Safely merges a CBD backup into this site. Existing identical
            records are reused to prevent duplicates, while images are optimized
            and restored in safe batches.
          </p>
          <input
            ref={restoreInput}
            hidden
            type="file"
            accept=".zip,application/zip"
            onChange={(event) => setBackupFile(event.target.files?.[0] || null)}
          />
          <button
            type="button"
            className="backup-file-picker"
            onClick={() => restoreInput.current?.click()}
          >
            <FileDown size={16} />
            <span>
              <strong>{backupFile?.name || "Choose backup ZIP"}</strong>
              <small>
                {backupFile
                  ? `${(backupFile.size / 1_000_000).toFixed(1)} MB`
                  : "ZIP backup created by this marketplace"}
              </small>
            </span>
          </button>
          <button
            type="button"
            className="btn secondary"
            onClick={restoreBackup}
            disabled={Boolean(busy)}
          >
            {busy === "restore" ? (
              <>
                <RefreshCw className="spin" size={16} /> Restoring…
              </>
            ) : (
              <>
                <Upload size={16} /> Restore backup
              </>
            )}
          </button>
        </article>
        <article className="source-download-card">
          <span className="backup-action-icon">
            <FileDown size={21} />
          </span>
          <h3>Download CBD Property Marketplace source code</h3>
          <p>
            Downloads the complete website source, assets, database schema,
            migrations, and setup guide needed to reproduce this layout in a new
            ChatGPT Business workspace. Live records and photos remain in the
            separate Backup ZIP.
          </p>
          <button
            className="btn primary"
            onClick={downloadSourceCode}
            disabled={Boolean(busy)}
          >
            {busy === "source" ? (
              <>
                <RefreshCw className="spin" size={16} /> Preparing source…
              </>
            ) : (
              <>
                <Download size={16} /> Download source code
              </>
            )}
          </button>
        </article>
      </div>
      {transferProgress && (
        <div className="transfer-progress" role="status" aria-live="polite">
          <div className="transfer-progress-head">
            <strong>{transferProgress.label}</strong>
            <span>
              {transferProgress.total
                ? `${Math.min(100, Math.round((transferProgress.loaded / transferProgress.total) * 100))}% · ${formatBytes(Math.max(0, transferProgress.total - transferProgress.loaded))} remaining`
                : `${formatBytes(transferProgress.loaded)} transferred`}
            </span>
          </div>
          <div className="transfer-progress-track">
            <span
              className={!transferProgress.total ? "indeterminate" : ""}
              style={transferProgress.total ? {
                width: `${Math.min(100, (transferProgress.loaded / transferProgress.total) * 100)}%`,
              } : undefined}
            />
          </div>
          <small>
            {formatBytes(transferProgress.loaded)} transferred
            {transferProgress.total ? ` of ${formatBytes(transferProgress.total)}` : ""}
          </small>
        </div>
      )}
      {message && (
        <p className="backup-message">
          <Database size={15} />
          {message}
        </p>
      )}
    </section>
  );
}

function SettingsPage({
  currentOwner,
  isAdmin,
  onRestored,
}: {
  currentOwner: string;
  isAdmin: boolean;
  onRestored: () => void;
}) {
  const [strictPrivacy, setStrictPrivacy] = useState(true);
  const [section, setSection] = useState<
    "integrations" | "privacy" | "matching" | "template" | "backup"
  >("integrations");
  const [configuring, setConfiguring] = useState<{
    name: string;
    detail: string;
    status: string;
    setup: string;
    guide?: string;
  } | null>(null);
  const integrations = [
    {
      icon: Bot,
      name: "Smart extraction & formatting",
      detail:
        "Built-in field detection, editable review and professional listing templates",
      status: "Connected",
      color: "violet",
      setup:
        "The built-in extractor is active without a separate key. Optional generative translation can be added later with an OpenAI API key.",
    },
    {
      icon: Database,
      name: "Shared property database",
      detail:
        "Profiles, listings, requirements, ownership and privacy across computers",
      status: "Connected",
      color: "blue",
      setup: "Managed database is connected and operating.",
    },
    {
      icon: ImageIcon,
      name: "Cloud object storage",
      detail:
        "Original-ratio photos with owner-only paths for private listings",
      status: "Connected",
      color: "cyan",
      setup: "Managed photo storage is connected and operating.",
    },
    {
      icon: Activity,
      name: "Apify listing import",
      detail:
        "Imports public Facebook, Lamudi and DotProperty listing text and photos from a pasted link",
      status: "Connected",
      color: "orange",
      setup:
        "Your protected Apify token is connected. The importer now chooses the correct official actor automatically for each supported link.",
    },
    {
      icon: FileSpreadsheet,
      name: "Google Sheets",
      detail:
        "Automatic row logging for every saved property listing and client requirement",
      status: "Connected",
      color: "green",
      setup:
        "Your protected Google Apps Script web-app URL is connected. Private owner contacts, commissions and internal notes are excluded from the sheet.",
    },
  ];
  return (
    <div className="page settings-page">
      <PageTitle
        title="Settings"
        description="Manage integrations, privacy and matching preferences."
      />
      <div className="settings-layout">
        <aside className="settings-nav">
          <button
            className={section === "integrations" ? "active" : ""}
            onClick={() => setSection("integrations")}
          >
            <Link2 size={17} />
            Integrations
          </button>
          <button
            className={section === "privacy" ? "active" : ""}
            onClick={() => setSection("privacy")}
          >
            <ShieldCheck size={17} />
            Privacy & access
          </button>
          <button
            className={section === "matching" ? "active" : ""}
            onClick={() => setSection("matching")}
          >
            <SlidersHorizontal size={17} />
            Match scoring
          </button>
          <button
            className={section === "template" ? "active" : ""}
            onClick={() => setSection("template")}
          >
            <MessageSquareText size={17} />
            Listing template
          </button>
          {isAdmin && (
            <button
              className={section === "backup" ? "active" : ""}
              onClick={() => setSection("backup")}
            >
              <Database size={17} />
              Backup & Restore
            </button>
          )}
        </aside>
        <div className="settings-content">
          {section === "integrations" && (
            <section className="panel settings-section">
              <div className="settings-heading">
                <div>
                  <h2>Connected services</h2>
                  <p>
                    Open any service to view its live status or required setup.
                  </p>
                </div>
                <span className="secure-chip">
                  <ShieldCheck size={13} /> Secrets protected
                </span>
              </div>
              <div className="integration-list">
                {integrations.map((integration) => (
                  <Integration
                    key={integration.name}
                    {...integration}
                    onConfigure={() => setConfiguring(integration)}
                  />
                ))}
              </div>
            </section>
          )}
          {section === "privacy" && (
            <section className="panel settings-section">
              <div className="settings-heading">
                <div>
                  <h2>Privacy defaults</h2>
                  <p>Current account owner: {currentOwner}</p>
                </div>
              </div>
              <div className="setting-row">
                <div>
                  <strong>Default new listings to private</strong>
                  <p>Only the owner sees a listing until they unlock it.</p>
                </div>
                <button
                  className={`switch ${strictPrivacy ? "on" : ""}`}
                  onClick={() => setStrictPrivacy(!strictPrivacy)}
                >
                  <i />
                </button>
              </div>
              <div className="setting-row">
                <div>
                  <strong>Separate private details automatically</strong>
                  <p>
                    Contacts, commission and internal notes never enter the
                    shareable copy.
                  </p>
                </div>
                <button className="switch on">
                  <i />
                </button>
              </div>
            </section>
          )}
          {section === "matching" && (
            <section className="panel settings-section">
              <div className="settings-heading">
                <div>
                  <h2>Property-specific match priority</h2>
                  <p>
                    The scoring criteria change automatically with the required
                    property type.
                  </p>
                </div>
                <span className="secure-chip">
                  <Check size={13} /> Applied automatically
                </span>
              </div>
              <div className="weights">
                <Weight
                  label="Residential · exact bedrooms, budget and location"
                  value={100}
                  tone="required"
                />
                <Weight
                  label="Warehouse · size, location, access and operations"
                  value={100}
                  tone="highest"
                />
                <Weight
                  label="Office · size, location, fit-out and room needs"
                  value={100}
                  tone="high"
                />
                <Weight
                  label="Retail/commercial · use, size, floor and frontage"
                  value={90}
                  tone="medium"
                />
              </div>
            </section>
          )}
          {section === "template" && (
            <section className="panel settings-section">
              <div className="settings-heading">
                <div>
                  <h2>Automatic record templates</h2>
                  <p>
                    Raw messages are converted into consistent, shareable CBD
                    formats.
                  </p>
                </div>
              </div>
              <div className="template-setting-preview">
                <article>
                  <span>PROPERTY LISTING</span>
                  <strong>FOR LEASE | PROPERTY TITLE</strong>
                  <p>
                    Building · Location · Floor · Unit Size · Parking
                    <br />
                    Rental Rate · Payment Terms · Property Features
                  </p>
                </article>
                <article>
                  <span>CLIENT REQUIREMENT</span>
                  <strong>DIRECT CLIENT REQUIREMENT</strong>
                  <p>
                    Inquiry · Property Type · Preferred Location · Unit
                    Requirement · Size · Furnishing · Budget
                  </p>
                </article>
              </div>
            </section>
          )}
          {section === "backup" && isAdmin && (
            <BackupRestorePanel
              currentOwner={currentOwner}
              onRestored={onRestored}
            />
          )}
        </div>
      </div>
      {configuring && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setConfiguring(null)}
        >
          <article
            className="integration-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setConfiguring(null)}
            >
              <X size={19} />
            </button>
            <span
              className={`integration-status ${configuring.status === "Connected" ? "connected" : "needed"}`}
            >
              {configuring.status}
            </span>
            <h2>{configuring.name}</h2>
            <p>{configuring.detail}</p>
            {configuring.status === "Connected" ? (
              <div className="integration-ready">
                <Check size={18} />
                <span>
                  <strong>Service is operating</strong>
                  <small>{configuring.setup}</small>
                </span>
              </div>
            ) : (
              <div className="integration-setup">
                <ShieldCheck size={18} />
                <div>
                  <strong>Secure setup required</strong>
                  <p>
                    This connection needs <b>{configuring.setup}</b>.
                    Credentials must be stored as a protected hosted setting and
                    are never saved in the browser.
                  </p>
                  {configuring.guide && <p>{configuring.guide}</p>}
                </div>
              </div>
            )}
            <footer>
              <button
                className="btn secondary"
                onClick={() => setConfiguring(null)}
              >
                Close
              </button>
            </footer>
          </article>
        </div>
      )}
    </div>
  );
}

function Integration({
  icon: Icon,
  name,
  detail,
  status,
  color,
  onConfigure,
}: {
  icon: typeof Bot;
  name: string;
  detail: string;
  status: string;
  color: string;
  onConfigure: () => void;
}) {
  return (
    <div className="integration-row">
      <div className={`integration-icon ${color}`}>
        <Icon size={20} />
      </div>
      <span>
        <strong>{name}</strong>
        <small>{detail}</small>
      </span>
      <em>{status}</em>
      <button className="btn tiny" onClick={onConfigure}>
        {status === "Connected" ? "View status" : "Configure"}{" "}
        <ChevronRight size={14} />
      </button>
    </div>
  );
}

function Weight({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: string;
}) {
  return (
    <div className="weight-row">
      <span>
        <strong>{label}</strong>
        <em className={tone}>{tone === "required" ? "Required" : tone}</em>
      </span>
      <div>
        <i style={{ width: `${value}%` }} />
      </div>
      <b>{value}%</b>
    </div>
  );
}

function hasRecordValue(value?: string | null) {
  return Boolean(value && value.trim() && value.trim() !== "Not provided");
}

function unicodeBold(value: string) {
  return Array.from(value)
    .map((character) => {
      const code = character.codePointAt(0) ?? 0;
      if (code >= 65 && code <= 90)
        return String.fromCodePoint(0x1d5d4 + code - 65);
      if (code >= 97 && code <= 122)
        return String.fromCodePoint(0x1d5ee + code - 97);
      if (code >= 48 && code <= 57)
        return String.fromCodePoint(0x1d7ec + code - 48);
      return character;
    })
    .join("");
}

function rawRecordValue(rawText: string | undefined, ...labels: string[]) {
  if (!rawText) return "Not provided";
  return pickExtracted(extractLabeledValues(rawText).values, ...labels);
}

function descriptionSection(description: string, heading: string) {
  const headings = [
    "Introduction",
    "Property Details",
    "Price and Terms",
    "Features and Amenities",
  ];
  const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const next = headings.filter((item) => item !== heading).join("|");
  return (
    description
      .match(
        new RegExp(`${escaped}\\n([\\s\\S]*?)(?=\\n\\n(?:${next})\\n|$)`, "i"),
      )?.[1]
      ?.trim() || ""
  );
}

function templateItems(value: string) {
  return value
    .split(/\n|\s+[·◆◇♦◈▪■●]\s+|[•◽️]+/u)
    .map((item) => item.replace(/^[-–—\s]+/, "").trim())
    .filter(Boolean);
}

function formatClientRequirement(requirement: Requirement) {
  const inquiry =
    requirement.transaction === "For Sale"
      ? "Sale"
      : requirement.transaction === "For Lease"
        ? "Lease"
        : requirement.transaction || "Not provided";
  const lines = [
    unicodeBold("DIRECT CLIENT REQUIREMENT"),
    "",
    `🔹 Inquiry: ${inquiry}`,
    `🔹 Property Type: ${requirement.type || "Not provided"}`,
    `🔹 Preferred Location: ${requirement.location || "Not provided"}`,
    `🔹 Size Requirement: ${requirement.size || "Not provided"}`,
  ];
  for (const item of requirementSpecificItems(requirement))
    lines.push(`🔹 ${item.label}: ${item.value}`);
  lines.push(`🔹 Budget: ${requirement.budget || "Not provided"}`);
  if (hasRecordValue(requirement.move))
    lines.push(`🔹 Target Move-in: ${requirement.move}`);
  if (hasRecordValue(requirement.leaseDuration))
    lines.push(`🔹 Lease Duration: ${requirement.leaseDuration}`);
  if (hasRecordValue(requirement.notes))
    lines.push(`🔹 Notes: ${requirement.notes}`);
  return lines.join("\n");
}

function formatPropertyDetails(property: Property) {
  const kind = requirementKind(property.category, property.type);
  const strippedTitle = property.title
    .replace(/^\s*(?:for\s+(?:lease|sale))\s*[|–—-]\s*/i, "")
    .trim();
  const building = detectProjectName(property);
  const floor = rawRecordValue(
    property.rawText,
    "floor",
    "floor level",
    "unit",
    "unit no",
    "unit number",
  );
  const dues = rawRecordValue(
    property.rawText,
    "association dues",
    "dues",
    "cusa",
  );
  const rawTerms = rawRecordValue(
    property.rawText,
    "payment terms",
    "lease terms",
    "lease term",
    "terms",
    "contract term",
  );
  const descriptionTerms = descriptionSection(
    property.description,
    "Price and Terms",
  )
    .split("\n")
    .filter((line) => line.trim() && line.trim() !== property.priceLabel)
    .join("\n");
  const terms = hasRecordValue(rawTerms) ? rawTerms : descriptionTerms;
  const rawFeatures = rawRecordValue(
    property.rawText,
    "property features",
    "features",
    "property details",
    "amenities",
  );
  const descriptionFeatures = descriptionSection(
    property.description,
    "Features and Amenities",
  );
  const features = templateItems(
    hasRecordValue(rawFeatures) ? rawFeatures : descriptionFeatures,
  );
  const standardFeatures = [
    kind === "residential" && property.beds !== undefined
      ? `${property.beds} Bedroom${property.beds === 1 ? "" : "s"}`
      : "",
    kind === "residential" && property.baths !== undefined
      ? `${property.baths} Toilet & Bath${property.baths === 1 ? "" : "s"}`
      : "",
    property.intendedUse ? `Intended use: ${property.intendedUse}` : "",
    kind === "warehouse" && property.ceilingHeight != null
      ? `${property.ceilingHeight} m clear height`
      : "",
    kind === "warehouse" && property.truckAccess
      ? `Truck access: ${property.truckAccess}`
      : "",
    kind === "warehouse" && property.loadingBays != null
      ? `${property.loadingBays} loading bay${property.loadingBays === 1 ? "" : "s"}`
      : "",
    kind === "warehouse" && property.powerRequirement
      ? `Power: ${property.powerRequirement}`
      : "",
    kind === "warehouse" && property.officeComponent
      ? `Office component: ${property.officeComponent}`
      : "",
    kind === "warehouse" && property.floodFree != null
      ? `Flood-free: ${property.floodFree ? "Yes" : "No"}`
      : "",
    kind === "office" && property.workstations != null
      ? `${property.workstations} workstations / seats`
      : "",
    kind === "office" && property.privateRooms != null
      ? `${property.privateRooms} private rooms`
      : "",
    kind === "office" && property.meetingRooms != null
      ? `${property.meetingRooms} meeting rooms`
      : "",
    kind === "office" && property.operatingHours
      ? `Operating hours: ${property.operatingHours}`
      : "",
    kind === "office" && property.backupPower
      ? `Backup power: ${property.backupPower}`
      : "",
    kind === "commercial" && property.frontage
      ? `Frontage: ${property.frontage}`
      : "",
    kind === "commercial" && property.floorLevel
      ? `Floor level: ${property.floorLevel}`
      : "",
    kind === "commercial" && property.foodUseAllowed != null
      ? `Food / F&B use: ${property.foodUseAllowed ? "Allowed" : "Not allowed"}`
      : "",
    hasRecordValue(property.furnishing) ? property.furnishing : "",
    hasRecordValue(property.availability) ? property.availability : "",
  ].filter(Boolean);
  const allFeatures = Array.from(new Set([...standardFeatures, ...features]));
  const transactionTitle =
    listingTransactionLabel(property).toUpperCase();
  const lines = [
    unicodeBold(`${transactionTitle} | ${strippedTitle}`.toUpperCase()),
    `🔹 ${unicodeBold("Building")}: ${building || "Not provided"}`,
    `🔹 ${unicodeBold("Location")}: ${property.location || "Not provided"}`,
  ];
  if (hasRecordValue(floor)) lines.push(`🔹 ${unicodeBold("Floor")}: ${floor}`);
  lines.push(
    `🔹 ${unicodeBold("Unit Size")}: ${property.area ? `${property.area.toLocaleString()} sqm` : "Not provided"}`,
  );
  lines.push(
    `🔹 ${unicodeBold("Parking")}: ${property.parking ? `${property.parking} Parking Slot${property.parking === 1 ? "" : "s"}` : "Not provided"}`,
  );
  lines.push(
    "",
    `🔹 ${unicodeBold(property.transaction === "For Sale" ? "Selling Price" : "Rental Rate")}:`,
    `◽️ ${formatPropertyPrice(property)}`,
  );
  if (hasRecordValue(dues)) lines.push(`◽️ ${dues}`);
  if (hasRecordValue(terms))
    lines.push(
      "",
      `🔹 ${unicodeBold("Payment Terms")}:`,
      ...templateItems(terms).map((item) => `◽️ ${item}`),
    );
  if (allFeatures.length)
    lines.push(
      "",
      `🔹 ${unicodeBold("Property Features")}:`,
      ...allFeatures.map((item) => `◽️ ${item}`),
    );
  return lines.join("\n");
}

function PhotoManager({
  endpoint,
  recordKey,
  recordId,
  categories,
  defaultCategory,
  onCoverChange,
}: {
  endpoint: string;
  recordKey: "listingId" | "requirementId";
  recordId: number;
  categories: string[];
  defaultCategory: string;
  onCoverChange: (url: string) => void;
}) {
  const [photos, setPhotos] = useState<ManagedPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function loadPhotos(updateCover = false) {
    const response = await fetch(`${endpoint}?${recordKey}=${recordId}`);
    const data = (await response.json().catch(() => ({}))) as {
      photos?: ManagedPhoto[];
      error?: string;
    };
    if (!response.ok) throw new Error(data.error || "Unable to load images.");
    const next = data.photos ?? [];
    setPhotos(next);
    if (updateCover)
      onCoverChange(
        next.find((photo) => photo.isCover)?.url || next[0]?.url || "",
      );
    return next;
  }

  useEffect(() => {
    fetch(`${endpoint}?${recordKey}=${recordId}`)
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as {
          photos?: ManagedPhoto[];
          error?: string;
        };
        if (!response.ok)
          throw new Error(data.error || "Unable to load images.");
        return data.photos ?? [];
      })
      .then((next) => setPhotos(next))
      .catch((error) =>
        setMessage(
          error instanceof Error ? error.message : "Unable to load images.",
        ),
      )
      .finally(() => setLoading(false));
  }, []);

  async function addImages(files: FileList | File[]) {
    const images = Array.from(files).filter((file) =>
      file.type.startsWith("image/"),
    );
    if (!images.length) return setMessage("No image was found.");
    setBusy(true);
    setMessage("");
    let uploaded = 0;
    for (const [index, file] of images.entries()) {
      try {
        const optimized = await optimizePhoto(file);
        const form = new FormData();
        form.append(recordKey, String(recordId));
        form.append("sortOrder", String(photos.length + index));
        form.append("isCover", String(photos.length === 0 && index === 0));
        form.append("category", defaultCategory);
        form.append("photo", optimized, optimized.name);
        const response = await fetch(endpoint, {
          method: "POST",
          body: form,
          signal: AbortSignal.timeout(30_000),
        });
        if (!response.ok) {
          const data = (await response.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new Error(data.error || "Image upload failed.");
        }
        uploaded += 1;
      } catch (error) {
        setMessage(
          error instanceof Error
            ? error.message
            : "One or more images could not be uploaded.",
        );
      }
    }
    try {
      await loadPhotos(true);
      if (uploaded === images.length)
        setMessage(`${uploaded} image${uploaded === 1 ? "" : "s"} added.`);
    } finally {
      setBusy(false);
    }
  }

  function handlePaste(event: React.ClipboardEvent<HTMLDivElement>) {
    const files = Array.from(event.clipboardData.items)
      .filter((item) => item.kind === "file" && item.type.startsWith("image/"))
      .map((item) => item.getAsFile())
      .filter((file): file is File => Boolean(file));
    if (!files.length) return;
    event.preventDefault();
    void addImages(files);
  }

  async function pasteImages() {
    try {
      const files = await readCopiedImageFiles();
      if (!files.length) return setMessage("No copied image was found.");
      await addImages(files);
    } catch {
      setMessage(
        "Clipboard access was blocked. Copy an image, click this image area, then press Ctrl+V or Cmd+V.",
      );
    }
  }

  async function setCover(photo: ManagedPhoto) {
    setBusy(true);
    const response = await fetch(endpoint, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: photo.id, isCover: true }),
    });
    if (response.ok) {
      await loadPhotos(true);
      setMessage("Cover image updated.");
    } else setMessage("Unable to change the cover image.");
    setBusy(false);
  }

  async function updateCategory(photo: ManagedPhoto, category: string) {
    setPhotos((items) =>
      items.map((item) =>
        item.id === photo.id ? { ...item, category } : item,
      ),
    );
    const response = await fetch(endpoint, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: photo.id, category }),
    });
    if (!response.ok) setMessage("Unable to update the image category.");
  }

  async function deletePhoto(photo: ManagedPhoto) {
    if (!window.confirm("Delete this image? This cannot be undone.")) return;
    setBusy(true);
    const response = await fetch(endpoint, {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: photo.id }),
    });
    if (response.ok) {
      await loadPhotos(true);
      setMessage("Image deleted.");
    } else setMessage("Unable to delete this image.");
    setBusy(false);
  }

  return (
    <div className="edit-photo-manager" tabIndex={0} onPaste={handlePaste}>
      <div className="edit-photo-toolbar">
        <div>
          <strong>Images</strong>
          <small>
            Add, paste, categorize, delete, or select a new cover. Large
            images—including 20 MB originals—are automatically optimized before
            upload.
          </small>
        </div>
        <div>
          <button
            className="btn secondary"
            type="button"
            onClick={pasteImages}
            disabled={busy}
          >
            <Clipboard size={15} /> Paste images
          </button>
          <button
            className="btn secondary"
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
          >
            <Plus size={15} /> Add images
          </button>
        </div>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          if (event.target.files) void addImages(event.target.files);
          event.target.value = "";
        }}
      />
      {loading ? (
        <div className="edit-photo-empty">
          <RefreshCw className="spin" size={19} /> Loading images…
        </div>
      ) : photos.length ? (
        <div className="edit-photo-grid">
          {photos.map((photo) => (
            <article className={photo.isCover ? "cover" : ""} key={photo.id}>
              <img src={photo.url} alt={photo.filename} />
              <div className="edit-photo-actions">
                {photo.isCover ? (
                  <span>
                    <Star size={12} fill="currentColor" /> Cover
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCover(photo)}
                    disabled={busy}
                  >
                    <Star size={13} /> Set cover
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => deletePhoto(photo)}
                  disabled={busy}
                  title="Delete image"
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <select
                value={photo.category}
                onChange={(event) => updateCategory(photo, event.target.value)}
              >
                {Array.from(new Set([photo.category, ...categories])).map(
                  (category) => (
                    <option key={category}>{category}</option>
                  ),
                )}
              </select>
            </article>
          ))}
        </div>
      ) : (
        <button
          type="button"
          className="edit-photo-empty paste-zone"
          onClick={pasteImages}
        >
          <Clipboard size={21} />
          <strong>No images yet</strong>
          <span>
            Paste copied images here, press Ctrl+V / Cmd+V, or use Add images.
          </span>
        </button>
      )}
      {message && <p className="edit-photo-message">{message}</p>}
    </div>
  );
}

type ListingEditState = {
  projectName: string;
  title: string;
  transaction: string;
  category: string;
  type: string;
  location: string;
  area: string;
  price: string;
  priceLabel: string;
  beds: string;
  baths: string;
  parking: string;
  furnishing: string;
  intendedUse: string;
  ceilingHeight: string;
  truckAccess: string;
  loadingBays: string;
  powerRequirement: string;
  officeComponent: string;
  floodFree: string;
  workstations: string;
  privateRooms: string;
  meetingRooms: string;
  operatingHours: string;
  backupPower: string;
  frontage: string;
  floorLevel: string;
  foodUseAllowed: string;
  availability: string;
  relationship: string;
  manager: string;
  description: string;
  rawText: string;
  management: boolean;
  ownerContact: string;
  ownerContactPrivate: boolean;
  commissionInfo: string;
  commissionInfoPrivate: boolean;
  internalNotes: string;
  internalNotesPrivate: boolean;
};

function EditListingModal({
  property,
  managerOptions,
  onClose,
  onSaved,
  onCoverChange,
}: {
  property: Property;
  managerOptions: string[];
  onClose: () => void;
  onSaved: (property: Property) => void;
  onCoverChange: (url: string) => void;
}) {
  const [tab, setTab] = useState<"details" | "private" | "photos">("details");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [values, setValues] = useState<ListingEditState>({
    projectName: property.projectName || "",
    title: property.title,
    transaction: property.transaction,
    category: property.category,
    type: property.type,
    location: property.location,
    area: property.area ? String(property.area) : "",
    price: property.price ? String(property.price) : "",
    priceLabel: property.priceLabel,
    beds: property.beds === undefined ? "" : String(property.beds),
    baths: property.baths === undefined ? "" : String(property.baths),
    parking: String(property.parking || 0),
    furnishing: property.furnishing,
    intendedUse: property.intendedUse || "",
    ceilingHeight:
      property.ceilingHeight == null ? "" : String(property.ceilingHeight),
    truckAccess: property.truckAccess || "",
    loadingBays:
      property.loadingBays == null ? "" : String(property.loadingBays),
    powerRequirement: property.powerRequirement || "",
    officeComponent: property.officeComponent || "",
    floodFree: property.floodFree == null ? "" : String(property.floodFree),
    workstations:
      property.workstations == null ? "" : String(property.workstations),
    privateRooms:
      property.privateRooms == null ? "" : String(property.privateRooms),
    meetingRooms:
      property.meetingRooms == null ? "" : String(property.meetingRooms),
    operatingHours: property.operatingHours || "",
    backupPower: property.backupPower || "",
    frontage: property.frontage || "",
    floorLevel: property.floorLevel || "",
    foodUseAllowed:
      property.foodUseAllowed == null ? "" : String(property.foodUseAllowed),
    availability: property.availability,
    relationship: property.relationship || "Direct to Owner",
    manager: property.manager || property.owner,
    description: property.description,
    rawText: property.rawText || "",
    management: Boolean(property.management),
    ownerContact: property.ownerContact || "",
    ownerContactPrivate: property.ownerContactPrivate !== false,
    commissionInfo: property.commissionInfo || "",
    commissionInfoPrivate: property.commissionInfoPrivate !== false,
    internalNotes: property.internalNotes || "",
    internalNotesPrivate: property.internalNotesPrivate !== false,
  });
  const update = <K extends keyof ListingEditState>(
    key: K,
    value: ListingEditState[K],
  ) => setValues((current) => ({ ...current, ...(key==='price'||key==='priceLabel'?editedPrice(current,key,String(value)):{[key]:value}) }));
  const changePropertySelection = (category: string, type: string) =>
    setValues((current) => {
      const kind = requirementKind(category, type);
      return {
        ...current,
        category,
        type,
        beds: kind === "residential" ? current.beds : "",
        baths: kind === "residential" ? current.baths : "",
      };
    });
  const listingKind = requirementKind(values.category, values.type);

  async function save() {
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/listings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: property.id,
          action: "edit",
          changes: values,
        }),
        signal: AbortSignal.timeout(15_000),
      });
      const data = (await response.json().catch(() => ({}))) as {
        listing?: Property;
        error?: string;
      };
      if (!response.ok || !data.listing)
        return setError(data.error || "Unable to save listing changes.");
      onSaved(data.listing);
    } catch {
      setError("Unable to save listing changes. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <article
        className="detail-modal edit-record-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="modal-close" onClick={onClose}>
          <X size={19} />
        </button>
        <header className="edit-record-head">
          <div>
            <span className="eyebrow">LISTING EDITOR</span>
            <h2>Edit property listing</h2>
            <p>
              Update the marketplace record, private details, and property
              photos.
            </p>
          </div>
        </header>
        <div className="edit-record-tabs">
          <button
            className={tab === "details" ? "active" : ""}
            onClick={() => setTab("details")}
          >
            <Pencil size={15} /> Listing details
          </button>
          <button
            className={tab === "private" ? "active" : ""}
            disabled={property.canEditPrivate === false}
            title={property.canEditPrivate === false ? "Private details remain controlled by the original uploader" : undefined}
            onClick={() => setTab("private")}
          >
            <Lock size={15} /> Private details
          </button>
          <button
            className={tab === "photos" ? "active" : ""}
            onClick={() => setTab("photos")}
          >
            <ImageIcon size={15} /> Pictures & videos
          </button>
        </div>
        <div className="edit-record-body">
          {tab === "details" && (
            <>
              <div className="edit-form-grid">
                <label className="wide">
                  <span>Listing title</span>
                  <input
                    value={values.title}
                    onChange={(event) => update("title", event.target.value)}
                  />
                </label>
                <label>
                  <span>Transaction</span>
                  <select
                    value={values.transaction}
                    onChange={(event) =>
                      update("transaction", event.target.value)
                    }
                  >
                    <option>For Lease</option>
                    <option>For Sale</option>
                  </select>
                </label>
                <label>
                  <span>Category</span>
                  <select
                    value={values.category}
                    onChange={(event) => {
                      const category = event.target.value;
                      changePropertySelection(
                        category,
                        requirementTypeOptions(category)[0] || "Not provided",
                      );
                    }}
                  >
                    {propertyCategories.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Property type</span>
                  <RequirementTypeSelect
                    category={values.category}
                    value={values.type}
                    onChange={(value) =>
                      changePropertySelection(values.category, value)
                    }
                  />
                </label>
                <label>
                  <span>Location</span>
                  <input
                    value={values.location}
                    onChange={(event) => update("location", event.target.value)}
                  />
                </label>
                <label>
                  <span>Floor / lot area (sqm)</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={values.area}
                    onChange={(event) => update("area", event.target.value)}
                  />
                </label>
                <label>
                  <span>Price / rental display</span>
                  <input
                    value={values.priceLabel}
                    onChange={(event) =>
                      update("priceLabel", event.target.value)
                    }
                  />
                </label>
                <label>
                  <span>Numeric price for filtering</span>
                  <input
                    type="number"
                    min="0"
                    value={values.price}
                    onChange={(event) => update("price", event.target.value)}
                  />
                </label>
                {listingKind === "residential" && (
                  <label>
                    <span>Bedrooms</span>
                    <input
                      type="number"
                      min="0"
                      value={values.beds}
                      onChange={(event) => update("beds", event.target.value)}
                    />
                  </label>
                )}
                {listingKind === "residential" && (
                  <label>
                    <span>Toilet & baths</span>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={values.baths}
                      onChange={(event) => update("baths", event.target.value)}
                    />
                  </label>
                )}
                <label>
                  <span>Parking slots</span>
                  <input
                    type="number"
                    min="0"
                    value={values.parking}
                    onChange={(event) => update("parking", event.target.value)}
                  />
                </label>
                <label>
                  <span>
                    {listingKind === "residential"
                      ? "Furnishing"
                      : listingKind === "warehouse"
                        ? "Warehouse condition"
                        : listingKind === "office"
                          ? "Fit-out condition"
                          : values.category === "Building"
                            ? "Building condition"
                            : values.category === "Lot Only"
                              ? "Site condition"
                              : values.category === "Island"
                                ? "Development status"
                                : values.category === "Resort"
                                  ? "Resort condition"
                                  : "Handover condition"}
                  </span>
                  <input
                    value={values.furnishing}
                    onChange={(event) =>
                      update("furnishing", event.target.value)
                    }
                  />
                </label>
                {listingKind !== "residential" && (
                  <label>
                    <span>Intended use</span>
                    <input
                      value={values.intendedUse}
                      onChange={(event) =>
                        update("intendedUse", event.target.value)
                      }
                    />
                  </label>
                )}
                {listingKind === "warehouse" && (
                  <>
                    <label>
                      <span>Clear height (meters)</span>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        value={values.ceilingHeight}
                        onChange={(event) =>
                          update("ceilingHeight", event.target.value)
                        }
                      />
                    </label>
                    <label>
                      <span>Truck access</span>
                      <input
                        value={values.truckAccess}
                        onChange={(event) =>
                          update("truckAccess", event.target.value)
                        }
                        placeholder="e.g. 40-footer access"
                      />
                    </label>
                    <label>
                      <span>Loading bays</span>
                      <input
                        type="number"
                        min="0"
                        value={values.loadingBays}
                        onChange={(event) =>
                          update("loadingBays", event.target.value)
                        }
                      />
                    </label>
                    <label>
                      <span>Power supply</span>
                      <input
                        value={values.powerRequirement}
                        onChange={(event) =>
                          update("powerRequirement", event.target.value)
                        }
                        placeholder="e.g. 3-phase power"
                      />
                    </label>
                    <label>
                      <span>Office component</span>
                      <input
                        value={values.officeComponent}
                        onChange={(event) =>
                          update("officeComponent", event.target.value)
                        }
                      />
                    </label>
                    <label>
                      <span>Flood-free</span>
                      <select
                        value={values.floodFree}
                        onChange={(event) =>
                          update("floodFree", event.target.value)
                        }
                      >
                        <option value="">Not confirmed</option>
                        <option value="true">Yes</option>
                        <option value="false">No</option>
                      </select>
                    </label>
                  </>
                )}
                {listingKind === "office" && (
                  <>
                    <label>
                      <span>Workstations / seats</span>
                      <input
                        type="number"
                        min="0"
                        value={values.workstations}
                        onChange={(event) =>
                          update("workstations", event.target.value)
                        }
                      />
                    </label>
                    <label>
                      <span>Private rooms</span>
                      <input
                        type="number"
                        min="0"
                        value={values.privateRooms}
                        onChange={(event) =>
                          update("privateRooms", event.target.value)
                        }
                      />
                    </label>
                    <label>
                      <span>Meeting rooms</span>
                      <input
                        type="number"
                        min="0"
                        value={values.meetingRooms}
                        onChange={(event) =>
                          update("meetingRooms", event.target.value)
                        }
                      />
                    </label>
                    <label>
                      <span>Operating hours</span>
                      <input
                        value={values.operatingHours}
                        onChange={(event) =>
                          update("operatingHours", event.target.value)
                        }
                        placeholder="e.g. 24/7 access"
                      />
                    </label>
                    <label>
                      <span>Backup power</span>
                      <input
                        value={values.backupPower}
                        onChange={(event) =>
                          update("backupPower", event.target.value)
                        }
                      />
                    </label>
                  </>
                )}
                {listingKind === "commercial" && (
                  <>
                    <label>
                      <span>
                        {values.category === "Island"
                          ? "Beach / shoreline frontage"
                          : values.category === "Resort"
                            ? "Beach / road frontage"
                            : "Road frontage"}
                      </span>
                      <input
                        value={values.frontage}
                        onChange={(event) =>
                          update("frontage", event.target.value)
                        }
                      />
                    </label>
                    <label>
                      <span>
                        {values.category === "Building"
                          ? "Floors / storeys"
                          : values.category === "Lot Only" ||
                              values.category === "Island"
                            ? "Terrain / topography"
                            : values.category === "Resort"
                              ? "Operating status"
                              : "Floor level"}
                      </span>
                      <input
                        value={values.floorLevel}
                        onChange={(event) =>
                          update("floorLevel", event.target.value)
                        }
                      />
                    </label>
                    {(values.category === "Building" ||
                      values.category === "Lot Only") && (
                      <label>
                        <span>Flood-free</span>
                        <select
                          value={values.floodFree}
                          onChange={(event) =>
                            update("floodFree", event.target.value)
                          }
                        >
                          <option value="">Not confirmed</option>
                          <option value="true">Yes</option>
                          <option value="false">No</option>
                        </select>
                      </label>
                    )}
                    {(values.category === "Building" ||
                      values.category === "Resort") && (
                      <label>
                        <span>Backup power</span>
                        <input
                          value={values.backupPower}
                          onChange={(event) =>
                            update("backupPower", event.target.value)
                          }
                        />
                      </label>
                    )}
                    {values.category === "Commercial" && (
                      <label>
                        <span>Food / F&amp;B use allowed</span>
                        <select
                          value={values.foodUseAllowed}
                          onChange={(event) =>
                            update("foodUseAllowed", event.target.value)
                          }
                        >
                          <option value="">Not confirmed</option>
                          <option value="true">Yes</option>
                          <option value="false">No</option>
                        </select>
                      </label>
                    )}
                  </>
                )}
                <label>
                  <span>Availability</span>
                  <input
                    value={values.availability}
                    onChange={(event) =>
                      update("availability", event.target.value)
                    }
                  />
                </label>
                <label>
                  <span>Listing relationship</span>
                  <select
                    value={values.relationship}
                    onChange={(event) =>
                      update("relationship", event.target.value)
                    }
                  >
                    <option>Exclusive Listing</option>
                    <option>Direct to Owner</option>
                    <option>Open Listing</option>
                    <option>Indirect Listing</option>
                    <option>Co-broker Listing</option>
                  </select>
                </label>
                <label><span>Project / village / building</span><input value={values.projectName} maxLength={120} placeholder={detectProjectName(property)} onChange={(event) => update("projectName", event.target.value)} /></label>
                <label>
                  <span>Listing manager</span>
                  <ManagerInput value={values.manager} onChange={(name) => update("manager", name)} options={managerOptions} />
                </label>
                <label className="wide toggle-label">
                  <span>
                    <strong>Management listing</strong>
                    <small>Show the management tag on this listing.</small>
                  </span>
                  <button
                    type="button"
                    className={`switch ${values.management ? "on" : ""}`}
                    onClick={() => update("management", !values.management)}
                  >
                    <i />
                  </button>
                </label>
                <label className="wide">
                  <span>Professional description</span>
                  <textarea
                    value={values.description}
                    onChange={(event) =>
                      update("description", event.target.value)
                    }
                  />
                </label>
                <label className="wide">
                  <span>Original raw details</span>
                  <textarea
                    value={values.rawText}
                    onChange={(event) => update("rawText", event.target.value)}
                  />
                </label>
              </div>
            </>
          )}
          {tab === "private" && (
            <div className="edit-private-fields">
              <div className="privacy-header">
                <Lock size={18} />
                <span>
                  <strong>Owner-controlled private details</strong>
                  <small>
                    Each field can remain owner-only or be shared with
                    authorized profiles.
                  </small>
                </span>
              </div>
              <SensitiveField
                label="Owner / contact information"
                value={values.ownerContact}
                placeholder="Owner name, mobile number, email, WeChat or contact instructions"
                isPrivate={values.ownerContactPrivate}
                onValue={(value) => update("ownerContact", value)}
                onPrivacy={(value) => update("ownerContactPrivate", value)}
              />
              <SensitiveField
                label="Commission information"
                value={values.commissionInfo}
                placeholder="Commission rate, release terms or co-broker details"
                isPrivate={values.commissionInfoPrivate}
                onValue={(value) => update("commissionInfo", value)}
                onPrivacy={(value) => update("commissionInfoPrivate", value)}
              />
              <SensitiveField
                label="Internal notes"
                value={values.internalNotes}
                placeholder="Access instructions, follow-up notes or owner preferences"
                isPrivate={values.internalNotesPrivate}
                onValue={(value) => update("internalNotes", value)}
                onPrivacy={(value) => update("internalNotesPrivate", value)}
              />
            </div>
          )}
          {tab === "photos" && (
            <><PhotoManager
              endpoint="/api/photos"
              recordKey="listingId"
              recordId={property.id}
              categories={[
                "AI suggestion",
                "Exterior",
                "Living / workspace",
                "Bedroom",
                "Kitchen",
                "Bathroom",
                "Amenity",
                "Floor plan",
              ]}
              defaultCategory="AI suggestion"
              onCoverChange={onCoverChange}
            /><ListingVideos listingId={property.id} editable onCoverChange={onCoverChange}/></>
          )}
          {error && (
            <p className="edit-record-error">
              <AlertCircle size={14} />
              {error}
            </p>
          )}
        </div>
        <footer>
          <span>
            Picture changes save immediately. Field changes save when you click
            Save changes.
          </span>
          <button className="btn secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" disabled={saving} onClick={save}>
            {saving ? (
              <>
                <RefreshCw className="spin" size={16} /> Saving…
              </>
            ) : (
              <>
                <Check size={16} /> Save changes
              </>
            )}
          </button>
        </footer>
      </article>
    </div>
  );
}

type RequirementEditState = RequirementDraft & {
  need: string;
  rawText: string;
  hot: boolean;
  management: boolean;
  clientStatus: string;
  clientContact: string;
  clientContactPrivate: boolean;
  internalNotes: string;
  internalNotesPrivate: boolean;
};

function EditRequirementModal({
  locationOptions,
  projectOptions,
  requirement,
  onClose,
  onSaved,
  onCoverChange,
}: {
  locationOptions: string[];
  projectOptions: string[];
  requirement: Requirement;
  onClose: () => void;
  onSaved: (requirement: Requirement) => void;
  onCoverChange: (url: string) => void;
}) {
  const [tab, setTab] = useState<"details" | "private" | "photos">("details");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [values, setValues] = useState<RequirementEditState>({
    client: requirement.client,
    need: requirement.need,
    transaction: requirement.transaction || "For Lease",
    category: requirement.category || "Commercial",
    type: requirement.type || "Not provided",
    location: requirement.location,
    unitRequirement: requirement.unitRequirement || "Not provided",
    size: requirement.size || "Not provided",
    furnishing: requirement.furnishing || "Not provided",
    budget: requirement.budget,
    move: requirement.move,
    leaseDuration: requirement.leaseDuration || "Not provided",
    notes: requirement.notes || "Not provided",
    rawText: requirement.rawText || "",
    minArea: requirement.minArea ?? null,
    maxArea: requirement.maxArea ?? null,
    maxBudget: requirement.maxBudget ?? null,
    bedrooms: bedroomRange(requirement).min,
    bedroomsMax: bedroomRange(requirement).max,
    preferredProjects: requirement.preferredProjects ?? extractRequirementPreferences(requirement.rawText || "").preferredProjects,
    bathrooms: requirement.bathrooms ?? null,
    parkingSpaces: requirement.parkingSpaces ?? null,
    intendedUse: requirement.intendedUse || "",
    ceilingHeight: requirement.ceilingHeight ?? null,
    truckAccess: requirement.truckAccess || "",
    loadingBays: requirement.loadingBays ?? null,
    powerRequirement: requirement.powerRequirement || "",
    officeComponent: requirement.officeComponent || "",
    floodFree: requirement.floodFree ?? null,
    workstations: requirement.workstations ?? null,
    privateRooms: requirement.privateRooms ?? null,
    meetingRooms: requirement.meetingRooms ?? null,
    operatingHours: requirement.operatingHours || "",
    backupPower: requirement.backupPower || "",
    frontage: requirement.frontage || "",
    floorLevel: requirement.floorLevel || "",
    foodUseAllowed: requirement.foodUseAllowed ?? null,
    hot: Boolean(requirement.hot),
    management: Boolean(requirement.management),
    clientStatus: requirement.clientStatus || "New Client",
    clientContact: requirement.clientContact || "",
    clientContactPrivate: requirement.clientContactPrivate !== false,
    internalNotes: requirement.internalNotes || "",
    internalNotesPrivate: requirement.internalNotesPrivate !== false,
  });
  const update = <K extends keyof RequirementEditState>(
    key: K,
    value: RequirementEditState[K],
  ) =>
    setValues((current) => {
      if (key === "category") {
        const category = String(value);
        const type = requirementTypeOptions(category)[0] || "Not provided";
        const residential = requirementKind(category, type) === "residential";
        return {
          ...current,
          category,
          type,
          bedrooms: residential ? current.bedrooms : null,
                bedroomsMax: residential ? current.bedroomsMax : null,
          bathrooms: residential ? current.bathrooms : null,
          unitRequirement: residential
            ? current.unitRequirement
            : "Not provided",
        };
      }
      if (key === "type") {
        const residential =
          requirementKind(current.category, String(value)) === "residential";
        return {
          ...current,
          type: String(value),
          bedrooms: residential ? current.bedrooms : null,
                bedroomsMax: residential ? current.bedroomsMax : null,
          bathrooms: residential ? current.bathrooms : null,
          unitRequirement: residential
            ? current.unitRequirement
            : "Not provided",
        };
      }
      return {
        ...current,
        [key]: value,
        ...(key === "bedrooms" || key === "bedroomsMax" ? changedBedroomRange(current,key,value) : {}),
      };
    });
  async function save() {
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/requirements", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: requirement.id,
          action: "edit",
          changes: values,
        }),
        signal: AbortSignal.timeout(15_000),
      });
      const data = (await response.json().catch(() => ({}))) as {
        requirement?: Requirement;
        error?: string;
      };
      if (!response.ok || !data.requirement)
        return setError(data.error || "Unable to save requirement changes.");
      onSaved(data.requirement);
    } catch {
      setError("Unable to save requirement changes. Please try again.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <article
        className="detail-modal edit-record-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="modal-close" onClick={onClose}>
          <X size={19} />
        </button>
        <header className="edit-record-head">
          <div>
            <span className="eyebrow">OWNER-ONLY EDITOR</span>
            <h2>Edit client requirement</h2>
            <p>
              Revise the organized request, confidential client notes, and
              reference images.
            </p>
          </div>
        </header>
        <div className="edit-record-tabs">
          <button
            className={tab === "details" ? "active" : ""}
            onClick={() => setTab("details")}
          >
            <Pencil size={15} /> Requirement details
          </button>
          <button
            className={tab === "private" ? "active" : ""}
            onClick={() => setTab("private")}
          >
            <Lock size={15} /> Private details
          </button>
          <button
            className={tab === "photos" ? "active" : ""}
            onClick={() => setTab("photos")}
          >
            <ImageIcon size={15} /> Pictures
          </button>
        </div>
        <div className="edit-record-body">
          {tab === "details" && (
            <>
              <div className="edit-form-grid">
                <label>
                  <span>Client / requirement name</span>
                  <input
                    value={values.client}
                    onChange={(event) => update("client", event.target.value)}
                  />
                </label>
                <label>
                  <span>Transaction</span>
                  <select
                    value={values.transaction}
                    onChange={(event) =>
                      update("transaction", event.target.value)
                    }
                  >
                    <option>For Lease</option>
                    <option>For Sale</option>
                  </select>
                </label>
                <label>
                  <span>Category</span>
                  <select
                    value={values.category}
                    onChange={(event) => update("category", event.target.value)}
                  >
                    {propertyCategories.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Property type</span>
                  <RequirementTypeSelect
                    category={values.category}
                    value={values.type}
                    onChange={(value) => update("type", value)}
                  />
                </label>
                <PreferredLocations value={values.location} onChange={v=>update("location",v)} options={locationOptions}/>
                <label>
                  <span>Size requirement</span>
                  <input
                    value={values.size}
                    onChange={(event) => update("size", event.target.value)}
                  />
                </label>
                <label>
                  <span>Budget display</span>
                  <input
                    value={values.budget}
                    onChange={(event) => update("budget", event.target.value)}
                  />
                </label>
                <label>
                  <span>Maximum budget for matching</span>
                  <input
                    type="number"
                    min="0"
                    value={values.maxBudget ?? ""}
                    onChange={(event) =>
                      update(
                        "maxBudget",
                        event.target.value === ""
                          ? null
                          : Number(event.target.value),
                      )
                    }
                  />
                </label>
                <label>
                  <span>Minimum area</span>
                  <input
                    type="number"
                    min="0"
                    value={values.minArea ?? ""}
                    onChange={(event) =>
                      update(
                        "minArea",
                        event.target.value === ""
                          ? null
                          : Number(event.target.value),
                      )
                    }
                  />
                </label>
                <label>
                  <span>Maximum area</span>
                  <input
                    type="number"
                    min="0"
                    value={values.maxArea ?? ""}
                    onChange={(event) =>
                      update(
                        "maxArea",
                        event.target.value === ""
                          ? null
                          : Number(event.target.value),
                      )
                    }
                  />
                </label>
                <label>
                  <span>Target move-in</span>
                  <input
                    value={values.move}
                    onChange={(event) => update("move", event.target.value)}
                  />
                </label>
                <label>
                  <span>Lease duration</span>
                  <input
                    value={values.leaseDuration}
                    onChange={(event) =>
                      update("leaseDuration", event.target.value)
                    }
                  />
                </label>
                <label>
                  <span>Client status</span>
                  <select
                    value={values.clientStatus}
                    onChange={(event) =>
                      update("clientStatus", event.target.value)
                    }
                  >
                    <option>New Client</option>
                    <option>Repeat Client</option>
                  </select>
                </label>
                <label className="wide">
                  <span>Short marketplace summary</span>
                  <input
                    value={values.need}
                    onChange={(event) => update("need", event.target.value)}
                  />
                </label>
                <label className="wide">
                  <span>Use / special notes</span>
                  <textarea
                    value={values.notes}
                    onChange={(event) => update("notes", event.target.value)}
                  />
                </label>
                <label className="wide">
                  <span>Original raw requirement</span>
                  <textarea
                    value={values.rawText}
                    onChange={(event) => update("rawText", event.target.value)}
                  />
                </label>
                <label className="toggle-label">
                  <span>
                    <strong>Urgent requirement</strong>
                    <small>Show priority status.</small>
                  </span>
                  <button
                    type="button"
                    className={`switch ${values.hot ? "on" : ""}`}
                    onClick={() => update("hot", !values.hot)}
                  >
                    <i />
                  </button>
                </label>
                <label className="toggle-label">
                  <span>
                    <strong>Management client</strong>
                    <small>Show management tag.</small>
                  </span>
                  <button
                    type="button"
                    className={`switch ${values.management ? "on" : ""}`}
                    onClick={() => update("management", !values.management)}
                  >
                    <i />
                  </button>
                </label>
              </div>
              <RequirementNeedFields values={values} onChange={update as <K extends keyof RequirementDraft>(key:K,value:RequirementDraft[K])=>void} projectOptions={projectOptions} />
            </>
          )}
          {tab === "private" && (
            <div className="edit-private-fields">
              <div className="privacy-header">
                <Lock size={18} />
                <span>
                  <strong>Confidential client details</strong>
                  <small>
                    Keep owner-only or deliberately share each field with
                    authorized profiles.
                  </small>
                </span>
              </div>
              <SensitiveField
                label="Client / contact information"
                value={values.clientContact}
                placeholder="Client name, company, mobile number, email, WeChat or contact instructions"
                isPrivate={values.clientContactPrivate}
                onValue={(value) => update("clientContact", value)}
                onPrivacy={(value) => update("clientContactPrivate", value)}
              />
              <SensitiveField
                label="Internal notes"
                value={values.internalNotes}
                placeholder="Lead source, follow-up schedule, decision makers or confidential preferences"
                isPrivate={values.internalNotesPrivate}
                onValue={(value) => update("internalNotes", value)}
                onPrivacy={(value) => update("internalNotesPrivate", value)}
              />
            </div>
          )}
          {tab === "photos" && (
            <PhotoManager
              endpoint="/api/requirement-photos"
              recordKey="requirementId"
              recordId={requirement.id}
              categories={[
                "Reference image",
                "Preferred style",
                "Floor plan",
                "Location reference",
                "Client attachment",
                "Other",
              ]}
              defaultCategory="Reference image"
              onCoverChange={onCoverChange}
            />
          )}
          {error && (
            <p className="edit-record-error">
              <AlertCircle size={14} />
              {error}
            </p>
          )}
        </div>
        <footer>
          <span>
            Picture changes save immediately. Field changes save when you click
            Save changes.
          </span>
          <button className="btn secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" disabled={saving} onClick={save}>
            {saving ? (
              <>
                <RefreshCw className="spin" size={16} /> Saving…
              </>
            ) : (
              <>
                <Check size={16} /> Save changes
              </>
            )}
          </button>
        </footer>
      </article>
    </div>
  );
}

type GalleryPhoto = {
  id: number;
  url: string;
  filename: string;
  category: string;
  isCover: boolean;
};

function PhotoGalleryModal({
  title,
  endpoint,
  fallbackImage,
  onClose,
}: {
  title: string;
  endpoint?: string;
  fallbackImage: string;
  onClose: () => void;
}) {
  const [photos, setPhotos] = useState<GalleryPhoto[]>(
    fallbackImage
      ? [
          {
            id: -1,
            url: fallbackImage,
            filename: title,
            category: "Cover photo",
            isCover: true,
          },
        ]
      : [],
  );
  const [selected, setSelected] = useState(0);
  const [loading, setLoading] = useState(Boolean(endpoint));
  const [error, setError] = useState("");
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [desktopDownloadBusy, setDesktopDownloadBusy] = useState(false);
  const [desktopDownloadProgress, setDesktopDownloadProgress] = useState("");
  useEffect(() => {
    if (!endpoint) return;
    fetch(endpoint)
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as {
          photos?: GalleryPhoto[];
          error?: string;
        };
        if (!response.ok)
          throw new Error(data.error || "Unable to load pictures.");
        return data.photos ?? [];
      })
      .then((next) => {
        if (next.length) setPhotos(next);
      })
      .catch((reason) =>
        setError(
          reason instanceof Error ? reason.message : "Unable to load pictures.",
        ),
      )
      .finally(() => setLoading(false));
  }, [endpoint]);
  const active = photos[selected] ?? photos[0];
  const move = (direction: number) =>
    setSelected((current) =>
      photos.length ? (current + direction + photos.length) % photos.length : 0,
    );
  async function downloadAllPhotosDesktop() {
    if (!photos.length || desktopDownloadBusy) return;
    setDesktopDownloadBusy(true);
    setDesktopDownloadProgress("");
    setError("");
    try {
      for (let index = 0; index < photos.length; index += 1) {
        setDesktopDownloadProgress(`Downloading ${index + 1} of ${photos.length}…`);
        const photo = photos[index];
        const response = await fetch(photo.url, { credentials: "same-origin" });
        if (!response.ok) throw new Error(`Photo ${index + 1} could not be downloaded.`);
        const blob = await response.blob();
        const extension = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg";
        const baseName = (photo.filename || `${title}-${index + 1}`)
          .replace(/\.[^.]+$/, "")
          .replace(/[^a-zA-Z0-9 _-]/g, "")
          .trim()
          .slice(0, 80) || `property-photo-${index + 1}`;
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `${String(index + 1).padStart(2, "0")}-${baseName}.${extension}`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
        await new Promise((resolve) => window.setTimeout(resolve, 250));
      }
      setDesktopDownloadProgress("All images downloaded separately.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to download all images.");
      setDesktopDownloadProgress("");
    } finally {
      setDesktopDownloadBusy(false);
    }
  }
  return (
    <div className="modal-backdrop gallery-backdrop" onMouseDown={onClose}>
      <article
        className="photo-gallery-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header>
          <div>
            <span className="eyebrow">PROPERTY PICTURES</span>
            <h2>{title}</h2>
          </div>
          <button
            className="modal-close"
            onClick={onClose}
            aria-label="Close gallery"
          >
            <X size={19} />
          </button>
        </header>
        <div className="gallery-desktop-download">
          <button
            type="button"
            className="btn secondary"
            onClick={downloadAllPhotosDesktop}
            disabled={desktopDownloadBusy || loading || !photos.length}
          >
            {desktopDownloadBusy ? <RefreshCw className="spin" size={16} /> : <Download size={16} />}
            {desktopDownloadBusy ? "Downloading images…" : "Download all images"}
          </button>
          <small>{desktopDownloadProgress || "Images will download separately to your Downloads folder."}</small>
        </div>
        <div className="gallery-mobile-download">
          <button
            type="button"
            className="btn secondary"
            onClick={() => setShowAllPhotos((current) => !current)}
            disabled={loading || !photos.length}
          >
            {showAllPhotos ? (
              <><ArrowLeft size={16} /> Back to gallery</>
            ) : (
              <><ImageIcon size={16} /> View all photos</>
            )}
          </button>
          <small>{showAllPhotos ? "Press and hold any photo, then tap Save to Photos." : "Open every photo on one scrollable page."}</small>
        </div>
        {showAllPhotos ? (
          <div className="gallery-all-photos">
            <div className="gallery-save-tip">
              <Download size={16} /> Press and hold a photo, then choose <b>Save to Photos</b>.
            </div>
            {photos.map((photo, index) => (
              <figure key={photo.id || `${photo.url}-${index}`}>
                <img src={photo.url} alt={photo.filename || `${title} photo ${index + 1}`} />
                <figcaption>{photo.category || "Property photo"} · {index + 1} of {photos.length}</figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <>
        <div className="gallery-stage">
          {active ? (
            <div className="gallery-image-frame">
              <img src={active.url} alt={active.filename || title} />
            </div>
          ) : (
            <div className="gallery-empty">
              <ImageIcon size={28} /> No pictures attached
            </div>
          )}
          {photos.length > 1 && (
            <>
              <button
                className="gallery-arrow previous"
                onClick={() => move(-1)}
                aria-label="Previous picture"
              >
                <ArrowLeft size={19} />
              </button>
              <button
                className="gallery-arrow next"
                onClick={() => move(1)}
                aria-label="Next picture"
              >
                <ArrowRight size={19} />
              </button>
            </>
          )}
          {active && (
            <>
              <span className="gallery-caption">
                {active.category || "Property picture"} · {selected + 1} of{" "}
                {photos.length}
              </span>
              <a
                className="gallery-original"
                href={active.url}
                target="_blank"
                rel="noreferrer"
                title="Open the complete picture at full size"
              >
                <ExternalLink size={14} /> Open full size
              </a>
            </>
          )}
          {loading && (
            <span className="gallery-loading">
              <RefreshCw className="spin" size={14} /> Loading all pictures…
            </span>
          )}
        </div>
        {error && (
          <p className="gallery-error">
            <AlertCircle size={14} /> {error}
          </p>
        )}
        {photos.length > 1 && (
          <div className="gallery-thumbnails">
            {photos.map((photo, index) => (
              <button
                key={photo.id}
                className={selected === index ? "active" : ""}
                onClick={() => setSelected(index)}
                aria-label={`Open picture ${index + 1}`}
              >
                <img src={photo.url} alt="" />
                <span>{photo.category || `Photo ${index + 1}`}</span>
              </button>
            ))}
          </div>
        )}
          </>
        )}
      </article>
    </div>
  );
}

function RequirementDetailModal({
  requirement,
  onClose,
  onOwnerProfile,
  onViewMatches,
  currentOwner,
  onEdit,
}: {
  requirement: Requirement;
  onClose: () => void;
  onOwnerProfile: (name: string) => void;
  onViewMatches: () => void;
  currentOwner: string;
  onEdit: (requirement: Requirement) => void;
}) {
  const [galleryOpen, setGalleryOpen] = useState(false);
  const intro = `Client is seeking ${requirement.type && requirement.type !== "Not provided" ? `a ${requirement.type}` : "a suitable property"} ${requirement.transaction === "For Sale" ? "to purchase" : "to lease"}${requirement.location && requirement.location !== "Not provided" ? ` in ${requirement.location}` : ""}.`;
  return (
    <>
      <div className="modal-backdrop" onMouseDown={onClose}>
        <article
          className="detail-modal requirement-detail-modal"
          onMouseDown={(event) => event.stopPropagation()}
        >
          <button className="modal-close" onClick={onClose}>
            <X size={19} />
          </button>
          <header className="requirement-detail-head">
            <span className="req-icon">
              <UserRound size={19} />
            </span>
            <div>
              <span className="eyebrow">FULL CLIENT REQUIREMENT</span>
              <h2>{requirement.client}</h2>
              <p>{requirement.need}</p>
            </div>
          </header>
          <div className="requirement-detail-body">
            {requirement.image && (
              <div className="requirement-detail-image">
                <img
                  src={requirement.image}
                  alt={`${requirement.client} reference`}
                />
                <button
                  className="gallery-trigger"
                  onClick={() => setGalleryOpen(true)}
                >
                  <ImageIcon size={15} /> View all pictures
                </button>
              </div>
            )}
            <div className="requirement-detail-tags">
              <span
                className={`status-dot ${String(requirement.status || "Active").toLowerCase()}`}
              >
                <i />
                {requirement.status || "Active"}
              </span>
              {isRecentUpload(requirement) && (
                <span className="recent-upload-inline">
                  <Sparkles size={11} />
                  Recent upload
                </span>
              )}
              {requirement.hot && <em>Urgent</em>}
              {requirement.clientStatus && (
                <span className="client-status-tag">
                  {requirement.clientStatus}
                </span>
              )}
              {requirement.management && (
                <span className="management-badge inline">
                  <ShieldCheck size={11} />
                  Management Client
                </span>
              )}
            </div>
            <section className="professional-summary">
              <h3>Professional summary</h3>
              <p>{intro}</p>
            </section>
            <section className="specific-requirement-summary">
              <h3>Property-specific requirements</h3>
              <dl>
                {requirementSpecificItems(requirement).map((item) => (
                  <div key={item.label}>
                    <dt>{item.label}</dt>
                    <dd>{item.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className="formatted-record-section">
              <div className="record-section-head">
                <h3>Automatically formatted requirement</h3>
                <CopyTextButton text={formatClientRequirement(requirement)} label="Copy formatted details"/>
              </div>
              <pre className="formatted-record">
                {formatClientRequirement(requirement)}
              </pre>
            </section>
            <section className="raw-details-section">
              <div className="record-section-head"><h3>Original raw details from uploader</h3><CopyTextButton text={requirement.rawText || ""} label="Copy raw details"/></div>
              <p>The original message is shown exactly as it was submitted.</p>
              <pre>
                {requirement.rawText?.trim() ||
                  "Original raw details were not saved for this earlier record."}
              </pre>
            </section>
            {(requirement.clientContact || requirement.internalNotes) && (
              <div className="sensitive-details">
                <h3>
                  {requirement.owner === currentOwner
                    ? "Client and private details"
                    : "Shared internal details"}
                </h3>
                {requirement.clientContact && (
                  <p>
                    <strong>Client / contact</strong>
                    <span>{requirement.clientContact}</span>
                    {requirement.clientContactPrivate && (
                      <em>
                        <Lock size={11} /> Owner only
                      </em>
                    )}
                  </p>
                )}
                {requirement.internalNotes && (
                  <p>
                    <strong>Internal notes</strong>
                    <span>{requirement.internalNotes}</span>
                    {requirement.internalNotesPrivate && (
                      <em>
                        <Lock size={11} /> Owner only
                      </em>
                    )}
                  </p>
                )}
              </div>
            )}
            {requirement.owner && (
              <button
                className="detail-owner owner-link requirement-detail-owner"
                onClick={() => onOwnerProfile(requirement.owner!)}
              >
                <div className="avatar blue">
                  {requirement.owner
                    .split(/\s+/)
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <span>
                  <small>Uploaded by</small>
                  <strong>{requirement.owner}</strong>
                </span>
                <ChevronRight size={15} />
              </button>
            )}
          </div>
          <footer>
            {requirement.owner === currentOwner && !requirement.sample && (
              <button
                className="btn secondary"
                onClick={() => onEdit(requirement)}
              >
                <Pencil size={16} /> Edit requirement
              </button>
            )}
            <button className="btn secondary" onClick={onClose}>
              Close
            </button>
            <button className="btn primary" onClick={onViewMatches}>
              <Sparkles size={16} /> View matching listings
            </button>
          </footer>
        </article>
      </div>
      {galleryOpen && (
        <PhotoGalleryModal
          title={requirement.client}
          endpoint={
            requirement.sample
              ? undefined
              : `/api/requirement-photos?viewRequirementId=${requirement.id}`
          }
          fallbackImage={requirement.image || ""}
          onClose={() => setGalleryOpen(false)}
        />
      )}
    </>
  );
}

function DetailModal({
  property,
  onClose,
  onCopy,
  currentOwner,
  onLock,
  onDelete,
  onEdit,
  onOwnerProfile,
  openGalleryInitially = false,
}: {
  property: Property;
  onClose: () => void;
  onCopy: (property: Property) => void;
  currentOwner: string;
  onLock: (id: number) => void;
  onDelete: (id: number) => Promise<void>;
  onEdit: (property: Property) => void;
  onOwnerProfile: (name: string) => void;
  openGalleryInitially?: boolean;
}) {
  const [galleryOpen, setGalleryOpen] = useState(openGalleryInitially);
  return (
    <>
      <div className="modal-backdrop" onMouseDown={onClose}>
        <article
          className="detail-modal"
          onMouseDown={(event) => event.stopPropagation()}
        >
          <button className="modal-close" onClick={onClose}>
            <X size={19} />
          </button>
          <div className="detail-photo">
            <PropertyCover property={property} />
            <span
              className={`transaction ${property.transaction === "For Sale" ? "sale" : "lease"}`}
            >
              {listingTransactionLabel(property)}
            </span>
            {property.sample && (
              <span className="sample-badge">
                <Sparkles size={11} /> Sample only
              </span>
            )}
            {property.management && (
              <span className="management-badge">
                <ShieldCheck size={11} /> Management Listing
              </span>
            )}
            {property.locked && (
              <span className="private-badge">
                <Lock size={12} /> Private
              </span>
            )}
            <button
              className="gallery-trigger"
              onClick={() => setGalleryOpen(true)}
            >
              <ImageIcon size={15} /> View all pictures
            </button>
          </div>
          <div className="detail-body">
            <span className="detail-type">
              {property.category} · {property.type}
            </span>
            {property.relationship && (
              <span className="record-tag relationship-tag detail-record-tag" data-relationship={property.relationship.trim()}>
                {property.relationship}
              </span>
            )}
            <h2>{property.title}</h2>
            <p className="location">
              <MapPin size={14} />
              {property.location}
            </p>
            <ProjectName property={property} />
            <ListingRates property={property}/>
            <div className="detail-specs">
              <span>
                <Building2 size={17} />
                <strong>{property.area.toLocaleString()}</strong>
                <small>sqm area</small>
              </span>
              {requirementKind(property.category, property.type) ===
                "residential" &&
                property.beds !== undefined && (
                  <span>
                    <BedDouble size={17} />
                    <strong>{property.beds}</strong>
                    <small>bedrooms</small>
                  </span>
                )}
              {requirementKind(property.category, property.type) ===
                "warehouse" &&
                property.ceilingHeight != null && (
                  <span>
                    <Building2 size={17} />
                    <strong>{property.ceilingHeight} m</strong>
                    <small>clear height</small>
                  </span>
                )}
              {requirementKind(property.category, property.type) === "office" &&
                property.workstations != null && (
                  <span>
                    <Users size={17} />
                    <strong>{property.workstations}</strong>
                    <small>workstations</small>
                  </span>
                )}
              <span>
                <ParkingCircle size={17} />
                <strong>{property.parking || "—"}</strong>
                <small>parking</small>
              </span>
              <span>
                <CalendarDays size={17} />
                <strong>{property.availability}</strong>
                <small>availability</small>
              </span>
            </div>
            {!property.sample && !property.source && <ListingVideos listingId={property.id}/>}
            <section className="formatted-record-section">
              <div className="record-section-head">
                <h3>Automatically formatted property details</h3>
                <CopyTextButton text={formatPropertyDetails(property)} label="Copy formatted details"/>
              </div>
              <pre className="formatted-record">
                {formatPropertyDetails(property)}
              </pre>
            </section>
            <section className="raw-details-section">
              <div className="record-section-head"><h3>Original raw details from uploader</h3><CopyTextButton text={property.rawText || ""} label="Copy raw details"/></div>
              <p>
                The original listing message is shown exactly as it was
                submitted.
              </p>
              <pre>
                {property.rawText?.trim() ||
                  "Original raw details were not saved for this earlier record."}
              </pre>
            </section>
            <h3>Record information</h3>
            <ul>
              <li>Status: {property.status || "Active"}</li>
              <li>
                Listing relationship: {property.relationship || "Not provided"}
              </li>
              <li>Listing manager: {property.manager || property.owner}</li>
              <li>Date added: {property.date}</li>
            </ul>
            {(property.ownerContact ||
              property.commissionInfo ||
              property.internalNotes) && (
              <div className="sensitive-details">
                <h3>
                  {property.owner === currentOwner
                    ? "Owner and internal details"
                    : "Shared internal details"}
                </h3>
                {property.ownerContact && (
                  <p>
                    <strong>Owner / contact</strong>
                    <span>{property.ownerContact}</span>
                    {property.ownerContactPrivate && (
                      <em>
                        <Lock size={11} /> Owner only
                      </em>
                    )}
                  </p>
                )}
                {property.commissionInfo && (
                  <p>
                    <strong>Commission</strong>
                    <span>{property.commissionInfo}</span>
                    {property.commissionInfoPrivate && (
                      <em>
                        <Lock size={11} /> Owner only
                      </em>
                    )}
                  </p>
                )}
                {property.internalNotes && (
                  <p>
                    <strong>Internal notes</strong>
                    <span>{property.internalNotes}</span>
                    {property.internalNotesPrivate && (
                      <em>
                        <Lock size={11} /> Owner only
                      </em>
                    )}
                  </p>
                )}
              </div>
            )}
            <div className="detail-assignments">
              <button
                className="detail-owner owner-link"
                onClick={() => onOwnerProfile(property.uploadedBy || property.owner)}
              >
                <div className="avatar blue">
                  {staff.find((s) => s.name === (property.uploadedBy || property.owner))?.initials ??
                    "EX"}
                </div>
                <span>
                  <small>Uploaded by</small>
                  <strong>{property.uploadedBy || property.owner}</strong>
                </span>
                {property.owner === currentOwner && <em>You</em>}
                <ChevronRight size={15} />
              </button>
              {managerNames(property.manager).map(manager => (
                <button key={manager}
                  className="detail-owner owner-link"
                  onClick={() => onOwnerProfile(manager)}
                >
                  <div className="avatar green">
                    {manager
                      .split(/\s+/)
                      .map((part) => part[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <span>
                    <small>Listing manager</small>
                    <strong>{manager}</strong>
                  </span>
                  <ChevronRight size={15} />
                </button>
              ))}
            </div>
          </div>
          <footer>
            {(property.canEdit || property.owner === currentOwner) && !property.sample && (
              <button className="btn secondary" onClick={() => onEdit(property)}
              >
                <Pencil size={16} /> Edit listing
              </button>
            )}
            <button className="btn secondary" onClick={() => onCopy(property)}>
              <Copy size={16} /> Copy details + post link
            </button>
            {property.owner === currentOwner && (
              <button
                className="btn secondary"
                onClick={() => onLock(property.id)}
              >
                {property.locked ? <Unlock size={16} /> : <Lock size={16} />}
                {property.locked ? "Unlock" : "Make private"}
              </button>
            )}
            {property.owner === currentOwner && !property.sample && (
              <button
                className="btn danger"
                onClick={() => onDelete(property.id)}
              >
                <Trash2 size={16} /> Delete
              </button>
            )}
            <CopyListingLink property={property} className="btn primary" />
            <OnePagerButton property={property} />
          </footer>
        </article>
      </div>
      {galleryOpen && (
        <PhotoGalleryModal
          title={property.title}
          endpoint={
            property.sample || property.source
              ? undefined
              : `/api/photos?viewListingId=${property.id}`
          }
          fallbackImage={property.image}
          onClose={() => setGalleryOpen(false)}
        />
      )}
    </>
  );
}

function ProposalModal({
  properties,
  requirement,
  onClose,
}: {
  properties: Property[];
  requirement: Requirement;
  onClose: () => void;
}) {
  const isSample =
    requirement.sample || properties.some((property) => property.sample);
  const proposalTitle = `Property options for ${requirement.client}`;
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <article
        className="proposal-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="modal-close" onClick={onClose}>
          <X size={19} />
        </button>
        <div className="proposal-brand">
          <img src="/cbd-logo-blue.png" alt="CBD Property Consultancy Corp." />
          <span>
            <strong>PROPERTY PROPOSAL</strong>
            <small>Your partner in real estate excellence.</small>
          </span>
        </div>
        <span className="proposal-label">
          {isSample
            ? "SAMPLE ONLY · NOT FOR CLIENT USE"
            : requirement.management
              ? "MANAGEMENT CLIENT · CONFIDENTIAL"
              : "CONFIDENTIAL PROPERTY PROPOSAL"}
        </span>
        <h2>{proposalTitle}</h2>
        <p className="proposal-intro">
          Prepared{" "}
          {new Date().toLocaleDateString("en-PH", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}{" "}
          · Requirement: {requirement.need} · {requirement.location} ·{" "}
          {requirement.budget}.
        </p>
        <div className="proposal-options">
          {properties.length ? (
            properties.map((property, index) => (
              <div key={property.id}>
                <PropertyCover property={property} />
                <span>
                  <em>
                    {property.sample
                      ? "SAMPLE OPTION"
                      : property.management
                        ? `MANAGEMENT OPTION ${index + 1}`
                        : `OPTION ${index + 1}`}
                  </em>
                  <strong>{propertyCardTitle(property)}</strong>
                  <small>{shortCardLocation(property)}</small>
                </span>
                <b>
                  {formatPropertyPrice(property)}
                  <small>
                    {property.area.toLocaleString()} sqm · {property.furnishing}
                  </small>
                </b>
              </div>
            ))
          ) : (
            <p>Select at least one listing to include.</p>
          )}
        </div>
        <footer>
          <p>CBD Property Consultancy Corp. · PRC Broker License No. 0000777</p>
          <div>
            <button
              className="btn secondary"
              onClick={() =>
                navigator.clipboard?.writeText(
                  `${isSample ? "SAMPLE ONLY — " : ""}${proposalTitle}`,
                )
              }
            >
              <Copy size={15} /> Copy
            </button>
            <button className="btn primary" onClick={() => window.print()}>
              <Download size={15} /> Save as PDF
            </button>
          </div>
        </footer>
      </article>
    </div>
  );
}

export default function Home() {
  const [view, setView] = useState<View>("home");
  const [inventorySearch, setInventorySearch] = useState({ query: "", revision: 0 });
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [properties, setProperties] = useState<Property[]>([]);
  const [requirementsData, setRequirementsData] = useState<Requirement[]>([]);
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [showSamples, setShowSamples] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [detail, setDetail] = useState<Property | null>(null);
  const [requirementDetail, setRequirementDetail] =
    useState<Requirement | null>(null);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [editingRequirement, setEditingRequirement] =
    useState<Requirement | null>(null);
  const [profileToOpen, setProfileToOpen] = useState("");
  const [forceMobileView, setForceMobileView] = useState(false);
  const [requirementScope, setRequirementScope] = useState<"mine" | "all">(
    "all",
  );
  const [marketplaceScope, setMarketplaceScope] = useState<
    "inventory" | "mine"
  >("inventory");
  const [requirementComposerToken, setRequirementComposerToken] = useState(0);
  const [activeRequirementId, setActiveRequirementId] = useState<number | null>(
    null,
  );
  const [sharedAlbumListingId, setSharedAlbumListingId] = useState<
    number | null
  >(null);
  const [linkedListingId, setLinkedListingId] = useState<number | null>(null);
  const [listingLoadState, setListingLoadState] = useState("loading");

  function closeListing() {
    setDetail(null);
    setLinkedListingId(null);
    setSharedAlbumListingId(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("listing");
    url.searchParams.delete("album");
    window.history.replaceState({}, "", url);
  }

  function openListing(property: Property) {
    setSharedAlbumListingId(null);
    setLinkedListingId(property.source ? null : property.id);
    setDetail(property);
    if (!property.source) window.history.pushState({}, "", listingLink(window.location.origin, property.id));
  }

  useEffect(() => {
    function readListingLink() {
      const target = listingLinkTarget(window.location.search);
      setLinkedListingId(target.id);
      setSharedAlbumListingId(target.album ? target.id : null);
      setDetail(null);
    }
    readListingLink();
    window.addEventListener("popstate", readListingLink);
    return () => window.removeEventListener("popstate", readListingLink);
  }, []);

  useEffect(() => {
    const savedPreference = window.localStorage.getItem("cbd-show-samples");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (savedPreference !== null) setShowSamples(savedPreference === "true");
    const savedView = window.localStorage.getItem("cbd-force-mobile-view");
    const mobileDevice =
      /Android|iPhone|iPad|iPod|Mobile/i.test(window.navigator.userAgent) ||
      (window.navigator.maxTouchPoints > 1 && window.screen.width <= 900);
    setForceMobileView(mobileDevice || savedView === "true");
  }, []);

  useEffect(() => {
    document.documentElement.dataset.viewMode = forceMobileView
      ? "mobile"
      : "auto";
    window.localStorage.setItem(
      "cbd-force-mobile-view",
      String(forceMobileView),
    );
  }, [forceMobileView]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (response) => {
        if (!response.ok) return null;
        return ((await response.json()) as { profile: Profile }).profile;
      })
      .then((current) => setProfile(current))
      .finally(() => setAuthLoading(false));
  }, []);

  useEffect(() => {
    if (!profile) return;
    setListingLoadState("loading");
    Promise.all([
      fetch("/api/listings"),
      fetch("/api/requirements"),
      fetch("/api/profiles"),
    ])
      .then(async ([listingResponse, requirementResponse, profileResponse]) => {
        const listingPayload = (await listingResponse.json()) as {
          listings?: Property[];
        };
        const requirementPayload = (await requirementResponse.json()) as {
          requirements?: Requirement[];
        };
        const profilePayload = (await profileResponse.json()) as {
          profiles?: ProfileSummary[];
        };
        if (listingResponse.ok)
          setProperties(
            (listingPayload.listings ?? []).map(normalizePropertyRecord),
          );
        if (requirementResponse.ok)
          setRequirementsData(
            (requirementPayload.requirements ?? []).map(
              normalizeRequirementRecord,
            ),
          );
        if (profileResponse.ok) setProfiles(profilePayload.profiles ?? []);
        setListingLoadState(listingResponse.ok ? "ready" : "error");
      })
      .catch(() => {
        setListingLoadState("error");
        setProperties(initialProperties.map(normalizePropertyRecord));
        setRequirementsData(
          initialRequirements.map(normalizeRequirementRecord),
        );
      });
  }, [profile]);

  // Keep another account's uploads/status changes reflected in Home priorities.
  const currentProperties = useRef(properties);
  useEffect(() => { currentProperties.current = properties; }, [properties]);
  useEffect(() => {
    if (!profile || view !== "home" || listingLoadState !== "ready") return;
    let stopped = false;
    let pending = false;
    const controller = new AbortController();
    async function refreshInventory() {
      if (pending || document.visibilityState !== "visible") return;
      pending = true;
      const snapshot = currentProperties.current;
      try {
        const response = await fetch("/api/listings", { cache: "no-store", signal: controller.signal });
        if (!response.ok) return;
        const payload = await response.json() as { listings?: Property[] };
        if (!stopped && Array.isArray(payload.listings)) {
          const refreshed = payload.listings.map(normalizePropertyRecord);
          // A local upload/edit completed during the request: preserve that newer state.
          setProperties(current => current === snapshot && JSON.stringify(current) !== JSON.stringify(refreshed) ? refreshed : current);
        }
      } catch {
        // Keep the last successful inventory on a transient network failure.
      } finally { pending = false; }
    }
    const interval = window.setInterval(refreshInventory, 60_000);
    window.addEventListener("focus", refreshInventory);
    document.addEventListener("visibilitychange", refreshInventory);
    return () => {
      stopped = true;
      controller.abort();
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshInventory);
      document.removeEventListener("visibilitychange", refreshInventory);
    };
  }, [profile, view, listingLoadState]);

  useEffect(() => {
    if (!linkedListingId || !profile || listingLoadState !== "ready") return;
    const sharedListing = properties.find(
      (property) => property.id === linkedListingId && (!property.locked || property.owner === profile.name),
    );
    const openAlbum = window.setTimeout(() => {
      setDetail(sharedListing ?? null);
    }, 0);
    return () => window.clearTimeout(openAlbum);
  }, [properties, linkedListingId, listingLoadState, profile]);

  const currentOwner = profile?.name ?? "";
  const realProperties = useMemo(() => newestFirst(properties.filter((item) => !item.sample)), [properties]);
  const realRequirements = useMemo(() => newestFirst(requirementsData.filter((item) => !item.sample)), [requirementsData]);
  const visibleProperties = useMemo(() => newestFirst(showSamples ? properties : realProperties), [showSamples, properties, realProperties]);
  const visibleRequirements = useMemo(() => newestFirst(showSamples ? requirementsData : realRequirements), [showSamples, requirementsData, realRequirements]);
  const sampleCount =
    properties.filter((item) => item.sample).length +
    requirementsData.filter((item) => item.sample).length +
    externalSuggestions.length;
  const activeRealRequirement =
    realRequirements.find((item) => item.id === activeRequirementId) ??
    realRequirements.find((item) => item.status !== "Paused") ??
    realRequirements[0];
  const sidebarMatchCount = useMemo(() => activeRealRequirement
    ? rankedRequirementMatches(realProperties, activeRealRequirement).length
    : 0, [realProperties, activeRealRequirement]);
  const notifications = [
    ...realRequirements
      .filter((item) => item.hot && item.status !== "Closed")
      .map((item) => ({
        id: `urgent-${item.id}`,
        title: "Urgent client requirement",
        detail: `${item.client} · ${item.location}`,
        view: "requirements" as View,
        tone: "urgent" as const,
      })),
    ...realProperties
      .filter((item) => (item.missing || 0) > 0)
      .map((item) => ({
        id: `missing-${item.id}`,
        title: "Listing needs information",
        detail: `${item.title} · ${item.missing} missing field${item.missing === 1 ? "" : "s"}`,
        view: "marketplace" as View,
        tone: "warning" as const,
      })),
    ...realProperties
      .filter(isRecentUpload)
      .slice(0, 3)
      .map((item) => ({
        id: `new-property-${item.id}`,
        title: "New property uploaded",
        detail: `${item.title} · ${item.owner}`,
        view: "marketplace" as View,
        tone: "new" as const,
      })),
    ...realRequirements
      .filter(isRecentUpload)
      .slice(0, 3)
      .map((item) => ({
        id: `new-requirement-${item.id}`,
        title: "New requirement uploaded",
        detail: `${item.client} · ${item.owner}`,
        view: "requirements" as View,
        tone: "new" as const,
      })),
  ].slice(0, 12);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  }
  function openOwnerProfile(name: string) {
    setProfileToOpen(name);
    closeListing();
    setRequirementDetail(null);
    setView("users");
  }
  function openListingEditor(property: Property) {
    closeListing();
    setEditingProperty(property);
  }
  function openRequirementEditor(requirement: Requirement) {
    setRequirementDetail(null);
    setEditingRequirement(requirement);
  }
  function openRequirementMatches(requirement: Requirement) {
    setActiveRequirementId(requirement.id);
    setRequirementDetail(null);
    setView("matches");
  }
  function listingEdited(updated: Property) {
    setProperties((items) =>
      items.map((item) => (item.id === updated.id ? {...updated,videoUrl:updated.videoUrl || item.videoUrl} : item)),
    );
    setDetail((item) => (item?.id === updated.id ? {...updated,videoUrl:updated.videoUrl || item.videoUrl} : item));
    setEditingProperty(null);
    notify("Listing changes saved");
  }
  function requirementEdited(updated: Requirement) {
    setRequirementsData((items) =>
      items.map((item) => (item.id === updated.id ? updated : item)),
    );
    setRequirementDetail((item) => (item?.id === updated.id ? updated : item));
    setEditingRequirement(null);
    notify("Client requirement changes saved");
  }
  function listingCoverChanged(id: number, image: string) {
    setProperties((items) =>
      items.map((item) => (item.id === id ? { ...item, image, ...(!image ? {videoUrl:""} : {}) } : item)),
    );
    setDetail((item) => (item?.id === id ? { ...item, image, ...(!image ? {videoUrl:""} : {}) } : item));
  }
  function requirementCoverChanged(id: number, image: string) {
    setRequirementsData((items) =>
      items.map((item) => (item.id === id ? { ...item, image } : item)),
    );
    setRequirementDetail((item) =>
      item?.id === id ? { ...item, image } : item,
    );
  }
  function toggleSamples() {
    setShowSamples((current) => {
      const next = !current;
      window.localStorage.setItem("cbd-show-samples", String(next));
      notify(
        next ? "Sample data is now visible" : "All sample data is now hidden",
      );
      return next;
    });
  }
  async function lockListing(id: number) {
    const current = properties.find((item) => item.id === id);
    if (!current) return;
    const locked = !current.locked;
    const response = await fetch("/api/listings/privacy", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, locked }),
    });
    if (!response.ok)
      return notify("Only the listing owner can change privacy");
    setProperties((items) =>
      items.map((item) => (item.id === id ? { ...item, locked } : item)),
    );
    setDetail((item) => (item?.id === id ? { ...item, locked } : item));
    notify(
      locked
        ? "Listing is now private to your profile"
        : "Listing is now visible to other employees",
    );
  }
  async function updateListingStatus(id: number, status: string) {
    const response = await fetch("/api/listings", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok)
      return notify(data.error || "Unable to update listing status");
    setProperties((items) =>
      items.map((item) => (item.id === id ? { ...item, status } : item)),
    );
    setDetail((item) => (item?.id === id ? { ...item, status } : item));
    notify(`Listing status changed to ${status}`);
  }

  async function updateRequirementStatus(id: number, status: string) {
    const response = await fetch("/api/requirements", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok)
      return notify(data.error || "Unable to update requirement status");
    setRequirementsData((items) =>
      items.map((item) => (item.id === id ? { ...item, status } : item)),
    );
    setRequirementDetail((item) =>
      item?.id === id ? { ...item, status } : item,
    );
    notify(`Requirement status changed to ${status}`);
  }
  async function copyListing(property: Property) {
    const sharedDetails = [
      property.ownerContact && property.ownerContactPrivate === false
        ? `Owner / Contact\n${property.ownerContact}`
        : "",
      property.commissionInfo && property.commissionInfoPrivate === false
        ? `Commission\n${property.commissionInfo}`
        : "",
      property.internalNotes && property.internalNotesPrivate === false
        ? `Internal Notes\n${property.internalNotes}`
        : "",
    ]
      .filter(Boolean)
      .join("\n\n");
    const postUrl = property.sourceUrl || listingLink(window.location.origin, property.id);
    const copy = `${property.management ? "MANAGEMENT LISTING\n" : ""}${property.relationship ? `${property.relationship}\n` : ""}${property.title}\n${property.location}\n\n${property.description}\n\nProperty Details\n• ${property.area.toLocaleString()} sqm\n• ${property.furnishing}\n• ${property.parking || "Not provided"} parking\n\nPrice and Terms\n${formatPropertyPrice(property)}${sharedDetails ? `\n\nShared Details\n${sharedDetails}` : ""}\n\nView full post: ${postUrl}`;
    try {
      await navigator.clipboard.writeText(copy);
      notify("Details and post link copied");
    } catch {
      notify("Unable to copy. Please allow clipboard access and try again.");
    }
  }
  async function saveProperty(
    raw: string,
    photos: UploadPhoto[],
    coverId: number | null,
    management: boolean,
    relationship: string,
    listingManager: string,
    sensitive: SensitiveListingDetails,
    draft: PropertyDraft,
  ) {
    const form = new FormData();
    const numericValue = (value: string) => {
      const match = value.match(/([0-9][0-9,]*(?:\.[0-9]+)?)/);
      return match ? String(Number(match[1].replaceAll(",", ""))) : "0";
    };
    const optionalNumericValue = (value: string) =>
      value && value !== "Not provided" ? numericValue(value) : "";
    const missingCount = reviewFieldsFor(draft).filter(
      (field) => !draft[field.key] || draft[field.key] === "Not provided",
    ).length;
    const values: Record<string, string> = {
      title: draft.title.slice(0, 140),
      projectName: draft.projectName,
      location: draft.location,
      price: String(moneyValue(draft.priceLabel)),
      priceLabel: draft.priceLabel,
      transaction: draft.transaction,
      category: draft.category,
      type: draft.type,
      area: numericValue(draft.area),
      beds: optionalNumericValue(draft.beds),
      baths: optionalNumericValue(draft.baths),
      parking: optionalNumericValue(draft.parking),
      furnishing: draft.furnishing,
      intendedUse:
        draft.intendedUse === "Not provided" ? "" : draft.intendedUse,
      ceilingHeight: optionalNumericValue(draft.ceilingHeight),
      truckAccess:
        draft.truckAccess === "Not provided" ? "" : draft.truckAccess,
      loadingBays: optionalNumericValue(draft.loadingBays),
      powerRequirement:
        draft.powerRequirement === "Not provided" ? "" : draft.powerRequirement,
      officeComponent:
        draft.officeComponent === "Not provided" ? "" : draft.officeComponent,
      floodFree: draft.floodFree === "Not provided" ? "" : draft.floodFree,
      workstations: optionalNumericValue(draft.workstations),
      privateRooms: optionalNumericValue(draft.privateRooms),
      meetingRooms: optionalNumericValue(draft.meetingRooms),
      operatingHours:
        draft.operatingHours === "Not provided" ? "" : draft.operatingHours,
      backupPower:
        draft.backupPower === "Not provided" ? "" : draft.backupPower,
      frontage: draft.frontage === "Not provided" ? "" : draft.frontage,
      floorLevel: draft.floorLevel === "Not provided" ? "" : draft.floorLevel,
      foodUseAllowed:
        draft.foodUseAllowed === "Not provided" ? "" : draft.foodUseAllowed,
      availability: draft.availability,
      description: draft.approvedTemplate || buildProfessionalPropertyDescription(draft),
      rawText: raw,
      privateNotes: sensitive.internalNotes,
      ownerContact: sensitive.ownerContact,
      ownerContactPrivate: String(sensitive.ownerContactPrivate),
      commissionInfo: sensitive.commissionInfo,
      commissionInfoPrivate: String(sensitive.commissionInfoPrivate),
      internalNotes: sensitive.internalNotes,
      internalNotesPrivate: String(sensitive.internalNotesPrivate),
      missingCount: String(missingCount),
      isLocked: "true",
      isManagement: String(management),
      listingRelationship: relationship,
      listingManager,
    };
    Object.entries(values).forEach(([key, value]) => form.append(key, value));
    try {
      const response = await fetch("/api/listings", {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(15_000),
      });
      const data = (await response.json().catch(() => ({}))) as {
        listing?: Property;
        error?: string;
      };
      if (!response.ok || !data.listing)
        return notify(
          data.error ||
            (response.status === 413
              ? "Listing details are too large. Please shorten the raw text."
              : "Unable to save listing"),
        );

      const coverPhoto =
        photos.find((photo) => photo.id === coverId && !photo.file?.type.startsWith("video/")) || photos.find(photo=>!photo.file?.type.startsWith("video/"));
      const savedListing = {
        ...data.listing,
        image: coverPhoto?.url || data.listing.image,
      };
      setProperties((items) => [savedListing, ...items]);
      setProfiles((items) =>
        items.map((item) =>
          item.name === currentOwner
            ? { ...item, listings: item.listings + 1 }
            : item,
        ),
      );
      setView("marketplace");
      if (!photos.length) {
        notify(
          management
            ? "Management listing saved privately with its visible tag"
            : "Listing saved to the marketplace",
        );
        return;
      }

      notify(
        `Listing saved. Uploading ${photos.length} media file${photos.length === 1 ? "" : "s"}. Keep this page open until uploads finish…`,
      );
      void uploadListingPhotos(data.listing.id, photos, coverPhoto?.id ?? null);
    } catch (error) {
      notify(
        error instanceof DOMException && error.name === "TimeoutError"
          ? "The listing save timed out. Please try again."
          : "Unable to save listing. Please try again.",
      );
    }
  }

  async function uploadListingPhoto(
    listingId: number,
    photo: UploadPhoto,
    sortOrder: number,
    isCover: boolean,
  ) {
    const form = new FormData();
    form.append("listingId", String(listingId));
    form.append("sortOrder", String(sortOrder));
    form.append("isCover", String(isCover));
    form.append("category", photo.category);
    if (photo.remoteUrl) form.append("remoteUrl", photo.remoteUrl);
    else if (photo.file) {
      const optimized = await optimizePhoto(photo.file);
      form.append("photo", optimized, optimized.name);
    } else throw new Error("Photo source is missing.");
    const response = await fetch("/api/photos", {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(30_000),
    });
    const data = (await response.json().catch(() => ({}))) as {
      photo?: { id: number; url: string; isCover: boolean };
      error?: string;
    };
    if (!response.ok || !data.photo)
      throw new Error(data.error || "Photo upload failed.");
    return data.photo;
  }

  async function uploadListingPhotos(
    listingId: number,
    photos: UploadPhoto[],
    coverId: number | null,
  ) {
    const videos = photos.filter(p=>p.file?.type.startsWith("video/"));
    const media = photos;
    photos = photos.filter(p=>!p.file?.type.startsWith("video/"));
    let videosUploaded = 0;
    const videoFailures: string[] = [];
    const chosenCover =
      photos.find((photo) => photo.id === coverId) || photos[0];
    const remaining = photos.filter((photo) => photo.id !== chosenCover?.id);
    let uploaded = 0;
    let failed = 0;
    let coverReady = false;

    if (chosenCover) {
      try {
        const result = await uploadListingPhoto(
          listingId,
          chosenCover,
          photos.indexOf(chosenCover),
          true,
        );
        uploaded += 1;
        coverReady = true;
        setProperties((items) =>
          items.map((item) =>
            item.id === listingId ? { ...item, image: result.url } : item,
          ),
        );
      } catch {
        failed += 1;
      }
    }

    if (!coverReady && remaining[0]) {
      const fallback = remaining.shift()!;
      try {
        const result = await uploadListingPhoto(
          listingId,
          fallback,
          photos.indexOf(fallback),
          true,
        );
        uploaded += 1;
        coverReady = true;
        setProperties((items) =>
          items.map((item) =>
            item.id === listingId ? { ...item, image: result.url } : item,
          ),
        );
      } catch {
        failed += 1;
      }
    }

    for (let offset = 0; offset < remaining.length; offset += 3) {
      const results = await Promise.allSettled(
        remaining
          .slice(offset, offset + 3)
          .map((photo) =>
            uploadListingPhoto(listingId, photo, photos.indexOf(photo), false),
          ),
      );
      uploaded += results.filter(
        (result) => result.status === "fulfilled",
      ).length;
      failed += results.filter((result) => result.status === "rejected").length;
    }

    for(const video of videos){
      notify(`Uploading video ${videosUploaded + videoFailures.length + 1} of ${videos.length}: ${video.name}. Keep this page open…`);
      try{
        const form=new FormData();form.append("listingId",String(listingId));form.append("video",video.file!);
        const response=await fetch("/api/videos",{method:"POST",body:form,signal:AbortSignal.timeout(180_000)});
        if(!response.ok){const data=await response.json().catch(()=>({}));throw Error(data.error||"Upload failed");}
        const data=await response.json();
        setProperties(items=>items.map(p=>p.id===listingId?{...p,videoUrl:p.videoUrl||data.video.url}:p));
        videosUploaded++;
      }catch{videoFailures.push(video.name);}
    }
    media.forEach((photo) => {
      if (photo.file) URL.revokeObjectURL(photo.url);
    });
    if(failed || videoFailures.length) notify(`Listing saved. ${uploaded} photos and ${videosUploaded} videos uploaded. ${failed + videoFailures.length} files failed${videoFailures.length?`: ${videoFailures.join(', ')}`:''}. Retry from Edit listing → Pictures & videos.`);
    else notify(`Listing saved with ${uploaded} photos and ${videosUploaded} videos.`);
  }

  async function saveRequirement(
    requirement: Omit<Requirement, "id" | "matches"> & { rawText: string },
  ) {
    const response = await fetch("/api/requirements", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(requirement),
    });
    if (!response.ok) return notify("Unable to save client requirement");
    const refreshed = await fetch("/api/requirements");
    const data = (await refreshed.json()) as { requirements?: Requirement[] };
    setRequirementsData(data.requirements ?? requirementsData);
    notify("Client requirement saved for company-wide matching");
  }

  async function deleteListing(id: number) {
    if (
      !window.confirm(
        "Delete this listing and its uploaded photos? This cannot be undone.",
      )
    )
      return;
    const response = await fetch("/api/listings", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) return notify(data.error || "Unable to delete listing");
    setProperties((items) => items.filter((item) => item.id !== id));
    setProfiles((items) =>
      items.map((item) =>
        item.name === currentOwner
          ? { ...item, listings: Math.max(0, item.listings - 1) }
          : item,
      ),
    );
    setDetail((item) => (item?.id === id ? null : item));
    notify("Listing and its photos were deleted");
  }

  async function deleteRequirement(id: number) {
    if (
      !window.confirm("Delete this client requirement? This cannot be undone.")
    )
      return;
    const response = await fetch("/api/requirements", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok)
      return notify(data.error || "Unable to delete requirement");
    setRequirementsData((items) => items.filter((item) => item.id !== id));
    notify("Client requirement deleted");
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setProfile(null);
    setProperties([]);
    setRequirementsData([]);
    setProfiles([]);
    setView("home");
  }

  if (authLoading)
    return (
      <div className="app-loading">
        <img src="/cbd-logo-blue.png" alt="CBD Property Consultancy Corp." />
        <RefreshCw className="spin" size={20} />
        <span>Opening secure workspace…</span>
      </div>
    );
  if (!profile) return <ProfileAccess onAuthenticated={setProfile} />;

  return (
    <DuplicateProvider value={{records:properties,owner:currentOwner,refresh:async()=>{const r=await fetch("/api/listings",{cache:"no-store"});if(!r.ok)throw Error("Unable to refresh listings");const data=await r.json();setProperties(data.listings.map(normalizePropertyRecord));}}}><div className="app-shell">
      <Header
        onSearch={query => {
          setInventorySearch(previous => ({ query, revision: previous.revision + 1 }));
          setMarketplaceScope("inventory");
          setView("marketplace");
        }}
        currentOwner={currentOwner}
        onMenu={() => setSidebarOpen(true)}
        onNavigate={setView}
        onLogout={logout}
        mobileView={forceMobileView}
        onToggleMobileView={() => setForceMobileView((value) => !value)}
        notifications={notifications}
      />
      <Sidebar
        view={view}
        setView={(nextView) => {
          if (nextView === "requirements") setRequirementScope("all");
          if (nextView === "marketplace") setMarketplaceScope("inventory");
          setView(nextView);
        }}
        open={sidebarOpen}
        setOpen={setSidebarOpen}
        listingCount={realProperties.length}
        requirementCount={realRequirements.length}
        matchCount={sidebarMatchCount}
        showSamples={showSamples}
        sampleCount={sampleCount}
        onToggleSamples={toggleSamples}
      />
      <main className="content">
        <WorkspaceBrand name={view==='business'?'Business Services':view==='studio'?'CBD Studio':navItems.find(item=>item.key===view)?.label||'Workspace'}/>
        <div className="workspace-surface">
        {view==='business'&&<Suspense fallback={<p>Opening Business Services…</p>}><BusinessWorkspace/></Suspense>}
        {view==='studio'&&<Suspense fallback={<p>Opening CBD Studio…</p>}><CbdStudioWorkspace/></Suspense>}
        {linkedListingId && !detail && listingLoadState !== "loading" && (
          <div className="listing-link-notice" role="status">
            <p>{listingLoadState === "error" ? "Unable to load this listing. Please refresh to try again." : "This listing is unavailable or you do not have access to it."}</p>
            <button className="btn secondary" onClick={closeListing}>Back to listings</button>
          </div>
        )}
        {view === "home" && (
          <WorkspaceHome
            currentOwner={currentOwner}
            properties={realProperties}
            requirementsData={realRequirements}
            onNavigate={setView}
            onAddRequirement={() => {
              setRequirementScope("mine");
              setRequirementComposerToken((value) => value + 1);
              setView("requirements");
            }}
            onOpenMyListings={() => {
              setMarketplaceScope("mine");
              setView("marketplace");
            }}
            onOpenMyRequirements={() => {
              setRequirementScope("mine");
              setView("requirements");
            }}
            onOpenProperty={openListing}
            onOpenRequirement={setRequirementDetail}
            onOwnerProfile={openOwnerProfile}
          />
        )}
        {view === "dashboard" && (
          <Dashboard
            properties={realProperties}
            requirementsData={realRequirements}
            onNavigate={setView}
            onOpenMyListings={() => {
              setMarketplaceScope("mine");
              setView("marketplace");
            }}
            onOpenMyRequirements={() => {
              setRequirementScope("mine");
              setView("requirements");
            }}
            currentOwner={currentOwner}
          />
        )}
        {view === "add" && (
          <AddProperty
            onSave={saveProperty}
            managerOptions={frequentManagers(properties, [currentOwner, ...profiles.map((item) => item.name)])}
            currentOwner={currentOwner}
          />
        )}
        {view === "marketplace" && (
          <Marketplace
            key={inventorySearch.revision}
            initialQuery={inventorySearch.query}
            onProjectNameSave={async (id, projectName) => {
              const response = await fetch("/api/listings", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, action: "project-name", changes: { projectName } }) });
              const payload = await response.json();
              if (!response.ok) throw new Error(payload.error || "Unable to save project name");
              setProperties((items) => items.map((item) => item.id === id ? { ...item, projectName: payload.projectName } : item));
              setDetail((item) => item?.id === id ? { ...item, projectName: payload.projectName } : item);
              notify("Project name saved");
            }}
            onAddressSave={async (id, location) => {
              const response = await fetch("/api/listings", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, action: "address", changes: { location } }) });
              const payload = await response.json();
              if (!response.ok) throw new Error(payload.error || "Unable to save address");
              setProperties((items) => items.map((item) => item.id === id ? { ...item, location: payload.location } : item));
              setDetail((item) => item?.id === id ? { ...item, location: payload.location } : item);
              notify("Address saved");
            }}
            properties={visibleProperties}
            currentOwner={currentOwner}
            initialTab={marketplaceScope}
            onLock={lockListing}
            onStatusChange={updateListingStatus}
            onDelete={deleteListing}
            onCopy={copyListing}
            onOpen={openListing}
            onEdit={openListingEditor}
            onOwnerProfile={openOwnerProfile}
            onAdd={() => setView("add")}
            showSamples={showSamples}
          />
        )}
        {view === "requirements" && (
          <ClientRequirements
            requirementsData={visibleRequirements}
            properties={visibleProperties.filter(
              (property) => !property.locked || property.owner === currentOwner || property.canEdit,
            )}
            currentOwner={currentOwner}
            scope={requirementScope}
            startAdding={requirementComposerToken}
            onScopeChange={setRequirementScope}
            onSave={saveRequirement}
            onStatusChange={updateRequirementStatus}
            onDelete={deleteRequirement}
            onOpen={setRequirementDetail}
            onEdit={openRequirementEditor}
            onViewMatches={openRequirementMatches}
            onOwnerProfile={openOwnerProfile}
          />
        )}
        {view === "matches" && (
          <MatchedListings
            properties={visibleProperties.filter(
              (property) => !property.locked || property.owner === currentOwner || property.canEdit,
            )}
            requirementsData={visibleRequirements}
            activeRequirementId={activeRequirementId}
            onRequirementChange={(requirement) =>
              setActiveRequirementId(requirement.id)
            }
            onCopy={copyListing}
            onOpen={openListing}
            onEditRequirement={openRequirementEditor}
            showSamples={showSamples}
          />
        )}
        {view === "analytics" && (
          <MarketAnalysis
            properties={realProperties}
            requirementsData={realRequirements}
          />
        )}
        {view === "users" && (
          <UsersProfiles
            key={profileToOpen || currentOwner}
            properties={realProperties}
            requirementsData={realRequirements}
            profiles={profiles}
            currentOwner={currentOwner}
            targetOwner={profileToOpen}
            onOpen={openListing}
            onOpenRequirement={setRequirementDetail}
          />
        )}
        {view === "settings" && (
          <SettingsPage
            currentOwner={currentOwner}
            isAdmin={Boolean(profile.isAdmin)}
            onRestored={() => window.location.reload()}
          />
        )}
        </div>
      </main>
      {detail && (
        <DetailModal
          key={`${detail.id}-${sharedAlbumListingId === detail.id ? "album" : "detail"}`}
          property={detail}
          onClose={closeListing}
          onCopy={copyListing}
          currentOwner={currentOwner}
          onLock={lockListing}
          onDelete={deleteListing}
          onEdit={openListingEditor}
          onOwnerProfile={openOwnerProfile}
          openGalleryInitially={sharedAlbumListingId === detail.id}
        />
      )}
      {requirementDetail && (
        <RequirementDetailModal
          requirement={requirementDetail}
          onClose={() => setRequirementDetail(null)}
          onOwnerProfile={openOwnerProfile}
          onViewMatches={() => openRequirementMatches(requirementDetail)}
          currentOwner={currentOwner}
          onEdit={openRequirementEditor}
        />
      )}
      {editingProperty && (
        <EditListingModal
          property={editingProperty}
          managerOptions={frequentManagers(properties, [currentOwner, ...profiles.map((item) => item.name)])}
          onClose={() => setEditingProperty(null)}
          onSaved={listingEdited}
          onCoverChange={(image) =>
            listingCoverChanged(editingProperty.id, image)
          }
        />
      )}
      {editingRequirement && (
        <EditRequirementModal
          locationOptions={realProperties.filter(p=>!p.locked || p.owner===currentOwner).map(p=>p.location)}
          projectOptions={projectSuggestions(realProperties.filter(p=>!p.locked || p.owner===currentOwner))}
          requirement={editingRequirement}
          onClose={() => setEditingRequirement(null)}
          onSaved={requirementEdited}
          onCoverChange={(image) =>
            requirementCoverChanged(editingRequirement.id, image)
          }
        />
      )}
      {toast && (
        <div className="toast">
          <Check size={16} />
          {toast}
        </div>
      )}
    </div></DuplicateProvider>
  );
}
