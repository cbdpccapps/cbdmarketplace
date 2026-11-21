import { and, desc, eq, or, sql } from "drizzle-orm";
import { completeManagers, managerPool } from "@/lib/listing-managers";
import { getDb } from "@/db";
import { listingPhotos, listings } from "@/db/schema";
import { requireProfile } from "@/lib/auth";
import { logToGoogleSheets } from "@/lib/google-sheets";
import { getRuntimeEnv, runInBackground } from "@/lib/runtime-env";
import { toProperty } from "@/lib/listing-view";

function stringValue(form: FormData, key: string, fallback = "") {
  const value = form.get(key);
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function numberValue(form: FormData, key: string, fallback = 0) {
  const parsed = Number(stringValue(form, key));
  return Number.isFinite(parsed) ? parsed : fallback;
}

function booleanValue(form: FormData, key: string, fallback = false) {
  const value = form.get(key);
  if (typeof value !== "string") return fallback;
  return value === "true" || value === "1" || value === "on";
}

export async function GET(request: Request) {
  try {
    const profile = await requireProfile(request);
    const rows = await getDb()
      .select({ listing: listings, photoId: listingPhotos.id, photoMime:listingPhotos.mimeType, videoId:sql<number | null>`(select id from listing_photos v where v.listing_id = ${listings.id} and v.mime_type like 'video/%' order by v.is_cover desc, v.id asc limit 1)` })
      .from(listings)
      .leftJoin(
        listingPhotos,
        eq(listingPhotos.id, sql`(select cover.id from listing_photos cover where cover.listing_id = ${listings.id} order by case when cover.mime_type like 'image/%' then 0 else 1 end, cover.is_cover desc, cover.id asc limit 1)`),
      )
      .where(profile.isAdmin ? undefined : or(eq(listings.isLocked, false), eq(listings.ownerId, profile.id)))
      .orderBy(desc(listings.createdAt), desc(listings.id));
    const items = rows.map((row) =>
        toProperty({ ...row.listing, photoId: row.photoId, photoMime:row.photoMime, videoId:row.videoId }, profile.id, profile.canEditAllListings, profile.isAdmin),
      );
    // one spelling per listing manager ("Zyra Libiran" -> "Zyra Marie Libiran")
    const pool = managerPool(items.map((item) => item.manager));
    return Response.json({
      listings: items.map((item) => ({ ...item, manager: completeManagers(item.manager, pool) || item.manager, exportManager: item.exportManager ? completeManagers(item.exportManager, pool) : "" })),
    });
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to load listings",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const profile = await requireProfile(request);
    const form = await request.formData();
    const db = getDb();
    const [listing] = await db
      .insert(listings)
      .values({
        ownerId: profile.id,
        ownerName: profile.name,
        title: stringValue(form, "title", "Untitled property"),
        projectName: stringValue(form, "projectName").slice(0, 120),
        location: stringValue(form, "location", "Not provided"),
        price: numberValue(form, "price"),
        priceLabel: stringValue(form, "priceLabel", "Not provided"),
        transaction: stringValue(form, "transaction", "For Lease"),
        category: stringValue(form, "category", "Commercial"),
        type: stringValue(form, "type", "Not provided"),
        area: numberValue(form, "area"),
        beds: stringValue(form, "beds") ? numberValue(form, "beds") : null,
        baths: stringValue(form, "baths") ? numberValue(form, "baths") : null,
        parking: numberValue(form, "parking"),
        furnishing: stringValue(form, "furnishing", "Not provided"),
        intendedUse: stringValue(form, "intendedUse"),
        ceilingHeight: stringValue(form, "ceilingHeight")
          ? numberValue(form, "ceilingHeight")
          : null,
        truckAccess: stringValue(form, "truckAccess"),
        loadingBays: stringValue(form, "loadingBays")
          ? numberValue(form, "loadingBays")
          : null,
        powerRequirement: stringValue(form, "powerRequirement"),
        officeComponent: stringValue(form, "officeComponent"),
        floodFree: stringValue(form, "floodFree")
          ? booleanValue(form, "floodFree")
          : null,
        workstations: stringValue(form, "workstations")
          ? numberValue(form, "workstations")
          : null,
        privateRooms: stringValue(form, "privateRooms")
          ? numberValue(form, "privateRooms")
          : null,
        meetingRooms: stringValue(form, "meetingRooms")
          ? numberValue(form, "meetingRooms")
          : null,
        operatingHours: stringValue(form, "operatingHours"),
        backupPower: stringValue(form, "backupPower"),
        frontage: stringValue(form, "frontage"),
        floorLevel: stringValue(form, "floorLevel"),
        foodUseAllowed: stringValue(form, "foodUseAllowed")
          ? booleanValue(form, "foodUseAllowed")
          : null,
        availability: stringValue(form, "availability", "Not provided"),
        description: stringValue(form, "description"),
        rawText: stringValue(form, "rawText"),
        privateNotes: stringValue(form, "privateNotes"),
        ownerContact: stringValue(form, "ownerContact"),
        ownerContactPrivate: booleanValue(form, "ownerContactPrivate", true),
        commissionInfo: stringValue(form, "commissionInfo"),
        commissionInfoPrivate: booleanValue(
          form,
          "commissionInfoPrivate",
          true,
        ),
        internalNotes: stringValue(form, "internalNotes"),
        internalNotesPrivate: booleanValue(form, "internalNotesPrivate", true),
        missingCount: numberValue(form, "missingCount"),
        isLocked: booleanValue(form, "isLocked", true),
        isManagement: booleanValue(form, "isManagement"),
        listingRelationship: stringValue(
          form,
          "listingRelationship",
          "Direct to Owner",
        ),
        listingManager: stringValue(form, "listingManager", profile.name),
        listingStatus: "Active",
        isSample: false,
      })
      .returning();

    runInBackground(
      logToGoogleSheets({
        event: "property_listing_created",
        savedAt: listing.createdAt,
        recordId: listing.id,
        uploader: listing.ownerName,
        listingManager: listing.listingManager,
        relationship: listing.listingRelationship,
        status: listing.listingStatus,
        transaction: listing.transaction,
        category: listing.category,
        propertyType: listing.type,
        title: listing.title,
        location: listing.location,
        area: listing.area,
        bedrooms: listing.beds,
        bathrooms: listing.baths,
        parking: listing.parking,
        furnishing: listing.furnishing,
        availability: listing.availability,
        price: listing.price,
        priceLabel: listing.priceLabel,
        managementListing: listing.isManagement,
        description: listing.description,
      }),
    );
    return Response.json(
      { listing: toProperty({ ...listing, photoId: null }, profile.id) },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to save listing",
      },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const profile = await requireProfile(request);
    const payload = (await request.json()) as {
      id?: number;
      status?: string;
      action?: string;
      marketOnline?: boolean;
      changes?: Record<string, unknown>;
    };
    const id = Number(payload.id);
    if (!Number.isInteger(id) || id <= 0)
      return Response.json({ error: "Invalid listing" }, { status: 400 });
    const db = getDb();
    if (payload.action === "marketOnline") {
      const marketOnline = payload.marketOnline !== false;
      const [updated] = await db.update(listings)
        .set({ marketOnline })
        .where(and(eq(listings.id, id), profile.isAdmin ? undefined : or(eq(listings.isLocked, false), eq(listings.ownerId, profile.id))))
        .returning({ id: listings.id });
      if (!updated)
        return Response.json({ error: "Listing unavailable." }, { status: 404 });
      return Response.json({ updated: true, marketOnline });
    }
    if (!payload.action || payload.action === "status") {
      const status = String(payload.status || "");
      if (!["Active", "Reserved", "Leased", "Sold", "Inactive"].includes(status))
        return Response.json({ error: "Invalid listing status" }, { status: 400 });
      const [updated] = await db.update(listings)
        .set({ listingStatus: status })
        .where(and(eq(listings.id, id), profile.isAdmin ? undefined : or(eq(listings.isLocked, false), eq(listings.ownerId, profile.id))))
        .returning({ id: listings.id });
      if (!updated)
        return Response.json({ error: "Listing unavailable." }, { status: 404 });
      return Response.json({ updated: true, status });
    }
    const editScope = and(eq(listings.id, id), profile.canEditAllListings ? undefined : eq(listings.ownerId, profile.id));
    const [owned] = await db
      .select({ id: listings.id, ownerId: listings.ownerId })
      .from(listings)
      .where(editScope)
      .limit(1);
    if (!owned)
      return Response.json(
        { error: "Only the listing uploader can edit this listing." },
        { status: 403 },
      );

    if (payload.action === "address") {
      const location = payload.changes?.location;
      if (typeof location !== "string" || location.trim().length > 500)
        return Response.json({error:"Enter an address of up to 500 characters."},{status:400});
      const address = location.trim() || "Not provided";
      await db.update(listings).set({location:address}).where(editScope);
      return Response.json({id,location:address});
    }

    if (payload.action === "project-name") {
      const projectName = payload.changes?.projectName;
      if (typeof projectName !== "string" || projectName.trim().length > 120)
        return Response.json({ error: "Enter a project name of up to 120 characters." }, { status: 400 });
      await db.update(listings).set({ projectName: projectName.trim() })
        .where(editScope);
      return Response.json({ id, projectName: projectName.trim() });
    }

    if (payload.action === "edit") {
      const changes = payload.changes ?? {};
      const number = (key: string, fallback = 0) => {
        const value = Number(changes[key]);
        return Number.isFinite(value) ? value : fallback;
      };
      const optionalNumber = (key: string) =>
        changes[key] === "" ||
        changes[key] === null ||
        changes[key] === undefined
          ? null
          : number(key);
      const text = (key: string, fallback = "") =>
        typeof changes[key] === "string"
          ? String(changes[key]).trim()
          : fallback;
      const transaction = text("transaction", "For Lease");
      const category = text("category", "Commercial");
      if (!["For Lease", "For Sale"].includes(transaction))
        return Response.json({ error: "Invalid transaction" }, { status: 400 });
      if (
        ![
          "Residential",
          "Residential Condominium",
          "Office Space",
          "Commercial",
          "Warehouse",
          "Building",
          "House and Lot",
          "Lot Only",
          "Island",
          "Resort",
        ].includes(category)
      )
        return Response.json({ error: "Invalid category" }, { status: 400 });
      const missingCount = [
        "type",
        "location",
        "priceLabel",
        "furnishing",
        "availability",
      ].filter((key) => !text(key) || text(key) === "Not provided").length;
      const [listing] = await db
        .update(listings)
        .set({
          title: text("title", "Untitled property").slice(0, 140),
          ...(typeof changes.projectName === "string" ? { projectName: text("projectName").slice(0, 120) } : {}),
          location: text("location", "Not provided"),
          price: number("price"),
          priceLabel: text("priceLabel", "Not provided"),
          transaction,
          category,
          type: text("type", "Not provided"),
          area: number("area"),
          beds: optionalNumber("beds"),
          baths: optionalNumber("baths"),
          parking: number("parking"),
          furnishing: text("furnishing", "Not provided"),
          intendedUse: text("intendedUse"),
          ceilingHeight: optionalNumber("ceilingHeight"),
          truckAccess: text("truckAccess"),
          loadingBays: optionalNumber("loadingBays"),
          powerRequirement: text("powerRequirement"),
          officeComponent: text("officeComponent"),
          floodFree:
            changes.floodFree === "" ||
            changes.floodFree === null ||
            changes.floodFree === undefined
              ? null
              : changes.floodFree === true || changes.floodFree === "true",
          workstations: optionalNumber("workstations"),
          privateRooms: optionalNumber("privateRooms"),
          meetingRooms: optionalNumber("meetingRooms"),
          operatingHours: text("operatingHours"),
          backupPower: text("backupPower"),
          frontage: text("frontage"),
          floorLevel: text("floorLevel"),
          foodUseAllowed:
            changes.foodUseAllowed === "" ||
            changes.foodUseAllowed === null ||
            changes.foodUseAllowed === undefined
              ? null
              : changes.foodUseAllowed === true ||
                changes.foodUseAllowed === "true",
          availability: text("availability", "Not provided"),
          description: text("description"),
          rawText: text("rawText"),
          ...(owned.ownerId === profile.id || profile.isAdmin ? {
          ownerContact: text("ownerContact"),
          ownerContactPrivate: changes.ownerContactPrivate !== false,
          commissionInfo: text("commissionInfo"),
          commissionInfoPrivate: changes.commissionInfoPrivate !== false,
          internalNotes: text("internalNotes"),
          internalNotesPrivate: changes.internalNotesPrivate !== false,
          } : {}),
          isManagement: Boolean(changes.management),
          listingRelationship: text("relationship", "Direct to Owner"),
          listingManager: text("manager", profile.name),
          missingCount,
        })
        .where(editScope)
        .returning();
      const [photo] = await db
        .select({ id: listingPhotos.id, mimeType:listingPhotos.mimeType })
        .from(listingPhotos)
        .where(eq(listingPhotos.listingId, id))
        .orderBy(sql`case when ${listingPhotos.mimeType} like 'image/%' then 0 else 1 end`, desc(listingPhotos.isCover), listingPhotos.id)
        .limit(1);
      return Response.json({
        listing: toProperty(
          { ...listing, photoId: photo?.id ?? null,photoMime:photo?.mimeType },
          profile.id,
          profile.canEditAllListings,
          profile.isAdmin,
        ),
      });
    }

    return Response.json({ error: "Invalid listing action" }, { status: 400 });
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json(
      { error: "Unable to update listing status" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const profile = await requireProfile(request);
    const payload = (await request.json()) as { id?: number };
    const id = Number(payload.id);
    if (!Number.isInteger(id) || id <= 0)
      return Response.json({ error: "Invalid listing" }, { status: 400 });
    const db = getDb();
    const [owned] = await db
      .select({ id: listings.id })
      .from(listings)
      .where(and(eq(listings.id, id), eq(listings.ownerId, profile.id)))
      .limit(1);
    if (!owned)
      return Response.json(
        { error: "Only the listing owner can delete this listing." },
        { status: 403 },
      );
    const photos = await db
      .select({ objectKey: listingPhotos.objectKey })
      .from(listingPhotos)
      .where(eq(listingPhotos.listingId, id));
    for (const photo of photos)
      await getRuntimeEnv().BUCKET.delete(photo.objectKey);
    await db
      .delete(listings)
      .where(and(eq(listings.id, id), eq(listings.ownerId, profile.id)));
    return Response.json({ deleted: true });
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json(
      { error: "Unable to delete listing" },
      { status: 500 },
    );
  }
}
