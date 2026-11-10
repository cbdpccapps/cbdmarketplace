/** Shortest token accepted, so a weak secret can't switch the connector on. */
export const MIN_MCP_TOKEN_LENGTH = 32;

export type McpConfig = { token: string; profileName: string };

/** Returns the connector settings, or null when it is not fully set up. */
export function readMcpConfig(env: {
  MCP_ACCESS_TOKEN?: string;
  MCP_PROFILE_NAME?: string;
}): McpConfig | null {
  const token = env.MCP_ACCESS_TOKEN?.trim() ?? "";
  const profileName = env.MCP_PROFILE_NAME?.trim() ?? "";
  if (token.length < MIN_MCP_TOKEN_LENGTH || !profileName) return null;
  return { token, profileName };
}

export function bearerToken(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(\S+)\s*$/i.exec(header);
  return match ? match[1] : null;
}

async function sha256(value: string) {
  return new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
  );
}

/** Compares tokens without leaking how many characters matched. */
export async function tokensMatch(provided: string, expected: string) {
  const [a, b] = await Promise.all([sha256(provided), sha256(expected)]);
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) difference |= a[index] ^ b[index];
  return difference === 0;
}
