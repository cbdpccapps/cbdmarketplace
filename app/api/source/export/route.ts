import { confirmBackupPassphrase, requireAdminProfile } from "@/lib/auth";
import {
  SOURCE_ARCHIVE_BASE64,
  SOURCE_ARCHIVE_CREATED_AT,
  SOURCE_ARCHIVE_FILENAME,
} from "@/lib/source-archive";

function decodeBase64(value: string) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1)
    bytes[index] = binary.charCodeAt(index);
  return bytes;
}

export async function POST(request: Request) {
  try {
    await requireAdminProfile(request);
    const payload = (await request.json()) as { password?: string };
    await confirmBackupPassphrase(String(payload.password || ""));
    return new Response(decodeBase64(SOURCE_ARCHIVE_BASE64), {
      headers: {
        "content-type": "application/zip",
        "content-disposition": `attachment; filename="${SOURCE_ARCHIVE_FILENAME}"`,
        "cache-control": "private, no-store",
        "x-source-created-at": SOURCE_ARCHIVE_CREATED_AT,
      },
    });
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to download source code",
      },
      { status: 500 },
    );
  }
}
