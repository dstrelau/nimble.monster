import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { IMAGE_RENDER_COOKIE } from "@/lib/entity-image-renderer";

const TOKEN_LIFETIME_MS = 7 * 60_000; // Includes renderer wake-up and queue time.

function sign(secret: string, path: string, expiresAt: string) {
  return createHmac("sha256", secret)
    .update(`private-image-render:${expiresAt}:${path}`)
    .digest("base64url");
}

export function createPrivateImageRenderToken(path: string): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("Private image rendering requires AUTH_SECRET");
  const expiresAt = String(Date.now() + TOKEN_LIFETIME_MS);
  return `${expiresAt}.${sign(secret, path, expiresAt)}`;
}

export async function isPrivateImageRender(path: string): Promise<boolean> {
  const secret = process.env.AUTH_SECRET;
  const token = (await cookies()).get(IMAGE_RENDER_COOKIE)?.value;
  if (!secret || !token) return false;

  const [expiresAt, signature, extra] = token.split(".");
  if (!signature || extra !== undefined || !/^\d+$/.test(expiresAt))
    return false;
  if (Number(expiresAt) <= Date.now()) return false;

  const provided = Buffer.from(signature);
  const expected = Buffer.from(sign(secret, path, expiresAt));
  return (
    provided.length === expected.length && timingSafeEqual(provided, expected)
  );
}
