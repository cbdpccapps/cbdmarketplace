import { sql } from "drizzle-orm";
import {
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const profiles = sqliteTable(
  "profiles",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    passwordHash: text("password_hash").notNull(),
    passwordSalt: text("password_salt").notNull(),
    isAdmin: integer("is_admin", { mode: "boolean" }).notNull().default(false),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("profiles_normalized_name_idx").on(table.normalizedName),
  ],
);

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    profileId: integer("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    expiresAt: text("expires_at").notNull(),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("sessions_profile_idx").on(table.profileId)],
);

export const appSettings = sqliteTable("app_settings", {
  key: text("key").primaryKey(),
  valueHash: text("value_hash").notNull(),
  valueSalt: text("value_salt").notNull(),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const listings = sqliteTable(
  "listings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    ownerId: integer("owner_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    ownerName: text("owner_name").notNull(),
    title: text("title").notNull(),
    projectName: text("project_name").notNull().default(""),
    location: text("location").notNull(),
    price: real("price").notNull().default(0),
    priceLabel: text("price_label").notNull().default("Not provided"),
    transaction: text("transaction").notNull().default("For Lease"),
    category: text("category").notNull().default("Commercial"),
    type: text("type").notNull().default("Not provided"),
    area: real("area").notNull().default(0),
    beds: integer("beds"),
    baths: integer("baths"),
    parking: integer("parking").notNull().default(0),
    furnishing: text("furnishing").notNull().default("Not provided"),
    intendedUse: text("intended_use").notNull().default(""),
    ceilingHeight: real("ceiling_height"),
    truckAccess: text("truck_access").notNull().default(""),
    loadingBays: integer("loading_bays"),
    powerRequirement: text("power_requirement").notNull().default(""),
    officeComponent: text("office_component").notNull().default(""),
    floodFree: integer("flood_free", { mode: "boolean" }),
    workstations: integer("workstations"),
    privateRooms: integer("private_rooms"),
    meetingRooms: integer("meeting_rooms"),
    operatingHours: text("operating_hours").notNull().default(""),
    backupPower: text("backup_power").notNull().default(""),
    frontage: text("frontage").notNull().default(""),
    floorLevel: text("floor_level").notNull().default(""),
    foodUseAllowed: integer("food_use_allowed", { mode: "boolean" }),
    availability: text("availability").notNull().default("Not provided"),
    coverUrl: text("cover_url").notNull().default(""),
    description: text("description").notNull().default(""),
    rawText: text("raw_text").notNull().default(""),
    privateNotes: text("private_notes").notNull().default(""),
    ownerContact: text("owner_contact").notNull().default(""),
    ownerContactPrivate: integer("owner_contact_private", { mode: "boolean" })
      .notNull()
      .default(true),
    commissionInfo: text("commission_info").notNull().default(""),
    commissionInfoPrivate: integer("commission_info_private", {
      mode: "boolean",
    })
      .notNull()
      .default(true),
    internalNotes: text("internal_notes").notNull().default(""),
    internalNotesPrivate: integer("internal_notes_private", { mode: "boolean" })
      .notNull()
      .default(true),
    missingCount: integer("missing_count").notNull().default(0),
    isLocked: integer("is_locked", { mode: "boolean" }).notNull().default(true),
    isManagement: integer("is_management", { mode: "boolean" })
      .notNull()
      .default(false),
    listingRelationship: text("listing_relationship")
      .notNull()
      .default("Direct to Owner"),
    listingManager: text("listing_manager").notNull().default(""),
    listingStatus: text("listing_status").notNull().default("Active"),
    marketOnline: integer("market_online", { mode: "boolean" })
      .notNull()
      .default(true),
    isSample: integer("is_sample", { mode: "boolean" })
      .notNull()
      .default(false),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("listings_owner_idx").on(table.ownerId),
    index("listings_location_idx").on(table.location),
    index("listings_locked_idx").on(table.isLocked),
  ],
);

export const listingPhotos = sqliteTable(
  "listing_photos",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    listingId: integer("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    ownerId: integer("owner_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    objectKey: text("object_key").notNull(),
    filename: text("filename").notNull(),
    mimeType: text("mime_type").notNull(),
    category: text("category").notNull().default("AI suggestion"),
    sortOrder: integer("sort_order").notNull().default(0),
    isCover: integer("is_cover", { mode: "boolean" }).notNull().default(false),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("listing_photos_listing_idx").on(table.listingId)],
);

export const requirements = sqliteTable(
  "requirements",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    ownerId: integer("owner_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    ownerName: text("owner_name").notNull(),
    client: text("client").notNull(),
    need: text("need").notNull(),
    transaction: text("transaction").notNull().default("For Lease"),
    category: text("category").notNull().default("Commercial"),
    type: text("type").notNull().default("Not provided"),
    location: text("location").notNull().default("Not provided"),
    unitRequirement: text("unit_requirement").notNull().default("Not provided"),
    sizeRequirement: text("size_requirement").notNull().default("Not provided"),
    furnishing: text("furnishing").notNull().default("Not provided"),
    bedrooms: integer("bedrooms"),
    bedroomsMax: integer("bedrooms_max"),
    preferredProjects: text("preferred_projects", { mode: "json" }).$type<string[]>(),
    bathrooms: real("bathrooms"),
    parkingSpaces: integer("parking_spaces"),
    intendedUse: text("intended_use").notNull().default(""),
    ceilingHeight: real("ceiling_height"),
    truckAccess: text("truck_access").notNull().default(""),
    loadingBays: integer("loading_bays"),
    powerRequirement: text("power_requirement").notNull().default(""),
    officeComponent: text("office_component").notNull().default(""),
    floodFree: integer("flood_free", { mode: "boolean" }),
    workstations: integer("workstations"),
    privateRooms: integer("private_rooms"),
    meetingRooms: integer("meeting_rooms"),
    operatingHours: text("operating_hours").notNull().default(""),
    backupPower: text("backup_power").notNull().default(""),
    frontage: text("frontage").notNull().default(""),
    floorLevel: text("floor_level").notNull().default(""),
    foodUseAllowed: integer("food_use_allowed", { mode: "boolean" }),
    minArea: real("min_area"),
    maxArea: real("max_area"),
    maxBudget: real("max_budget"),
    budgetLabel: text("budget_label").notNull().default("Not provided"),
    moveIn: text("move_in").notNull().default("Not provided"),
    leaseDuration: text("lease_duration").notNull().default("Not provided"),
    notes: text("notes").notNull().default("Not provided"),
    rawText: text("raw_text").notNull().default(""),
    clientContact: text("client_contact").notNull().default(""),
    clientContactPrivate: integer("client_contact_private", { mode: "boolean" })
      .notNull()
      .default(true),
    internalNotes: text("internal_notes").notNull().default(""),
    internalNotesPrivate: integer("internal_notes_private", { mode: "boolean" })
      .notNull()
      .default(true),
    status: text("status").notNull().default("Active"),
    isUrgent: integer("is_urgent", { mode: "boolean" })
      .notNull()
      .default(false),
    isManagement: integer("is_management", { mode: "boolean" })
      .notNull()
      .default(false),
    clientStatus: text("client_status").notNull().default("New Client"),
    isSample: integer("is_sample", { mode: "boolean" })
      .notNull()
      .default(false),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("requirements_location_idx").on(table.location),
    index("requirements_owner_idx").on(table.ownerId),
  ],
);

export const requirementPhotos = sqliteTable(
  "requirement_photos",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    requirementId: integer("requirement_id")
      .notNull()
      .references(() => requirements.id, { onDelete: "cascade" }),
    ownerId: integer("owner_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    objectKey: text("object_key").notNull(),
    filename: text("filename").notNull(),
    mimeType: text("mime_type").notNull(),
    category: text("category").notNull().default("Reference image"),
    sortOrder: integer("sort_order").notNull().default(0),
    isCover: integer("is_cover", { mode: "boolean" }).notNull().default(false),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("requirement_photos_requirement_idx").on(table.requirementId),
  ],
);

export const duplicateDismissals = sqliteTable('duplicate_dismissals', {
  id: integer('id').primaryKey({autoIncrement:true}),
  profileId: integer('profile_id').references(()=>profiles.id,{onDelete:'cascade'}),
  firstId: integer('first_id').references(()=>listings.id,{onDelete:'cascade'}),
  secondId: integer('second_id').references(()=>listings.id,{onDelete:'cascade'}),
}, table=>[uniqueIndex('duplicate_dismissals_pair_idx').on(table.profileId,table.firstId,table.secondId)]);
