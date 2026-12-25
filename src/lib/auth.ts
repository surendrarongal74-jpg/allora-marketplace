import { createRemoteJWKSet, jwtVerify } from "jose";
import type { NextRequest } from "next/server";

export type AlloraIdentity = { sub: string; role?: string; email?: string };

let jwks: ReturnType<typeof createRemoteJWKSet> | undefined;

async function verifyIdentity(token: string): Promise<AlloraIdentity | null> {
  try {
    const secret = process.env.ALLORA_JWT_SECRET;
    const issuer = process.env.ALLORA_JWT_ISSUER;
    const audience = process.env.ALLORA_JWT_AUDIENCE;
    const key = process.env.ALLORA_JWKS_URL
      ? (jwks ??= createRemoteJWKSet(new URL(process.env.ALLORA_JWKS_URL)))
      : secret
        ? new TextEncoder().encode(secret)
        : null;
    if (!key) return null;

    const { payload } = await jwtVerify(token, key, {
      ...(issuer ? { issuer } : {}),
      ...(audience ? { audience } : {}),
    });
    if (typeof payload.sub !== "string" || !payload.sub) return null;
    return {
      sub: payload.sub,
      role: typeof payload.role === "string" ? payload.role : undefined,
      email: typeof payload.email === "string" ? payload.email : undefined,
    };
  } catch {
    return null;
  }
}

export async function getIdentity(request: NextRequest) {
  const value = request.headers.get("authorization");
  if (!value?.startsWith("Bearer ")) return null;
  return verifyIdentity(value.slice(7));
}

export async function requirePublisher(request: NextRequest) {
  const identity = await getIdentity(request);
  if (!identity) return { identity: null, response: Response.json({ error: "Valid ALLORA sign-in required." }, { status: 401 }) };
  return { identity, response: null };
}

export async function requireAdmin(request: NextRequest) {
  const result = await requirePublisher(request);
  if (!result.identity) return result;
  if (result.identity.role !== "marketplace_admin" && result.identity.role !== "admin") {
    return { identity: null, response: Response.json({ error: "Marketplace administrator access required." }, { status: 403 }) };
  }
  return result;
}
