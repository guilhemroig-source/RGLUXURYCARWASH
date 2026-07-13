import { cookies } from "next/headers";
import crypto from "crypto";

const COOKIE = "rg_member";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 jours
export const MAGIC_LINK_TTL_MS = 30 * 60 * 1000; // 30 minutes

function secret(): string {
  return process.env.AUTH_SECRET ?? "dev-insecure-secret";
}

// Jeton signé HMAC : payload.signature (payload = {cid, exp})
export function signToken(cid: string, ttlMs: number): string {
  const payload = Buffer.from(
    JSON.stringify({ cid, exp: Date.now() + ttlMs }),
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", secret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyToken(token: string): string | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = crypto
    .createHmac("sha256", secret())
    .update(payload)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const { cid, exp } = JSON.parse(
      Buffer.from(payload, "base64url").toString(),
    );
    if (typeof cid !== "string" || typeof exp !== "number") return null;
    if (Date.now() > exp) return null;
    return cid;
  } catch {
    return null;
  }
}

// À appeler depuis un Route Handler ou une Server Action uniquement.
export async function setMemberSession(cid: string): Promise<void> {
  const store = await cookies();
  store.set(COOKIE, signToken(cid, SESSION_TTL_MS), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearMemberSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function getMemberCustomerId(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token);
}
