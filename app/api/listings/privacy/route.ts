import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { listings } from "@/db/schema";
import { requireProfile } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const profile = await requireProfile(request);
    const payload = await request.json() as { id?: number; locked?: boolean };
    const [listing] = await getDb().update(listings).set({ isLocked: Boolean(payload.locked) }).where(and(eq(listings.id, Number(payload.id)), eq(listings.ownerId, profile.id))).returning({ id: listings.id, locked: listings.isLocked });
    if (!listing) return Response.json({ error: "Only the listing owner can change privacy." }, { status: 403 });
    return Response.json({ listing });
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json({ error: "Unable to update listing privacy" }, { status: 500 });
  }
}
