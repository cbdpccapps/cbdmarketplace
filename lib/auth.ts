import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { appSettings, listings, profiles, sessions } from "@/db/schema";
import { getRuntimeEnv } from "@/lib/runtime-env";
import { hasListingEditorAccess } from "./listing-permissions";

const COOKIE_NAME = "cbd_profile_session";
const SESSION_DAYS = 14;
const PBKDF2_ITERATIONS = 10_000;

export type ProfileSession = { id: number; name: string; isAdmin: boolean; canEditAllListings?: boolean };

function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

function hexToBytes(hex: string) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let index = 0; index < bytes.length; index += 1)
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  return bytes;
}

export function normalizeProfileName(name: string) {
  return name
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("en");
}

async function derivePassword(password: string, salt: Uint8Array) {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: PBKDF2_ITERATIONS },
    material,
    256,
  );
  return bytesToHex(new Uint8Array(bits));
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { hash: await derivePassword(password, salt), salt: bytesToHex(salt) };
}

export async function verifyPassword(
  password: string,
  hash: string,
  salt: string,
) {
  const candidate = await derivePassword(password, hexToBytes(salt));
  if (candidate.length !== hash.length) return false;
  let different = 0;
  for (let index = 0; index < hash.length; index += 1)
    different |= candidate.charCodeAt(index) ^ hash.charCodeAt(index);
  return different === 0;
}

function cookieValue(request: Request) {
  const cookie = request.headers.get("cookie") ?? "";
  return (
    cookie
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${COOKIE_NAME}=`))
      ?.slice(COOKIE_NAME.length + 1) ?? null
  );
}

export async function getSessionProfile(
  request: Request,
): Promise<ProfileSession | null> {
  const token = cookieValue(request);
  if (!token) return null;
  const db = getDb();
  const [row] = await db
    .select({ id: profiles.id, name: profiles.name, isAdmin: profiles.isAdmin })
    .from(sessions)
    .innerJoin(profiles, eq(sessions.profileId, profiles.id))
    .where(
      and(
        eq(sessions.id, token),
        gt(sessions.expiresAt, new Date().toISOString()),
      ),
    )
    .limit(1);
  const resolved = row ? await resolveCombinedProfile(row) : null;
  return resolved ? { ...resolved, isAdmin: resolved.isAdmin || hasListingEditorAccess(resolved.id, getRuntimeEnv().ADMIN_PROFILE_IDS), canEditAllListings: resolved.isAdmin || hasListingEditorAccess(resolved.id, getRuntimeEnv().ADMIN_PROFILE_IDS) || hasListingEditorAccess(resolved.id, getRuntimeEnv().LISTING_EDITOR_PROFILE_IDS) } : null;
}

export async function requireProfile(request: Request) {
  const profile = await getSessionProfile(request);
  if (!profile)
    throw new Response(JSON.stringify({ error: "Profile sign-in required" }), {
      status: 401,
      headers: { "content-type": "application/json" },
    });
  return profile;
}

export async function requireAdminProfile(request: Request) {
  const profile = await requireProfile(request);
  if (!profile.isAdmin)
    throw new Response(
      JSON.stringify({
        error: "Only the website owner can use Backup & Restore.",
      }),
      { status: 403, headers: { "content-type": "application/json" } },
    );
  return profile;
}

export async function confirmAdminPassword(
  profile: ProfileSession,
  password: string,
) {
  const confirmed = await authenticateProfile(profile.name, password);
  if (!confirmed || confirmed.id !== profile.id)
    throw new Response(
      JSON.stringify({ error: "Incorrect owner profile password." }),
      { status: 401, headers: { "content-type": "application/json" } },
    );
}

export async function confirmBackupPassphrase(password: string) {
  const configuredPassphrase = getRuntimeEnv().BACKUP_PASSPHRASE;
  if (configuredPassphrase) {
    if (
      password.length !== configuredPassphrase.length ||
      !password.split("").every((character, index) =>
        character.charCodeAt(0) === configuredPassphrase.charCodeAt(index),
      )
    )
      throw new Response(
        JSON.stringify({ error: "Incorrect Backup & Restore passphrase." }),
        { status: 401, headers: { "content-type": "application/json" } },
      );
    return;
  }
  const [setting] = await getDb()
    .select()
    .from(appSettings)
    .where(eq(appSettings.key, "backup_passphrase"))
    .limit(1);
  if (
    !setting ||
    !(await verifyPassword(password, setting.valueHash, setting.valueSalt))
  )
    throw new Response(
      JSON.stringify({ error: "Incorrect Backup & Restore passphrase." }),
      { status: 401, headers: { "content-type": "application/json" } },
    );
}

export async function createProfileSession(profileId: number) {
  const token = crypto.randomUUID();
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await getDb()
    .insert(sessions)
    .values({ id: token, profileId, expiresAt: expires.toISOString() });
  return {
    token,
    cookie: `${COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 24 * 60 * 60}`,
  };
}

export async function deleteProfileSession(request: Request) {
  const token = cookieValue(request);
  if (token) await getDb().delete(sessions).where(eq(sessions.id, token));
}

export function clearSessionCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export async function registerProfile(name: string, password: string) {
  const normalizedName = normalizeProfileName(name);
  if (name.trim().length < 2)
    throw new Error("Please enter the employee’s full name.");
  if (password.length < 6)
    throw new Error("Password must contain at least 6 characters.");
  const db = getDb();
  const [existing] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.normalizedName, normalizedName))
    .limit(1);
  if (existing)
    throw new Error(
      "That profile name already exists. Please sign in instead.",
    );
  const [existingAdmin] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.isAdmin, true))
    .limit(1);
  const passwordData = await hashPassword(password);
  const [profile] = await db
    .insert(profiles)
    .values({
      name: name.trim(),
      normalizedName,
      passwordHash: passwordData.hash,
      passwordSalt: passwordData.salt,
      isAdmin: !existingAdmin,
    })
    .returning({
      id: profiles.id,
      name: profiles.name,
      isAdmin: profiles.isAdmin,
    });
  await db
    .update(listings)
    .set({ ownerId: profile.id })
    .where(
      and(
        isNull(listings.ownerId),
        sql`lower(${listings.ownerName}) = ${normalizedName}`,
      ),
    );
  return profile;
}

export async function authenticateProfile(name: string, password: string) {
  const [profile] = await getDb()
    .select()
    .from(profiles)
    .where(eq(profiles.normalizedName, normalizeProfileName(name)))
    .limit(1);
  if (
    !profile ||
    !(await verifyPassword(
      password,
      profile.passwordHash,
      profile.passwordSalt,
    ))
  )
    return null;
  const resolved = await resolveCombinedProfile(profile);
  return { id: resolved.id, name: resolved.name, isAdmin: resolved.isAdmin || hasListingEditorAccess(resolved.id, getRuntimeEnv().ADMIN_PROFILE_IDS), canEditAllListings: resolved.isAdmin || hasListingEditorAccess(resolved.id, getRuntimeEnv().ADMIN_PROFILE_IDS) || hasListingEditorAccess(resolved.id, getRuntimeEnv().LISTING_EDITOR_PROFILE_IDS) };
}

// Keep the former Claude password as a login alias; existing records remain intact.
async function resolveCombinedProfile<T extends ProfileSession>(profile: T): Promise<ProfileSession> {
  const env = getRuntimeEnv();
  if (!env.COMBINED_PROFILE_NAME || normalizeProfileName(profile.name) !== normalizeProfileName(env.COMBINED_PROFILE_ALIAS || '')) return profile;
  const [target] = await getDb().select({id:profiles.id,name:profiles.name,isAdmin:profiles.isAdmin}).from(profiles).where(eq(profiles.normalizedName, normalizeProfileName(env.COMBINED_PROFILE_NAME))).limit(1);
  return target || profile;
}

export async function openAdminAccount(code: string) {
  const env = getRuntimeEnv(), configured = env.ADMIN_ACCESS_CODE;
  if (!configured || code.length !== configured.length) return null;
  let mismatch = 0;
  for (let i=0;i<configured.length;i++) mismatch |= code.charCodeAt(i)^configured.charCodeAt(i);
  if (mismatch) return null;
  const db = getDb();
  const [target] = await db.select().from(profiles).where(eq(profiles.normalizedName, normalizeProfileName(env.COMBINED_PROFILE_NAME || ''))).limit(1);
  if (!target) throw new Error('Admin profile is not configured.');
  const [alias] = await db.select().from(profiles).where(eq(profiles.normalizedName, normalizeProfileName(env.COMBINED_PROFILE_ALIAS || ''))).limit(1);
  const raw = env.DB;
  // Atomic, repeatable ownership transfer. Do not delete profiles or stored files.
  const statements = [raw.prepare('UPDATE profiles SET is_admin = 1 WHERE id = ?').bind(target.id)];
  if (alias && alias.id !== target.id) {
    for (const table of ['listings','requirements']) statements.push(raw.prepare('UPDATE '+table+' SET owner_id = ?, owner_name = ? WHERE owner_id = ?').bind(target.id,target.name,alias.id));
    for (const table of ['listing_photos','requirement_photos']) statements.push(raw.prepare('UPDATE '+table+' SET owner_id = ? WHERE owner_id = ?').bind(target.id,alias.id));
    statements.push(raw.prepare('UPDATE sessions SET profile_id = ? WHERE profile_id = ?').bind(target.id,alias.id));
    statements.push(raw.prepare('INSERT OR IGNORE INTO duplicate_dismissals (profile_id,first_id,second_id) SELECT ?,first_id,second_id FROM duplicate_dismissals WHERE profile_id = ?').bind(target.id,alias.id));
    const serviceTable = await raw.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='business_service_cases'").first();
    if (serviceTable) statements.push(raw.prepare('UPDATE business_service_cases SET owner_id = ? WHERE owner_id = ?').bind(target.id,alias.id));
  }
  await raw.batch(statements);
  return {id:target.id,name:target.name,isAdmin:true,canEditAllListings:true};
}
