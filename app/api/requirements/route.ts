import {cleanPreferredProjects, extractRequirementPreferences, bedroomRange} from "@/lib/requirement-preferences";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { requirementPhotos, requirements } from "@/db/schema";
import { requireProfile } from "@/lib/auth";
import { logToGoogleSheets } from "@/lib/google-sheets";
import { getRuntimeEnv, runInBackground } from "@/lib/runtime-env";

function inferredNumber(text: string, pattern: RegExp) {
  const match = text.match(pattern);
  return match ? Number(match[1]) : null;
}

function toRequirement(
  row: typeof requirements.$inferSelect & { photoId: number | null },
  viewerProfileId: number,
) {
  const isOwner = row.ownerId === viewerProfileId;
  const source = `${row.unitRequirement} ${row.need} ${row.rawText}`;
  const range = bedroomRange({...row, rawText:source});
  return {
    id: row.id,
    client: row.client,
    need: row.need,
    transaction: row.transaction,
    category: row.category,
    type: row.type,
    location: row.location,
    unitRequirement: row.unitRequirement,
    size: row.sizeRequirement,
    furnishing: row.furnishing,
    bedrooms: range.min,
    bedroomsMax: range.max,
    preferredProjects: row.preferredProjects ?? extractRequirementPreferences(row.rawText || "").preferredProjects,
    bathrooms:
      row.bathrooms ??
      inferredNumber(
        source,
        /\b([0-9]+(?:\.[0-9]+)?)\s*(?:bathrooms?|baths?|toilets?|t\s*&\s*b)/i,
      ),
    parkingSpaces:
      row.parkingSpaces ??
      inferredNumber(
        source,
        /\b([0-9]+)\s*(?:parking(?:\s*slots?)?|car\s*parks?)/i,
      ),
    intendedUse: row.intendedUse,
    ceilingHeight: row.ceilingHeight,
    truckAccess: row.truckAccess,
    loadingBays: row.loadingBays,
    powerRequirement: row.powerRequirement,
    officeComponent: row.officeComponent,
    floodFree: row.floodFree,
    workstations: row.workstations,
    privateRooms: row.privateRooms,
    meetingRooms: row.meetingRooms,
    operatingHours: row.operatingHours,
    backupPower: row.backupPower,
    frontage: row.frontage,
    floorLevel: row.floorLevel,
    foodUseAllowed: row.foodUseAllowed,
    budget: row.budgetLabel,
    move: row.moveIn,
    leaseDuration: row.leaseDuration,
    notes: row.notes,
    rawText: row.rawText,
    clientContact:
      !row.clientContactPrivate || isOwner ? row.clientContact : undefined,
    clientContactPrivate:
      isOwner || !row.clientContactPrivate
        ? row.clientContactPrivate
        : undefined,
    internalNotes:
      !row.internalNotesPrivate || isOwner ? row.internalNotes : undefined,
    internalNotesPrivate:
      isOwner || !row.internalNotesPrivate
        ? row.internalNotesPrivate
        : undefined,
    image: row.photoId ? `/api/requirement-photos?id=${row.photoId}` : "",
    maxBudget: row.maxBudget,
    minArea: row.minArea,
    maxArea: row.maxArea,
    status: row.status,
    hot: row.isUrgent,
    management: row.isManagement,
    clientStatus: row.clientStatus,
    sample: row.isSample,
    owner: row.ownerName,
    createdAt: row.createdAt,
    date: new Date(`${row.createdAt}Z`).toLocaleDateString("en-PH", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    matches: 0,
  };
}

export async function GET(request: Request) {
  try {
    const profile = await requireProfile(request);
    const rows = await getDb()
      .select({ requirement: requirements, photoId: requirementPhotos.id })
      .from(requirements)
      .leftJoin(
        requirementPhotos,
        and(
          eq(requirementPhotos.requirementId, requirements.id),
          eq(requirementPhotos.isCover, true),
        ),
      )
      .orderBy(desc(requirements.createdAt), desc(requirements.id));
    return Response.json({
      requirements: rows.map((row) =>
        toRequirement({ ...row.requirement, photoId: row.photoId }, profile.id),
      ),
    });
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json(
      { error: "Unable to load requirements" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const profile = await requireProfile(request);
    const payload = (await request.json()) as Record<string, unknown>;
    const optionalNumber = (key: string) =>
      payload[key] === "" || payload[key] === null || payload[key] === undefined
        ? null
        : Number.isFinite(Number(payload[key]))
          ? Number(payload[key])
          : null;
    const optionalBoolean = (key: string) =>
      typeof payload[key] === "boolean" ? Boolean(payload[key]) : null;
    if (optionalNumber("bedrooms") != null && optionalNumber("bedroomsMax") != null && optionalNumber("bedroomsMax")! < optionalNumber("bedrooms")!) return Response.json({error:"Maximum bedrooms must be at least the minimum"},{status:400});
    const [row] = await getDb()
      .insert(requirements)
      .values({
        ownerId: profile.id,
        ownerName: profile.name,
        client: String(payload.client || "New client requirement"),
        need: String(payload.need || "Not provided"),
        transaction: String(payload.transaction || "For Lease"),
        category: String(payload.category || "Commercial"),
        type: String(payload.type || "Not provided"),
        location: String(payload.location || "Not provided"),
        unitRequirement: String(payload.unitRequirement || "Not provided"),
        sizeRequirement: String(payload.size || "Not provided"),
        furnishing: String(payload.furnishing || "Not provided"),
        bedrooms: optionalNumber("bedrooms"),
        bedroomsMax: optionalNumber("bedroomsMax"),
        preferredProjects: cleanPreferredProjects(payload.preferredProjects),
        bathrooms: optionalNumber("bathrooms"),
        parkingSpaces: optionalNumber("parkingSpaces"),
        intendedUse: String(payload.intendedUse || ""),
        ceilingHeight: optionalNumber("ceilingHeight"),
        truckAccess: String(payload.truckAccess || ""),
        loadingBays: optionalNumber("loadingBays"),
        powerRequirement: String(payload.powerRequirement || ""),
        officeComponent: String(payload.officeComponent || ""),
        floodFree: optionalBoolean("floodFree"),
        workstations: optionalNumber("workstations"),
        privateRooms: optionalNumber("privateRooms"),
        meetingRooms: optionalNumber("meetingRooms"),
        operatingHours: String(payload.operatingHours || ""),
        backupPower: String(payload.backupPower || ""),
        frontage: String(payload.frontage || ""),
        floorLevel: String(payload.floorLevel || ""),
        foodUseAllowed: optionalBoolean("foodUseAllowed"),
        minArea: payload.minArea ? Number(payload.minArea) : null,
        maxArea: payload.maxArea ? Number(payload.maxArea) : null,
        maxBudget: payload.maxBudget ? Number(payload.maxBudget) : null,
        budgetLabel: String(payload.budget || "Not provided"),
        moveIn: String(payload.move || "Not provided"),
        leaseDuration: String(payload.leaseDuration || "Not provided"),
        notes: String(payload.notes || "Not provided"),
        rawText: String(payload.rawText || ""),
        clientContact: String(payload.clientContact || ""),
        clientContactPrivate: payload.clientContactPrivate !== false,
        internalNotes: String(payload.internalNotes || ""),
        internalNotesPrivate: payload.internalNotesPrivate !== false,
        status: "Active",
        isUrgent: Boolean(payload.hot),
        isManagement: Boolean(payload.management),
        clientStatus: String(payload.clientStatus || "New Client"),
        isSample: false,
      })
      .returning();
    runInBackground(
      logToGoogleSheets({
        event: "client_requirement_created",
        savedAt: row.createdAt,
        recordId: row.id,
        uploader: row.ownerName,
        status: row.status,
        urgent: row.isUrgent,
        managementRequirement: row.isManagement,
        clientStatus: row.clientStatus,
        client: row.client,
        inquiry: row.transaction,
        category: row.category,
        propertyType: row.type,
        preferredLocation: row.location,
        unitRequirement: row.unitRequirement,
        sizeRequirement: row.sizeRequirement,
        furnishing: row.furnishing,
        budget: row.budgetLabel,
        targetMoveIn: row.moveIn,
        leaseDuration: row.leaseDuration,
        notes: row.notes,
      }),
    );
    return Response.json(
      { requirement: toRequirement({ ...row, photoId: null }, profile.id) },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json(
      { error: "Unable to save requirement" },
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
      changes?: Record<string, unknown>;
    };
    const id = Number(payload.id);
    if (!Number.isInteger(id) || id <= 0)
      return Response.json({ error: "Invalid requirement" }, { status: 400 });
    const db = getDb();
    const [owned] = await db
      .select({ id: requirements.id, preferredProjects: requirements.preferredProjects })
      .from(requirements)
      .where(and(eq(requirements.id, id), eq(requirements.ownerId, profile.id)))
      .limit(1);
    if (!owned)
      return Response.json(
        { error: "Only the requirement uploader can edit it." },
        { status: 403 },
      );

    if (payload.action === "edit") {
      const changes = payload.changes ?? {};
      const text = (key: string, fallback = "") =>
        typeof changes[key] === "string"
          ? String(changes[key]).trim()
          : fallback;
      const optionalNumber = (key: string) => {
        if (
          changes[key] === "" ||
          changes[key] === null ||
          changes[key] === undefined
        )
          return null;
        const value = Number(changes[key]);
        return Number.isFinite(value) ? value : null;
      };
      if (optionalNumber("bedrooms") != null && optionalNumber("bedroomsMax") != null && optionalNumber("bedroomsMax")! < optionalNumber("bedrooms")!) return Response.json({error:"Maximum bedrooms must be at least the minimum"},{status:400});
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
      const [requirement] = await db
        .update(requirements)
        .set({
          client: text("client", "New client requirement"),
          need: text("need", "Not provided"),
          transaction,
          category,
          type: text("type", "Not provided"),
          location: text("location", "Not provided"),
          unitRequirement: text("unitRequirement", "Not provided"),
          sizeRequirement: text("size", "Not provided"),
          furnishing: text("furnishing", "Not provided"),
          bedrooms: optionalNumber("bedrooms"),
          bedroomsMax: optionalNumber("bedroomsMax"),
          preferredProjects: changes.preferredProjects === undefined ? owned.preferredProjects : cleanPreferredProjects(changes.preferredProjects),
          bathrooms: optionalNumber("bathrooms"),
          parkingSpaces: optionalNumber("parkingSpaces"),
          intendedUse: text("intendedUse"),
          ceilingHeight: optionalNumber("ceilingHeight"),
          truckAccess: text("truckAccess"),
          loadingBays: optionalNumber("loadingBays"),
          powerRequirement: text("powerRequirement"),
          officeComponent: text("officeComponent"),
          floodFree:
            typeof changes.floodFree === "boolean" ? changes.floodFree : null,
          workstations: optionalNumber("workstations"),
          privateRooms: optionalNumber("privateRooms"),
          meetingRooms: optionalNumber("meetingRooms"),
          operatingHours: text("operatingHours"),
          backupPower: text("backupPower"),
          frontage: text("frontage"),
          floorLevel: text("floorLevel"),
          foodUseAllowed:
            typeof changes.foodUseAllowed === "boolean"
              ? changes.foodUseAllowed
              : null,
          minArea: optionalNumber("minArea"),
          maxArea: optionalNumber("maxArea"),
          maxBudget: optionalNumber("maxBudget"),
          budgetLabel: text("budget", "Not provided"),
          moveIn: text("move", "Not provided"),
          leaseDuration: text("leaseDuration", "Not provided"),
          notes: text("notes", "Not provided"),
          rawText: text("rawText"),
          clientContact: text("clientContact"),
          clientContactPrivate: changes.clientContactPrivate !== false,
          internalNotes: text("internalNotes"),
          internalNotesPrivate: changes.internalNotesPrivate !== false,
          isUrgent: Boolean(changes.hot),
          isManagement: Boolean(changes.management),
          clientStatus: text("clientStatus", "New Client"),
        })
        .where(
          and(eq(requirements.id, id), eq(requirements.ownerId, profile.id)),
        )
        .returning();
      const [photo] = await db
        .select({ id: requirementPhotos.id })
        .from(requirementPhotos)
        .where(
          and(
            eq(requirementPhotos.requirementId, id),
            eq(requirementPhotos.isCover, true),
          ),
        )
        .limit(1);
      return Response.json({
        requirement: toRequirement(
          { ...requirement, photoId: photo?.id ?? null },
          profile.id,
        ),
      });
    }

    const status = String(payload.status || "");
    const allowed = ["Active", "Paused", "Fulfilled", "Closed"];
    if (!allowed.includes(status))
      return Response.json(
        { error: "Invalid requirement status" },
        { status: 400 },
      );
    await db
      .update(requirements)
      .set({ status })
      .where(eq(requirements.id, id));
    return Response.json({ updated: true, status });
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json(
      { error: "Unable to update requirement status" },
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
      return Response.json({ error: "Invalid requirement" }, { status: 400 });
    const db = getDb();
    const [owned] = await db
      .select({ id: requirements.id, preferredProjects: requirements.preferredProjects })
      .from(requirements)
      .where(and(eq(requirements.id, id), eq(requirements.ownerId, profile.id)))
      .limit(1);
    if (!owned)
      return Response.json(
        { error: "Only the requirement owner can delete it." },
        { status: 403 },
      );
    const photos = await db
      .select({ objectKey: requirementPhotos.objectKey })
      .from(requirementPhotos)
      .where(eq(requirementPhotos.requirementId, id));
    for (const photo of photos)
      await getRuntimeEnv().BUCKET.delete(photo.objectKey);
    await db
      .delete(requirements)
      .where(
        and(eq(requirements.id, id), eq(requirements.ownerId, profile.id)),
      );
    return Response.json({ deleted: true });
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json(
      { error: "Unable to delete requirement" },
      { status: 500 },
    );
  }
}
