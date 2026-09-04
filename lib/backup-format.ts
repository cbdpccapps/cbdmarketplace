export const BACKUP_FORMAT = "cbd-property-marketplace-backup";
export const BACKUP_VERSION = 1;

export type BackupPhotoRow = Record<string, unknown> & {
  id: number;
  filename: string;
  objectKey: string;
  backupPath?: string | null;
};

export type BackupManifest = {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  createdAt: string;
  createdBy: string;
  app: string;
  counts: {
    profiles: number;
    listings: number;
    listingPhotos: number;
    requirements: number;
    requirementPhotos: number;
  };
  profiles: Array<Record<string, unknown>>;
  listings: Array<Record<string, unknown>>;
  listingPhotos: BackupPhotoRow[];
  requirements: Array<Record<string, unknown>>;
  requirementPhotos: BackupPhotoRow[];
  warnings: string[];
};

export function safeBackupName(value: string) {
  return (
    value
      .replace(/[^a-zA-Z0-9._-]/g, "-")
      .replace(/-+/g, "-")
      .slice(-120) || "file"
  );
}

export function backupPhotoPath(
  kind: "listings" | "requirements",
  photo: { id: number; filename: string },
) {
  return `images/${kind}/${photo.id}-${safeBackupName(photo.filename)}`;
}
