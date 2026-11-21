import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { listings } from '@/db/schema';
import { requireProfile } from '@/lib/auth';
import { standardizeListing } from '@/lib/property-taxonomy';
import { completeManagers, managerNames, managerPool } from '@/lib/listing-managers';

/**
 * One-time listing clean-up, admin only.
 * GET  /api/listings/standardize          -> preview of every change (nothing is saved)
 * POST /api/listings/standardize {apply:true} -> saves the same changes
 * Changes: standard category and property type, complete listing-manager names,
 * and every listing managed by Nichole Gregorio set to "Indirect Listing".
 */
const INDIRECT_MANAGERS = ['nichole gregorio'];

async function plan() {
  const db = getDb();
  const rows = await db.select({ id: listings.id, title: listings.title, category: listings.category, type: listings.type, rawText: listings.rawText, description: listings.description, listingManager: listings.listingManager, listingRelationship: listings.listingRelationship, isSample: listings.isSample }).from(listings);
  const pool = managerPool(rows.map(r => r.listingManager));
  const changes: { id: number; title: string; set: Record<string, string>; before: Record<string, string> }[] = [];
  for (const r of rows) {
    if (r.isSample) continue;
    const set: Record<string, string> = {}, before: Record<string, string> = {};
    const std = standardizeListing(r);
    if (std.category && std.category !== r.category) { set.category = std.category; before.category = r.category; }
    if (std.type && std.type !== r.type) { set.type = std.type; before.type = r.type; }
    const manager = r.listingManager ? completeManagers(r.listingManager, pool) : '';
    if (manager && manager !== r.listingManager) { set.listingManager = manager; before.listingManager = r.listingManager; }
    const names = managerNames(manager || r.listingManager).map(n => n.toLowerCase());
    if (names.some(n => INDIRECT_MANAGERS.includes(n)) && r.listingRelationship !== 'Indirect Listing') { set.listingRelationship = 'Indirect Listing'; before.listingRelationship = r.listingRelationship; }
    if (Object.keys(set).length) changes.push({ id: r.id, title: r.title.slice(0, 90), set, before });
  }
  const count = (k: string) => changes.filter(c => k in c.set).length;
  return { changes, summary: { listings: rows.length, changed: changes.length, category: count('category'), type: count('type'), manager: count('listingManager'), indirect: count('listingRelationship') } };
}

export async function GET(request: Request) {
  try {
    const profile = await requireProfile(request);
    if (!profile.isAdmin) return Response.json({ error: 'Admins only.' }, { status: 403 });
    return Response.json({ preview: true, ...(await plan()) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return error instanceof Response ? error : Response.json({ error: 'Unable to prepare the clean-up.' }, { status: 500 }); }
}

export async function POST(request: Request) {
  try {
    const profile = await requireProfile(request);
    if (!profile.isAdmin) return Response.json({ error: 'Admins only.' }, { status: 403 });
    const body = await request.json().catch(() => ({}));
    if (body.apply !== true) return Response.json({ error: 'Send {"apply":true} to save. Use GET to preview first.' }, { status: 400 });
    const { changes, summary } = await plan(), db = getDb();
    for (const c of changes) await db.update(listings).set(c.set).where(eq(listings.id, c.id));
    return Response.json({ applied: true, summary });
  } catch (error) { return error instanceof Response ? error : Response.json({ error: 'Clean-up failed part-way. Run it again: it only changes what still differs.' }, { status: 500 }); }
}
