import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * A call token travels in the tool server URL of each Vapi call we start.
 * It is HMAC-signed with VAPI_WEBHOOK_SECRET, so the webhook can trust which
 * patient (if any) the call belongs to. Without a valid token, nothing private runs.
 */

export type CallToken = {
  /** Verified patient id, or null for an unverified phone caller. */
  pid: string | null;
  /** web = in-app call, outbound = "call my phone", phone = inbound call */
  ch: "web" | "outbound" | "phone";
  exp: number;
  phone?: string | null;
};

function secret(): string {
  const value = process.env.VAPI_WEBHOOK_SECRET;
  if (!value) throw new Error("VAPI_WEBHOOK_SECRET is not configured.");
  return value;
}

const b64 = (input: string | Buffer) => Buffer.from(input).toString("base64url");

export function signCallToken(token: Omit<CallToken, "exp">, ttlSeconds = 60 * 60): string {
  const body = b64(JSON.stringify({ ...token, exp: Math.floor(Date.now() / 1000) + ttlSeconds }));
  const sig = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyCallToken(raw: string | null | undefined): CallToken | null {
  if (!raw) return null;
  const [body, sig] = raw.split(".");
  if (!body || !sig) return null;
  const expected = createHmac("sha256", secret()).update(body).digest();
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const token = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as CallToken;
    if (!token.exp || token.exp < Date.now() / 1000) return null;
    return token;
  } catch {
    return null;
  }
}

/** Constant-time check of the shared secret Vapi sends for phone-number level webhooks. */
export function isSharedSecret(value: string | null | undefined): boolean {
  if (!value || !process.env.VAPI_WEBHOOK_SECRET) return false;
  const a = Buffer.from(value);
  const b = Buffer.from(process.env.VAPI_WEBHOOK_SECRET);
  return a.length === b.length && timingSafeEqual(a, b);
}
