import { getSessionProfile } from "@/lib/auth";

export async function GET(request: Request) {
  const profile = await getSessionProfile(request);
  if (!profile) return Response.json({ profile: null }, { status: 401 });
  return Response.json({ profile });
}
