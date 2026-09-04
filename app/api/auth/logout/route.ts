import { clearSessionCookie, deleteProfileSession } from "@/lib/auth";

export async function POST(request: Request) {
  await deleteProfileSession(request);
  return Response.json({ ok: true }, { headers: { "set-cookie": clearSessionCookie() } });
}
