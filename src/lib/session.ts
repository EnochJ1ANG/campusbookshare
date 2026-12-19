import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "cbs_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type SessionRole = "STUDENT" | "ADMIN";

export interface SessionPayload {
  sub: string;
  role: SessionRole;
  email: string;
  name: string;
  matricNo: string;
}

function getSecretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET || "campus-book-share-usm-cat304-dev-secret-2026";
  return new TextEncoder().encode(secret);
}

/**
 * Edge-safe HS256 JWT signer using `jose`.
 * Safe to import from Next.js Middleware as well as Node.js routes.
 */
export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    role: payload.role,
    email: payload.email,
    name: payload.name,
    matricNo: payload.matricNo,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

/**
 * Edge-safe HS256 JWT verifier using `jose`.
 * Returns null on missing, malformed, expired, or tampered tokens.
 */
export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
    });
    if (
      typeof payload.sub !== "string" ||
      (payload.role !== "STUDENT" && payload.role !== "ADMIN") ||
      typeof payload.email !== "string" ||
      typeof payload.name !== "string" ||
      typeof payload.matricNo !== "string"
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      role: payload.role,
      email: payload.email,
      name: payload.name,
      matricNo: payload.matricNo,
    };
  } catch {
    return null;
  }
}
