import { and, asc, eq, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { listings, profiles } from "@/db/schema";
import { getRuntimeEnv } from "@/lib/runtime-env";
import { requireProfile } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const currentProfile = await requireProfile(request);
    const rows = await getDb()
      .select({
        id: profiles.id,
        name: profiles.name,
        listings: sql<number>`count(${listings.id})`,
      })
      .from(profiles)
      .leftJoin(
        listings,
        and(
          eq(listings.ownerId, profiles.id),
          eq(listings.isSample, false),
          currentProfile.isAdmin ? undefined : or(eq(listings.isLocked, false), eq(listings.ownerId, currentProfile.id)),
        ),
      )
      .groupBy(profiles.id, profiles.name)
      .orderBy(asc(profiles.name));
    return Response.json({ profiles: rows.filter(row => row.name.toLowerCase() !== (getRuntimeEnv().COMBINED_PROFILE_ALIAS || "").toLowerCase()) });
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json({ error: "Unable to load profiles" }, { status: 500 });
  }
}
