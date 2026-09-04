import { getRuntimeEnv } from "@/lib/runtime-env";

type SheetRecord = Record<string, string | number | boolean | null | undefined>;

export async function logToGoogleSheets(record: SheetRecord) {
  const webhookUrl = getRuntimeEnv().GOOGLE_SHEETS_WEBHOOK_URL;
  if (!webhookUrl) return false;
  try {
    const parsed = new URL(webhookUrl);
    if (parsed.protocol !== "https:" || parsed.hostname !== "script.google.com") return false;
    const response = await fetch(parsed.toString(), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(record),
      redirect: "follow",
    });
    return response.ok;
  } catch {
    return false;
  }
}
