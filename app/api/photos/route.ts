import { and, asc, eq, notLike } from "drizzle-orm";
import { getDb } from "@/db";
import { listingPhotos, listings } from "@/db/schema";
import { getSessionProfile, requireProfile } from "@/lib/auth";
import { getRuntimeEnv } from "@/lib/runtime-env";
import {createCardThumbnail,thumbnailKey} from '@/lib/photo-thumbnail';

const MAX_DIRECT_UPLOAD_BYTES = 700_000;
const MAX_REMOTE_IMAGE_BYTES = 8_000_000;

function formString(form: FormData, key: string, fallback = "") {
  const value = form.get(key);
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const viewListingId = Number(url.searchParams.get("viewListingId"));
  if (viewListingId) {
    try {
      const profile = await requireProfile(request);
      const db = getDb();
      const [listing] = await db
        .select({ ownerId: listings.ownerId, locked: listings.isLocked })
        .from(listings)
        .where(eq(listings.id, viewListingId))
        .limit(1);
      if (!listing)
        return Response.json({ error: "Listing not found." }, { status: 404 });
      if (listing.locked && listing.ownerId !== profile.id && !profile.canEditAllListings)
        return Response.json(
          { error: "This listing’s pictures are private." },
          { status: 403 },
        );
      const photos = await db
        .select()
        .from(listingPhotos)
        .where(and(eq(listingPhotos.listingId, viewListingId),notLike(listingPhotos.mimeType,"video/%")))
        .orderBy(asc(listingPhotos.sortOrder), asc(listingPhotos.id));
      return Response.json({
        photos: photos.map((photo) => ({
          id: photo.id,
          url: `/api/photos?id=${photo.id}`,
          filename: photo.filename,
          category: photo.category,
          sortOrder: photo.sortOrder,
          isCover: photo.isCover,
        })),
      });
    } catch (error) {
      if (error instanceof Response) return error;
      return Response.json(
        { error: "Unable to load listing pictures" },
        { status: 500 },
      );
    }
  }
  const listingId = Number(url.searchParams.get("listingId"));
  if (listingId) {
    try {
      const profile = await requireProfile(request);
      const db = getDb();
      const [owned] = await db.select({ id: listings.id }).from(listings).where(and(eq(listings.id, listingId), (profile.canEditAllListings ? undefined : eq(listings.ownerId, profile.id)))).limit(1);
      if (!owned) return Response.json({ error: "Only the listing uploader can manage photos." }, { status: 403 });
      const photos = await db.select().from(listingPhotos).where(and(eq(listingPhotos.listingId, listingId),notLike(listingPhotos.mimeType,"video/%"))).orderBy(asc(listingPhotos.sortOrder), asc(listingPhotos.id));
      return Response.json({ photos: photos.map((photo) => ({ id: photo.id, url: `/api/photos?id=${photo.id}`, filename: photo.filename, category: photo.category, sortOrder: photo.sortOrder, isCover: photo.isCover })) });
    } catch (error) {
      if (error instanceof Response) return error;
      return Response.json({ error: "Unable to load listing photos" }, { status: 500 });
    }
  }
  const id = Number(url.searchParams.get("id"));
  if (!id) return new Response("Not found", { status: 404 });
  const [row] = await getDb().select({ photo: listingPhotos, locked: listings.isLocked, ownerId: listings.ownerId }).from(listingPhotos).innerJoin(listings, eq(listingPhotos.listingId, listings.id)).where(eq(listingPhotos.id, id)).limit(1);
  if (!row) return new Response("Not found", { status: 404 });
  const profile = await getSessionProfile(request);
  if (row.locked && profile?.id !== row.ownerId && !profile?.canEditAllListings) return new Response("Private photo", { status: 403 });
  const headers={"content-type":row.photo.mimeType,"cache-control":row.locked?"private, no-store":"public, max-age=3600"};
  const bucket=getRuntimeEnv().BUCKET;
  if(url.searchParams.get('size')==='card'){
    const cached=await bucket.get(thumbnailKey(row.photo.objectKey));
    if(cached)return new Response(cached.body,{headers:{...headers,'content-type':cached.httpMetadata?.contentType||row.photo.mimeType}});
    const original=await bucket.get(row.photo.objectKey);
    if(!original)return new Response('Not found',{status:404});
    const bytes=new Uint8Array(await original.arrayBuffer());
    const thumbnail=createCardThumbnail(bytes,row.photo.mimeType);
    const result=thumbnail||bytes,contentType=thumbnail?'image/jpeg':row.photo.mimeType;
    // Cache fallbacks too, so unsupported formats are never repeatedly decoded.
    await bucket.put(thumbnailKey(row.photo.objectKey),result,{httpMetadata:{contentType}});
    return new Response(result,{headers:{...headers,'content-type':contentType}});
  }
  const object = await getRuntimeEnv().BUCKET.get(row.photo.objectKey);
  if (!object) return new Response("Not found", { status: 404 });
  return new Response(object.body, { headers: { "content-type": row.photo.mimeType, "cache-control": row.locked ? "private, no-store" : "public, max-age=3600" } });
}

export async function POST(request: Request) {
  try {
    const profile = await requireProfile(request);
    const form = await request.formData();
    const listingId = Number(formString(form, "listingId"));
    const sortOrder = Math.max(0, Number(formString(form, "sortOrder", "0")) || 0);
    const isCover = formString(form, "isCover") === "true";
    if (!Number.isInteger(listingId) || listingId <= 0) return Response.json({ error: "Invalid listing" }, { status: 400 });

    const db = getDb();
    const [owned] = await db.select({ id: listings.id }).from(listings).where(and(eq(listings.id, listingId), (profile.canEditAllListings ? undefined : eq(listings.ownerId, profile.id)))).limit(1);
    if (!owned) return Response.json({ error: "Only the listing uploader can add photos." }, { status: 403 });

    const fileValue = form.get("photo");
    const file = fileValue instanceof File && fileValue.size > 0 ? fileValue : null;
    const remoteUrl = formString(form, "remoteUrl");
    let filename = file?.name || `property-photo-${sortOrder + 1}.jpg`;
    let mimeType = file?.type || "image/jpeg";
    let body: ReadableStream | ArrayBuffer;

    if (file) {
      if (!mimeType.startsWith("image/")) return Response.json({ error: "Only image files can be uploaded." }, { status: 415 });
      if (file.size > MAX_DIRECT_UPLOAD_BYTES) return Response.json({ error: "Photo is still too large after optimization." }, { status: 413 });
      body = file.stream();
    } else if (remoteUrl) {
      let parsed: URL;
      try {
        parsed = new URL(remoteUrl);
      } catch {
        return Response.json({ error: "Invalid remote photo URL." }, { status: 400 });
      }
      if (parsed.protocol !== "https:") return Response.json({ error: "Remote photos must use HTTPS." }, { status: 400 });
      const response = await fetch(parsed.toString(), { redirect: "follow", signal: AbortSignal.timeout(12_000) });
      if (!response.ok) return Response.json({ error: "Remote photo could not be downloaded." }, { status: 422 });
      const declaredSize = Number(response.headers.get("content-length") || "0");
      if (declaredSize > MAX_REMOTE_IMAGE_BYTES) return Response.json({ error: "Remote photo is too large." }, { status: 413 });
      mimeType = response.headers.get("content-type")?.split(";")[0] || "image/jpeg";
      if (!mimeType.startsWith("image/")) return Response.json({ error: "Remote URL did not return an image." }, { status: 415 });
      const bytes = await response.arrayBuffer();
      if (bytes.byteLength > MAX_REMOTE_IMAGE_BYTES) return Response.json({ error: "Remote photo is too large." }, { status: 413 });
      body = bytes;
      filename = parsed.pathname.split("/").pop()?.slice(-100) || filename;
    } else {
      return Response.json({ error: "Choose a photo to upload." }, { status: 400 });
    }

    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "-");
    const objectKey = `private/${profile.id}/${listingId}/${crypto.randomUUID()}-${safeName}`;
    await getRuntimeEnv().BUCKET.put(objectKey, body, { httpMetadata: { contentType: mimeType } });
    try {
      if (isCover) await db.update(listingPhotos).set({ isCover: false }).where(eq(listingPhotos.listingId, listingId));
      const [photo] = await db.insert(listingPhotos).values({
        listingId,
        ownerId: profile.id,
        objectKey,
        filename,
        mimeType,
        category: formString(form, "category", "AI suggestion"),
        sortOrder,
        isCover,
      }).returning({ id: listingPhotos.id });
      return Response.json({ photo: { id: photo.id, url: `/api/photos?id=${photo.id}`, isCover } }, { status: 201 });
    } catch (error) {
      await getRuntimeEnv().BUCKET.delete(objectKey);
      throw error;
    }
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json({ error: error instanceof Error ? error.message : "Unable to upload photo" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const profile = await requireProfile(request);
    const payload = await request.json() as { id?: number; isCover?: boolean; category?: string; sortOrder?: number };
    const id = Number(payload.id);
    if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Invalid photo" }, { status: 400 });
    const db = getDb();
    const [owned] = await db.select({ listingId: listingPhotos.listingId, mimeType:listingPhotos.mimeType }).from(listingPhotos).innerJoin(listings, eq(listingPhotos.listingId, listings.id)).where(and(eq(listingPhotos.id, id), (profile.canEditAllListings ? undefined : eq(listings.ownerId, profile.id)))).limit(1);
    if (!owned) return Response.json({ error: "Only the listing uploader can edit photos." }, { status: 403 });
    if (payload.isCover && owned.mimeType.startsWith("video/")) return Response.json({error:"Choose a photo as the cover."},{status:400});
    if (payload.isCover) await db.update(listingPhotos).set({ isCover: false }).where(eq(listingPhotos.listingId, owned.listingId));
    await db.update(listingPhotos).set({
      ...(typeof payload.category === "string" ? { category: payload.category.trim() || "AI suggestion" } : {}),
      ...(Number.isFinite(Number(payload.sortOrder)) ? { sortOrder: Math.max(0, Number(payload.sortOrder)) } : {}),
      ...(typeof payload.isCover === "boolean" ? { isCover: payload.isCover } : {}),
    }).where(eq(listingPhotos.id, id));
    return Response.json({ updated: true });
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json({ error: "Unable to update photo" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const profile = await requireProfile(request);
    const payload = await request.json() as { id?: number };
    const id = Number(payload.id);
    if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Invalid photo" }, { status: 400 });
    const db = getDb();
    const [owned] = await db.select({ photo: listingPhotos }).from(listingPhotos).innerJoin(listings, eq(listingPhotos.listingId, listings.id)).where(and(eq(listingPhotos.id, id), (profile.canEditAllListings ? undefined : eq(listings.ownerId, profile.id)))).limit(1);
    if (!owned) return Response.json({ error: "Only the listing uploader can delete photos." }, { status: 403 });
    await getRuntimeEnv().BUCKET.delete(owned.photo.objectKey);
    await getRuntimeEnv().BUCKET.delete(thumbnailKey(owned.photo.objectKey));
    await db.delete(listingPhotos).where(eq(listingPhotos.id, id));
    if (owned.photo.isCover) {
      const [next] = await db.select({ id: listingPhotos.id }).from(listingPhotos).where(and(eq(listingPhotos.listingId, owned.photo.listingId),notLike(listingPhotos.mimeType,"video/%"))).orderBy(asc(listingPhotos.sortOrder), asc(listingPhotos.id)).limit(1);
      if (next) await db.update(listingPhotos).set({ isCover: true }).where(eq(listingPhotos.id, next.id));
    }
    return Response.json({ deleted: true });
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json({ error: "Unable to delete photo" }, { status: 500 });
  }
}
