import { SignJWT, jwtVerify } from "jose";

const COOKIE_NAME = "betiq_session";
const MAX_AGE_S = 60 * 60 * 24 * 30; // 30 days

export type SessionPayload = {
  sub: string; // user id
  email: string;
  role: "USER" | "ADMIN";
};

function secretKey(): Uint8Array {
  const s =
    process.env.SESSION_SECRET || "betiq-dev-session-secret-change-me!!";
  if (s.length < 32 && process.env.NODE_ENV === "production") {
    // Fail loudly rather than sign with a weak key.
    throw new Error("SESSION_SECRET must be at least 32 characters");
  }
  return new TextEncoder().encode(s.padEnd(32, "!"));
}

async function cookieStore() {
  // Dynamically import so the module graph never pulls `next/headers`
  // into a Client Component bundle. Only runs on the server.
  const { cookies } = await import("next/headers");
  return cookies();
}

export async function createSession(payload: SessionPayload): Promise<void> {
  const token = await new SignJWT({ email: payload.email, role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_S}s`)
    .sign(secretKey());

  const jar = await cookieStore();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_S,
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const jar = await cookieStore();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return {
      sub: String(payload.sub),
      email: String(payload.email ?? ""),
      role: (payload.role as "USER" | "ADMIN") ?? "USER",
    };
  } catch {
    return null;
  }
}

export async function destroySession(): Promise<void> {
  const jar = await cookieStore();
  jar.delete(COOKIE_NAME);
}
