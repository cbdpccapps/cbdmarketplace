import {MAX_VIDEO_BYTES,VIDEO_TYPES,validVideoHeader} from "@/lib/listing-video";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  listingPhotos,
  listings,
  profiles,
  requirementPhotos,
  requirements,
} from "@/db/schema";
import {
  confirmBackupPassphrase,
  normalizeProfileName,
  requireAdminProfile,
} from "@/lib/auth";
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  safeBackupName,
} from "@/lib/backup-format";
import { getRuntimeEnv } from "@/lib/runtime-env";

const MAX_RECORD_BATCH = 25;
const MAX_IMAGE_BYTES = 700_000;

type RestoreRecord = Record<string, unknown>;

function fingerprint(...values: unknown[]) {
  return values
    .map((value) =>
      String(value ?? "")
        .trim()
        .toLowerCase(),
    )
    .join("|");
}

function restoreRecords(payload: RestoreRecord) {
  const records = payload.records;
  if (!Array.isArray(records) || records.length > MAX_RECORD_BATCH)
    throw new Response(
      JSON.stringify({
        error: `Restore batches may contain up to ${MAX_RECORD_BATCH} records.`,
      }),
      { status: 400, headers: { "content-type": "application/json" } },
    );
  return records as RestoreRecord[];
}

async function profileIdForOwnerName(ownerName: unknown, fallbackId: number) {
  const normalizedName = normalizeProfileName(String(ownerName || ""));
  if (!normalizedName) return fallbackId;
  const [profile] = await getDb()
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.normalizedName, normalizedName))
    .limit(1);
  return profile?.id ?? fallbackId;
}

async function restoreProfiles(records: RestoreRecord[]) {
  const db = getDb();
  let added = 0;
  let reused = 0;
  for (const imported of records) {
    const normalizedName = normalizeProfileName(
      String(imported.name || imported.normalizedName || ""),
    );
    if (!normalizedName) continue;
    const [existing] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.normalizedName, normalizedName))
      .limit(1);
    if (existing) {
      reused += 1;
      continue;
    }
    await db.insert(profiles).values({
      name: String(imported.name || "Restored profile"),
      normalizedName,
      passwordHash: String(imported.passwordHash || ""),
      passwordSalt: String(imported.passwordSalt || ""),
      isAdmin: false,
      createdAt: String(imported.createdAt || new Date().toISOString()),
    });
    added += 1;
  }
  return { added, reused };
}

async function restoreListings(records: RestoreRecord[], adminId: number) {
  const db = getDb();
  const mappings: Array<{ oldId: number; newId: number }> = [];
  let added = 0;
  let reused = 0;
  for (const imported of records) {
    const oldId = Number(imported.id);
    if (!Number.isInteger(oldId) || oldId <= 0) continue;
    const key = fingerprint(
      imported.ownerName,
      imported.title,
      imported.createdAt,
    );
    const currentRows = await db.select().from(listings);
    const existing = currentRows.find(
      (listing) =>
        fingerprint(listing.ownerName, listing.title, listing.createdAt) === key,
    );
    if (existing) {
      mappings.push({ oldId, newId: existing.id });
      reused += 1;
      continue;
    }
    const { id: _id, ownerId: _ownerId, ...values } =
      imported as typeof listings.$inferSelect;
    const [created] = await db
      .insert(listings)
      .values({
        ...values,
        ownerId: await profileIdForOwnerName(imported.ownerName, adminId),
        isSample: false,
      })
      .returning({ id: listings.id });
    mappings.push({ oldId, newId: created.id });
    added += 1;
  }
  return { added, reused, mappings };
}

async function restoreRequirements(records: RestoreRecord[], adminId: number) {
  const db = getDb();
  const mappings: Array<{ oldId: number; newId: number }> = [];
  let added = 0;
  let reused = 0;
  for (const imported of records) {
    const oldId = Number(imported.id);
    if (!Number.isInteger(oldId) || oldId <= 0) continue;
    const key = fingerprint(
      imported.ownerName,
      imported.client,
      imported.createdAt,
    );
    const currentRows = await db.select().from(requirements);
    const existing = currentRows.find(
      (requirement) =>
        fingerprint(
          requirement.ownerName,
          requirement.client,
          requirement.createdAt,
        ) === key,
    );
    if (existing) {
      mappings.push({ oldId, newId: existing.id });
      reused += 1;
      continue;
    }
    const { id: _id, ownerId: _ownerId, ...values } =
      imported as typeof requirements.$inferSelect;
    const [created] = await db
      .insert(requirements)
      .values({
        ...values,
        ownerId: await profileIdForOwnerName(imported.ownerName, adminId),
        isSample: false,
      })
      .returning({ id: requirements.id });
    mappings.push({ oldId, newId: created.id });
    added += 1;
  }
  return { added, reused, mappings };
}

function formString(form: FormData, key: string, fallback = "") {
  const value = form.get(key);
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

async function restoreImage(request: Request) {
  const admin = await requireAdminProfile(request);
  const form = await request.formData();
  await confirmBackupPassphrase(formString(form, "password"));
  const kind = formString(form, "kind");
  const targetId = Number(formString(form, "targetId"));
  const fileValue = form.get("photo");
  const file = fileValue instanceof File && fileValue.size ? fileValue : null;
  const video = file && kind === "listing" && VIDEO_TYPES.includes(file.type);
  if (!file || (!file.type.startsWith("image/") && !video))
    return Response.json(
      { error: "A valid image is required." },
      { status: 400 },
    );
  if(video && !await validVideoHeader(file)) return Response.json({error:"Invalid video."},{status:415});
  if (file.size > (video ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES))
    return Response.json(
      { error: "Restore image is too large after optimization." },
      { status: 413 },
    );
  if (!Number.isInteger(targetId) || targetId <= 0)
    return Response.json(
      { error: "Invalid restore record." },
      { status: 400 },
    );

  const db = getDb();
  const filename = formString(
    form,
    "filename",
    file.name || "restored-image.jpg",
  );
  const mimeType = file.type || formString(form, "mimeType", "image/jpeg");
  const category = formString(form, "category", "Restored image");
  const sortOrder = Math.max(
    0,
    Number(formString(form, "sortOrder", "0")) || 0,
  );
  const isCover = !video && formString(form, "isCover") === "true";

  if (kind === "listing") {
    const [target] = await db
      .select({ ownerId: listings.ownerId })
      .from(listings)
      .where(eq(listings.id, targetId))
      .limit(1);
    if (!target)
      return Response.json(
        { error: "Restored listing was not found." },
        { status: 404 },
      );
    const [existing] = await db
      .select()
      .from(listingPhotos)
      .where(
        and(
          eq(listingPhotos.listingId, targetId),
          eq(listingPhotos.filename, filename),
        ),
      )
      .limit(1);
    if (existing) {
      if (!(await getRuntimeEnv().BUCKET.head(existing.objectKey)))
        await getRuntimeEnv().BUCKET.put(existing.objectKey, file.stream(), {
          httpMetadata: { contentType: mimeType },
        });
      if (isCover) {
        await db
          .update(listingPhotos)
          .set({ isCover: false })
          .where(eq(listingPhotos.listingId, targetId));
        await db
          .update(listingPhotos)
          .set({ isCover: true })
          .where(eq(listingPhotos.id, existing.id));
      }
      return Response.json({ reused: true });
    }
    const ownerId = target.ownerId ?? admin.id;
    const objectKey = `private/${ownerId}/${targetId}/restored-${crypto.randomUUID()}-${safeBackupName(filename)}`;
    await getRuntimeEnv().BUCKET.put(objectKey, file.stream(), {
      httpMetadata: { contentType: mimeType },
    });
    try {
      if (isCover)
        await db
          .update(listingPhotos)
          .set({ isCover: false })
          .where(eq(listingPhotos.listingId, targetId));
      await db.insert(listingPhotos).values({
        listingId: targetId,
        ownerId,
        objectKey,
        filename,
        mimeType,
        category,
        sortOrder,
        isCover,
      });
    } catch (error) {
      await getRuntimeEnv().BUCKET.delete(objectKey);
      throw error;
    }
    return Response.json({ added: true });
  }

  if (kind === "requirement") {
    const [target] = await db
      .select({ ownerId: requirements.ownerId })
      .from(requirements)
      .where(eq(requirements.id, targetId))
      .limit(1);
    if (!target)
      return Response.json(
        { error: "Restored requirement was not found." },
        { status: 404 },
      );
    const [existing] = await db
      .select()
      .from(requirementPhotos)
      .where(
        and(
          eq(requirementPhotos.requirementId, targetId),
          eq(requirementPhotos.filename, filename),
        ),
      )
      .limit(1);
    if (existing) {
      if (!(await getRuntimeEnv().BUCKET.head(existing.objectKey)))
        await getRuntimeEnv().BUCKET.put(existing.objectKey, file.stream(), {
          httpMetadata: { contentType: mimeType },
        });
      if (isCover) {
        await db
          .update(requirementPhotos)
          .set({ isCover: false })
          .where(eq(requirementPhotos.requirementId, targetId));
        await db
          .update(requirementPhotos)
          .set({ isCover: true })
          .where(eq(requirementPhotos.id, existing.id));
      }
      return Response.json({ reused: true });
    }
    const ownerId = target.ownerId ?? admin.id;
    const objectKey = `private/${ownerId}/requirements/${targetId}/restored-${crypto.randomUUID()}-${safeBackupName(filename)}`;
    await getRuntimeEnv().BUCKET.put(objectKey, file.stream(), {
      httpMetadata: { contentType: mimeType },
    });
    try {
      if (isCover)
        await db
          .update(requirementPhotos)
          .set({ isCover: false })
          .where(eq(requirementPhotos.requirementId, targetId));
      await db.insert(requirementPhotos).values({
        requirementId: targetId,
        ownerId,
        objectKey,
        filename,
        mimeType,
        category,
        sortOrder,
        isCover,
      });
    } catch (error) {
      await getRuntimeEnv().BUCKET.delete(objectKey);
      throw error;
    }
    return Response.json({ added: true });
  }

  return Response.json(
    { error: "Unknown restore image type." },
    { status: 400 },
  );
}

export async function POST(request: Request) {
  try {
    if (
      (request.headers.get("content-type") || "").includes(
        "multipart/form-data",
      )
    )
      return await restoreImage(request);

    const admin = await requireAdminProfile(request);
    const payload = (await request.json()) as RestoreRecord;
    await confirmBackupPassphrase(String(payload.password || ""));
    const action = String(payload.action || "");
    if (action === "prepare") {
      if (
        payload.format !== BACKUP_FORMAT ||
        Number(payload.version) !== BACKUP_VERSION
      )
        return Response.json(
          { error: "This backup format is not supported." },
          { status: 400 },
        );
      return Response.json({ ready: true });
    }

    const records = restoreRecords(payload);
    if (action === "profiles")
      return Response.json(await restoreProfiles(records));
    if (action === "listings")
      return Response.json(await restoreListings(records, admin.id));
    if (action === "requirements")
      return Response.json(await restoreRequirements(records, admin.id));
    return Response.json(
      { error: "Unknown restore action." },
      { status: 400 },
    );
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to restore backup",
      },
      { status: 500 },
    );
  }
}
