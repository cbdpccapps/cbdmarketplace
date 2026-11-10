import { desc, eq, or } from "drizzle-orm";
import { getDb } from "@/db";
import { listings, profiles } from "@/db/schema";
import { normalizeProfileName } from "@/lib/auth";
import { handleMcpBody } from "@/lib/listings-mcp";
import { toProperty } from "@/lib/listing-view";
import { bearerToken, readMcpConfig, tokensMatch } from "@/lib/mcp-token";
import { getRuntimeEnv } from "@/lib/runtime-env";

// Read-only Claude connector. Switched off until MCP_ACCESS_TOKEN and
// MCP_PROFILE_NAME are set as runtime secrets. See docs/claude-connector.md.
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });

async function connectorProfile(request: Request) {
  const config = readMcpConfig(getRuntimeEnv());
  if (!config) return { error: json({ error: "The Claude connector is not set up on this site." }, 503) };
  const provided = bearerToken(request);
  if (!provided || !(await tokensMatch(provided, config.token))) {
    return { error: json({ error: "A valid connector token is required." }, 401, { "www-authenticate": 'Bearer realm="cbd-marketplace"' }) };
  }
  const [profile] = await getDb()
    .select({ id: profiles.id, name: profiles.name })
    .from(profiles)
    .where(eq(profiles.normalizedName, normalizeProfileName(config.profileName)))
    .limit(1);
  if (!profile) return { error: json({ error: "The connector's profile was not found." }, 503) };
  return { profile };
}

export async function POST(request: Request) {
  try {
    const auth = await connectorProfile(request);
    if (auth.error) return auth.error;
    const profile = auth.profile;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
    }

    const reply = await handleMcpBody(body, {
      profileName: profile.name,
      // Same visibility rule as the website: unlocked listings plus this profile's own.
      loadVisibleListings: async () => {
        const rows = await getDb()
          .select()
          .from(listings)
          .where(or(eq(listings.isLocked, false), eq(listings.ownerId, profile.id)))
          .orderBy(desc(listings.createdAt), desc(listings.id));
        return rows.map((row) => toProperty({ ...row, photoId: null }, profile.id));
      },
    });
    if (reply === null) return new Response(null, { status: 202 });
    return json(reply);
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("MCP connector error", error);
    return json({ jsonrpc: "2.0", id: null, error: { code: -32603, message: "Internal error" } }, 500);
  }
}

// This server only answers POST requests; it offers no event stream or sessions.
export function GET() {
  return json({ error: "Method not allowed" }, 405, { allow: "POST" });
}

export function DELETE() {
  return json({ error: "Method not allowed" }, 405, { allow: "POST" });
}
