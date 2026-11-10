import type { PropertyView } from "@/lib/listing-view";

/**
 * Read-only MCP (Model Context Protocol) server for the Claude connector.
 * It never writes: the only tools search and read listings that the
 * connector's profile could already see on the website.
 */

export const SUPPORTED_PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const SERVER_INFO = { name: "cbd-marketplace", title: "CBD Property Marketplace", version: "1.0.0" };
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

/** Listing as the connector returns it: media links need a website sign-in, so they are left out. */
export type ConnectorListing = Omit<PropertyView, "image" | "videoUrl">;

export function forConnector(view: PropertyView): ConnectorListing {
  const { image: _image, videoUrl: _videoUrl, ...rest } = view;
  void _image;
  void _videoUrl;
  return rest;
}

export const TOOLS = [
  {
    name: "search_listings",
    title: "Search listings",
    description:
      "Search CBD marketplace property listings, newest first. Returns short summaries; use get_listing for full details. Filters combine with AND. Text filters ignore case and match part of a value.",
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Words that must all appear in the title, project, location, type, category, description, uploader or manager." },
        location: { type: "string", description: "Part of the location, e.g. 'BGC' or 'Makati'." },
        projectName: { type: "string", description: "Part of the project or building name." },
        transaction: { type: "string", description: "e.g. 'For Sale' or 'For Lease'." },
        category: { type: "string", description: "e.g. 'Commercial', 'Residential Condominium', 'Office Space'." },
        type: { type: "string", description: "Part of the property type." },
        status: { type: "string", description: "Listing status, e.g. 'Active'." },
        minPrice: { type: "number" },
        maxPrice: { type: "number" },
        minArea: { type: "number", description: "Minimum floor or lot area in sqm." },
        maxArea: { type: "number", description: "Maximum floor or lot area in sqm." },
        addedSince: { type: "string", description: "Only listings added on or after this date, YYYY-MM-DD (UTC)." },
        includeSamples: { type: "boolean", description: "Include sample/demo listings. Default false." },
        limit: { type: "integer", minimum: 1, maximum: MAX_LIMIT, description: `Default ${DEFAULT_LIMIT}.` },
        offset: { type: "integer", minimum: 0, description: "Skip this many results, for paging." },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_listing",
    title: "Read listing",
    description: "Full details of one CBD marketplace listing by its id.",
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      properties: { id: { type: "integer", description: "Listing id from search_listings." } },
      required: ["id"],
      additionalProperties: false,
    },
  },
] as const;

export type SearchArgs = {
  query?: string;
  location?: string;
  projectName?: string;
  transaction?: string;
  category?: string;
  type?: string;
  status?: string;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  addedSince?: string;
  includeSamples?: boolean;
  limit?: number;
  offset?: number;
};

class ToolInputError extends Error {}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const lower = (value: unknown) => String(value ?? "").toLocaleLowerCase("en");

function optionalText(args: Record<string, unknown>, key: string) {
  const value = args[key];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") throw new ToolInputError(`${key} must be text.`);
  return value.trim() || undefined;
}

function optionalNumber(args: Record<string, unknown>, key: string) {
  const value = args[key];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "number" || !Number.isFinite(value)) throw new ToolInputError(`${key} must be a number.`);
  return value;
}

export function parseSearchArgs(raw: unknown): SearchArgs {
  const args = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const addedSince = optionalText(args, "addedSince");
  if (addedSince && !/^\d{4}-\d{2}-\d{2}$/.test(addedSince)) throw new ToolInputError("addedSince must be a date like 2026-11-01.");
  const limit = optionalNumber(args, "limit");
  const offset = optionalNumber(args, "offset");
  return {
    query: optionalText(args, "query"),
    location: optionalText(args, "location"),
    projectName: optionalText(args, "projectName"),
    transaction: optionalText(args, "transaction"),
    category: optionalText(args, "category"),
    type: optionalText(args, "type"),
    status: optionalText(args, "status"),
    minPrice: optionalNumber(args, "minPrice"),
    maxPrice: optionalNumber(args, "maxPrice"),
    minArea: optionalNumber(args, "minArea"),
    maxArea: optionalNumber(args, "maxArea"),
    addedSince,
    includeSamples: args.includeSamples === true,
    limit: Math.min(MAX_LIMIT, Math.max(1, Math.floor(limit ?? DEFAULT_LIMIT))),
    offset: Math.max(0, Math.floor(offset ?? 0)),
  };
}

function summary(listing: PropertyView) {
  return {
    id: listing.id,
    title: listing.title,
    projectName: listing.projectName,
    location: listing.location,
    transaction: listing.transaction,
    category: listing.category,
    type: listing.type,
    price: listing.price,
    priceLabel: listing.priceLabel,
    area: listing.area,
    beds: listing.beds,
    baths: listing.baths,
    availability: listing.availability,
    status: listing.status,
    createdAt: listing.createdAt,
    uploader: listing.owner,
    manager: listing.manager,
    locked: listing.locked,
  };
}

/** Filters listings already limited to what the viewer may see. Input order (newest first) is kept. */
export function searchListings(visible: PropertyView[], raw: unknown) {
  const args = parseSearchArgs(raw);
  const words = lower(args.query).split(/\s+/).filter(Boolean);
  const has = (value: unknown, part?: string) => !part || lower(value).includes(lower(part));
  const matches = visible.filter((listing) => {
    if (!args.includeSamples && listing.sample) return false;
    if (!has(listing.location, args.location)) return false;
    if (!has(listing.projectName, args.projectName)) return false;
    if (!has(listing.transaction, args.transaction)) return false;
    if (!has(listing.category, args.category)) return false;
    if (!has(listing.type, args.type)) return false;
    if (args.status && lower(listing.status) !== lower(args.status)) return false;
    if (args.minPrice !== undefined && listing.price < args.minPrice) return false;
    if (args.maxPrice !== undefined && listing.price > args.maxPrice) return false;
    if (args.minArea !== undefined && listing.area < args.minArea) return false;
    if (args.maxArea !== undefined && listing.area > args.maxArea) return false;
    if (args.addedSince && text(listing.createdAt).slice(0, 10) < args.addedSince) return false;
    if (words.length) {
      const haystack = lower([listing.title, listing.projectName, listing.location, listing.type, listing.category, listing.description, listing.owner, listing.manager].join(" "));
      if (!words.every((word) => haystack.includes(word))) return false;
    }
    return true;
  });
  const page = matches.slice(args.offset, args.offset! + args.limit!);
  return { total: matches.length, offset: args.offset, returned: page.length, listings: page.map(summary) };
}

export function getListing(visible: PropertyView[], raw: unknown) {
  const args = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const id = args.id;
  if (typeof id !== "number" || !Number.isInteger(id)) throw new ToolInputError("id must be a whole number.");
  const listing = visible.find((item) => item.id === id);
  // Same answer for missing and hidden listings, so locked ones can't be probed.
  if (!listing) throw new ToolInputError(`Listing ${id} was not found or is not visible to this connector.`);
  return forConnector(listing);
}

type JsonRpcId = string | number | null;
type JsonRpcMessage = { jsonrpc?: unknown; id?: JsonRpcId; method?: unknown; params?: Record<string, unknown> };
export type McpDeps = { loadVisibleListings: () => Promise<PropertyView[]>; profileName: string };

const rpcResult = (id: JsonRpcId, result: unknown) => ({ jsonrpc: "2.0" as const, id, result });
const rpcError = (id: JsonRpcId, code: number, message: string) => ({ jsonrpc: "2.0" as const, id, error: { code, message } });

function toolText(value: unknown, isError = false) {
  return { content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }], isError };
}

async function handleOne(message: JsonRpcMessage, deps: McpDeps) {
  const isRequest = message && typeof message === "object" && "id" in message && message.id !== undefined;
  const id = isRequest ? (message.id as JsonRpcId) : null;
  if (!message || typeof message !== "object" || message.jsonrpc !== "2.0" || typeof message.method !== "string") {
    return rpcError(id, -32600, "Invalid request");
  }
  // Notifications (no id) never get a reply.
  if (!isRequest) return null;

  switch (message.method) {
    case "initialize": {
      const requested = String(message.params?.protocolVersion ?? "");
      return rpcResult(id, {
        protocolVersion: SUPPORTED_PROTOCOL_VERSIONS.includes(requested) ? requested : SUPPORTED_PROTOCOL_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: `Read-only access to CBD Property Marketplace listings, as seen by the profile "${deps.profileName}". Locked listings from other uploaders and fields their uploaders marked private are not included. This connector cannot add, edit or delete anything.`,
      });
    }
    case "ping":
      return rpcResult(id, {});
    case "tools/list":
      return rpcResult(id, { tools: TOOLS });
    case "tools/call": {
      const name = message.params?.name;
      const args = message.params?.arguments;
      if (name !== "search_listings" && name !== "get_listing") return rpcError(id, -32602, `Unknown tool: ${String(name)}`);
      try {
        const visible = await deps.loadVisibleListings();
        return rpcResult(id, toolText(name === "search_listings" ? searchListings(visible, args) : getListing(visible, args)));
      } catch (error) {
        if (error instanceof ToolInputError) return rpcResult(id, toolText(error.message, true));
        throw error;
      }
    }
    default:
      return rpcError(id, -32601, `Method not found: ${message.method}`);
  }
}

/** Handles one MCP POST body. Returns null when nothing needs sending back (notifications only). */
export async function handleMcpBody(body: unknown, deps: McpDeps) {
  if (Array.isArray(body)) {
    if (!body.length) return rpcError(null, -32600, "Invalid request");
    const replies = (await Promise.all(body.map((message) => handleOne(message, deps)))).filter(Boolean);
    return replies.length ? replies : null;
  }
  return handleOne(body as JsonRpcMessage, deps);
}
