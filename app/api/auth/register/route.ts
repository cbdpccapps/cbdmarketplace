import { createProfileSession, registerProfile } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const payload = await request.json() as { name?: string; password?: string };
    const profile = await registerProfile(payload.name ?? "", payload.password ?? "");
    const session = await createProfileSession(profile.id);
    return Response.json({ profile }, { status: 201, headers: { "set-cookie": session.cookie } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to create profile" }, { status: 400 });
  }
}
