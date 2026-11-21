import type { listings } from "@/db/schema";
import { listingParkingSlots } from "./parking";
import { listingUploaderLabel } from "./listing-permissions";
import { getRuntimeEnv } from "@/lib/runtime-env";
import { standardizeListing } from "./property-taxonomy";

export type ListingViewRow = typeof listings.$inferSelect & {
  photoId: number | null;
  photoMime?: string | null;
  videoId?: number | null;
};

/**
 * Shapes a listing row for one viewer. Private contact, commission and
 * internal-note fields are only returned to the listing's uploader unless the
 * uploader marked them as shared. Used by the website and the Claude connector
 * so both always apply the same privacy rules.
 */
export function toProperty(row: ListingViewRow, viewerProfileId: number, canEditAllListings = false, isAdmin = false) {
  const isOwner = row.ownerId === viewerProfileId || isAdmin;
  const std = standardizeListing(row);
  return {
    id: row.id,
    title: row.title,
    projectName: row.projectName,
    location: row.location,
    price: row.price,
    priceLabel: row.priceLabel,
    transaction: row.transaction,
    category: std.category || row.category,
    type: std.type || row.type,
    area: row.area,
    beds: row.beds ?? undefined,
    baths: row.baths ?? undefined,
    parking: listingParkingSlots(row),
    furnishing: row.furnishing,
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
    availability: row.availability,
    date: new Date(`${row.createdAt}Z`).toLocaleDateString("en-PH", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    createdAt: row.createdAt,
    owner: row.ownerName,
    uploadedBy: listingUploaderLabel(row.ownerId, row.ownerName, getRuntimeEnv().LISTING_UPLOADER_LABELS),
    canEdit: isOwner || canEditAllListings,
    canEditPrivate: isOwner,
    locked: row.isLocked,
    management: row.isManagement,
    relationship: row.listingRelationship,
    manager: row.listingManager || row.ownerName,
    exportManager: row.listingManager || "",
    status: row.listingStatus,
    marketOnline: row.marketOnline !== false,
    sample: row.isSample,
    image: row.photoId ? `${row.photoMime?.startsWith("video/")?"/api/videos":"/api/photos"}?id=${row.photoId}` : row.coverUrl,
    videoUrl: row.videoId ? `/api/videos?id=${row.videoId}` : "",
    missing: row.missingCount || undefined,
    description: row.description,
    rawText: row.rawText,
    ownerContact:
      !row.ownerContactPrivate || isOwner ? row.ownerContact : undefined,
    ownerContactPrivate:
      isOwner || !row.ownerContactPrivate ? row.ownerContactPrivate : undefined,
    commissionInfo:
      !row.commissionInfoPrivate || isOwner ? row.commissionInfo : undefined,
    commissionInfoPrivate:
      isOwner || !row.commissionInfoPrivate
        ? row.commissionInfoPrivate
        : undefined,
    internalNotes:
      !row.internalNotesPrivate || isOwner ? row.internalNotes : undefined,
    internalNotesPrivate:
      isOwner || !row.internalNotesPrivate
        ? row.internalNotesPrivate
        : undefined,
  };
}

export type PropertyView = ReturnType<typeof toProperty>;
