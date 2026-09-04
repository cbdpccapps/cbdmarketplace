import { Zip, ZipDeflate, ZipPassThrough, strToU8 } from "fflate";
import { getDb } from "@/db";
import {
  listingPhotos,
  listings,
  profiles,
  requirementPhotos,
  requirements,
} from "@/db/schema";
import { confirmBackupPassphrase, requireAdminProfile } from "@/lib/auth";
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  backupPhotoPath,
  type BackupManifest,
} from "@/lib/backup-format";
import { getRuntimeEnv } from "@/lib/runtime-env";

function addZipFile(
  zip: Zip,
  filename: string,
  bytes: Uint8Array,
  compress = false,
) {
  const file = compress
    ? new ZipDeflate(filename, { level: 6 })
    : new ZipPassThrough(filename);
  zip.add(file);
  file.push(bytes, true);
}

export async function POST(request: Request) {
  try {
    const owner = await requireAdminProfile(request);
    const payload = (await request.json()) as { password?: string };
    await confirmBackupPassphrase(String(payload.password || ""));
    const db = getDb();
    const [
      profileRows,
      listingRows,
      listingPhotoRows,
      requirementRows,
      requirementPhotoRows,
    ] = await Promise.all([
      db.select().from(profiles),
      db.select().from(listings),
      db.select().from(listingPhotos),
      db.select().from(requirements),
      db.select().from(requirementPhotos),
    ]);
    const manifest: BackupManifest = {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      createdAt: new Date().toISOString(),
      createdBy: owner.name,
      app: "CBD Property Marketplace",
      counts: {
        profiles: profileRows.length,
        listings: listingRows.length,
        listingPhotos: listingPhotoRows.length,
        requirements: requirementRows.length,
        requirementPhotos: requirementPhotoRows.length,
      },
      profiles: profileRows,
      listings: listingRows,
      listingPhotos: listingPhotoRows.map((photo) => ({
        ...photo,
        backupPath: backupPhotoPath("listings", photo),
      })),
      requirements: requirementRows,
      requirementPhotos: requirementPhotoRows.map((photo) => ({
        ...photo,
        backupPath: backupPhotoPath("requirements", photo),
      })),
      warnings: [],
    };
    const bucket = getRuntimeEnv().BUCKET;
    const date = new Date().toISOString().slice(0, 10);
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        const zip = new Zip((error, chunk, final) => {
          if (error) return controller.error(error);
          if (chunk) controller.enqueue(chunk);
          if (final) controller.close();
        });
        void (async () => {
          try {
            for (const photo of manifest.listingPhotos) {
              const object = await bucket.get(String(photo.objectKey));
              if (!object) {
                photo.backupPath = null;
                manifest.warnings.push(
                  `Missing listing image: ${photo.filename}`,
                );
                continue;
              }
              addZipFile(
                zip,
                String(photo.backupPath),
                new Uint8Array(await object.arrayBuffer()),
              );
            }
            for (const photo of manifest.requirementPhotos) {
              const object = await bucket.get(String(photo.objectKey));
              if (!object) {
                photo.backupPath = null;
                manifest.warnings.push(
                  `Missing requirement image: ${photo.filename}`,
                );
                continue;
              }
              addZipFile(
                zip,
                String(photo.backupPath),
                new Uint8Array(await object.arrayBuffer()),
              );
            }
            addZipFile(
              zip,
              "manifest.json",
              strToU8(JSON.stringify(manifest, null, 2)),
              true,
            );
            zip.end();
          } catch (error) {
            zip.terminate();
            controller.error(error);
          }
        })();
      },
    });
    return new Response(stream, {
      headers: {
        "content-type": "application/zip",
        "content-disposition": `attachment; filename="CBD-property-marketplace-backup-${date}.zip"`,
        "cache-control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to create backup",
      },
      { status: 500 },
    );
  }
}
