import { authenticateProfile, createProfileSession } from "@/lib/auth";

export async function POST(request: Request) {
  const payload = await request.json() as { name?: string; password?: string };
  const profile = await authenticateProfile(payload.name ?? "", payload.password ?? "");
  if (!profile) return Response.json({ error: "Incorrect profile name or password." }, { status: 401 });
  const session = await createProfileSession(profile.id);
  return Response.json({ profile }, { headers: { "set-cookie": session.cookie } });
}
