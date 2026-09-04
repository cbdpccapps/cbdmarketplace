import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { requirementPhotos, requirements } from "@/db/schema";
import { getSessionProfile, requireProfile } from "@/lib/auth";
import { getRuntimeEnv } from "@/lib/runtime-env";

const MAX_DIRECT_UPLOAD_BYTES = 700_000;

function formString(form: FormData, key: string, fallback = "") {
  const value = form.get(key);
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const viewRequirementId = Number(url.searchParams.get("viewRequirementId"));
  if (viewRequirementId) {
    try {
      await requireProfile(request);
      const photos = await getDb()
        .select()
        .from(requirementPhotos)
        .where(eq(requirementPhotos.requirementId, viewRequirementId))
        .orderBy(asc(requirementPhotos.sortOrder), asc(requirementPhotos.id));
      return Response.json({
        photos: photos.map((photo) => ({
          id: photo.id,
          url: `/api/requirement-photos?id=${photo.id}`,
          filename: photo.filename,
          category: photo.category,
          sortOrder: photo.sortOrder,
          isCover: photo.isCover,
        })),
      });
    } catch (error) {
      if (error instanceof Response) return error;
      return Response.json(
        { error: "Unable to load requirement pictures" },
        { status: 500 },
      );
    }
  }
  const requirementId = Number(url.searchParams.get("requirementId"));
  if (requirementId) {
    try {
      const profile = await requireProfile(request);
      const db = getDb();
      const [owned] = await db.select({ id: requirements.id }).from(requirements).where(and(eq(requirements.id, requirementId), eq(requirements.ownerId, profile.id))).limit(1);
      if (!owned) return Response.json({ error: "Only the requirement uploader can manage images." }, { status: 403 });
      const photos = await db.select().from(requirementPhotos).where(eq(requirementPhotos.requirementId, requirementId)).orderBy(asc(requirementPhotos.sortOrder), asc(requirementPhotos.id));
      return Response.json({ photos: photos.map((photo) => ({ id: photo.id, url: `/api/requirement-photos?id=${photo.id}`, filename: photo.filename, category: photo.category, sortOrder: photo.sortOrder, isCover: photo.isCover })) });
    } catch (error) {
      if (error instanceof Response) return error;
      return Response.json({ error: "Unable to load requirement images" }, { status: 500 });
    }
  }

  const id = Number(url.searchParams.get("id"));
  if (!id) return new Response("Not found", { status: 404 });
  const profile = await getSessionProfile(request);
  if (!profile) return new Response("Profile sign-in required", { status: 401 });
  const [photo] = await getDb().select().from(requirementPhotos).where(eq(requirementPhotos.id, id)).limit(1);
  if (!photo) return new Response("Not found", { status: 404 });
  const object = await getRuntimeEnv().BUCKET.get(photo.objectKey);
  if (!object) return new Response("Not found", { status: 404 });
  return new Response(object.body, { headers: { "content-type": photo.mimeType, "cache-control": "private, max-age=3600" } });
}

export async function POST(request: Request) {
  try {
    const profile = await requireProfile(request);
    const form = await request.formData();
    const requirementId = Number(formString(form, "requirementId"));
    const sortOrder = Math.max(0, Number(formString(form, "sortOrder", "0")) || 0);
    const isCover = formString(form, "isCover") === "true";
    if (!Number.isInteger(requirementId) || requirementId <= 0) return Response.json({ error: "Invalid requirement" }, { status: 400 });
    const db = getDb();
    const [owned] = await db.select({ id: requirements.id }).from(requirements).where(and(eq(requirements.id, requirementId), eq(requirements.ownerId, profile.id))).limit(1);
    if (!owned) return Response.json({ error: "Only the requirement uploader can add images." }, { status: 403 });
    const value = form.get("photo");
    const file = value instanceof File && value.size > 0 ? value : null;
    if (!file) return Response.json({ error: "Choose an image to upload." }, { status: 400 });
    const mimeType = file.type || "application/octet-stream";
    if (!mimeType.startsWith("image/")) return Response.json({ error: "Only image files can be uploaded." }, { status: 415 });
    if (file.size > MAX_DIRECT_UPLOAD_BYTES) return Response.json({ error: "Image is still too large after optimization." }, { status: 413 });
    const filename = file.name || `requirement-image-${sortOrder + 1}.jpg`;
    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "-");
    const objectKey = `private/${profile.id}/requirements/${requirementId}/${crypto.randomUUID()}-${safeName}`;
    await getRuntimeEnv().BUCKET.put(objectKey, file.stream(), { httpMetadata: { contentType: mimeType } });
    try {
      if (isCover) await db.update(requirementPhotos).set({ isCover: false }).where(eq(requirementPhotos.requirementId, requirementId));
      const [photo] = await db.insert(requirementPhotos).values({ requirementId, ownerId: profile.id, objectKey, filename, mimeType, category: formString(form, "category", "Reference image"), sortOrder, isCover }).returning({ id: requirementPhotos.id });
      return Response.json({ photo: { id: photo.id, url: `/api/requirement-photos?id=${photo.id}`, isCover } }, { status: 201 });
    } catch (error) {
      await getRuntimeEnv().BUCKET.delete(objectKey);
      throw error;
    }
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json({ error: error instanceof Error ? error.message : "Unable to upload requirement image" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const profile = await requireProfile(request);
    const payload = await request.json() as { id?: number; isCover?: boolean; category?: string; sortOrder?: number };
    const id = Number(payload.id);
    if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Invalid image" }, { status: 400 });
    const db = getDb();
    const [owned] = await db.select({ requirementId: requirementPhotos.requirementId }).from(requirementPhotos).innerJoin(requirements, eq(requirementPhotos.requirementId, requirements.id)).where(and(eq(requirementPhotos.id, id), eq(requirements.ownerId, profile.id))).limit(1);
    if (!owned) return Response.json({ error: "Only the requirement uploader can edit images." }, { status: 403 });
    if (payload.isCover) await db.update(requirementPhotos).set({ isCover: false }).where(eq(requirementPhotos.requirementId, owned.requirementId));
    await db.update(requirementPhotos).set({
      ...(typeof payload.category === "string" ? { category: payload.category.trim() || "Reference image" } : {}),
      ...(Number.isFinite(Number(payload.sortOrder)) ? { sortOrder: Math.max(0, Number(payload.sortOrder)) } : {}),
      ...(typeof payload.isCover === "boolean" ? { isCover: payload.isCover } : {}),
    }).where(eq(requirementPhotos.id, id));
    return Response.json({ updated: true });
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json({ error: "Unable to update requirement image" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const profile = await requireProfile(request);
    const payload = await request.json() as { id?: number };
    const id = Number(payload.id);
    if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Invalid image" }, { status: 400 });
    const db = getDb();
    const [owned] = await db.select({ photo: requirementPhotos }).from(requirementPhotos).innerJoin(requirements, eq(requirementPhotos.requirementId, requirements.id)).where(and(eq(requirementPhotos.id, id), eq(requirements.ownerId, profile.id))).limit(1);
    if (!owned) return Response.json({ error: "Only the requirement uploader can delete images." }, { status: 403 });
    await getRuntimeEnv().BUCKET.delete(owned.photo.objectKey);
    await db.delete(requirementPhotos).where(eq(requirementPhotos.id, id));
    if (owned.photo.isCover) {
      const [next] = await db.select({ id: requirementPhotos.id }).from(requirementPhotos).where(eq(requirementPhotos.requirementId, owned.photo.requirementId)).orderBy(asc(requirementPhotos.sortOrder), asc(requirementPhotos.id)).limit(1);
      if (next) await db.update(requirementPhotos).set({ isCover: true }).where(eq(requirementPhotos.id, next.id));
    }
    return Response.json({ deleted: true });
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json({ error: "Unable to delete requirement image" }, { status: 500 });
  }
}
