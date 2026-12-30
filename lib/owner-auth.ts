import type { NextRequest } from "next/server";

/**
 * Owner portal access key. When RUMOH_OWNER_KEY is set, owner reads and writes
 * require the x-rumoh-key header. Public endpoints stay open for inquiries.
 */
export function ownerKeyConfigured(): boolean {
  return Boolean(process.env.RUMOH_OWNER_KEY);
}

export function isOwnerAuthorized(request: NextRequest): boolean {
  const expected = process.env.RUMOH_OWNER_KEY;
  if (!expected) return true;
  const given = request.headers.get("x-rumoh-key") ?? "";
  if (given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}
