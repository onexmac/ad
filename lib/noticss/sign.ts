import { createHmac, timingSafeEqual } from "node:crypto";

/*
 * Photos the portal makes smaller (1.3.4). Most news sites give a photo only
 * at full size (2400 px, once 5000), and an iPhone keeps every picture on the
 * page decoded at its own size: a cover was 56 MB of memory, and a few
 * sections in, iOS ended the tab (Safari: "A problem repeatedly occurred").
 *
 * So the links an edition carries leave the server pointing at the portal's
 * own resizer (app/(noticss)/kit/noticss/photo/route.ts), each with a signature,
 * and the resizer takes only links it signed: it is not a proxy for anyone's
 * pictures. Hosts that make their own sizes (Flickr, Wikimedia Commons) keep
 * their links (lib/noticss/photo.ts asks them for the size).
 *
 * The key comes from the store's token (server only). Without one (a build
 * with no store), links stay as they are.
 */

export const PHOTO = "/kit/noticss/photo";

const SECRET = process.env.MAGI_KV_REST_API_TOKEN || process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
const KEY = SECRET ? createHmac("sha256", SECRET).update("noticss-photo").digest() : null;

/** Hosts that make their own sizes: left alone. */
const NATIVE = /^https:\/\/(live\.staticflickr\.com|upload\.wikimedia\.org)\//;

const sigOf = (url: string) => (KEY ? createHmac("sha256", KEY).update(url).digest("base64url").slice(0, 22) : "");

/** Whether `sig` is the portal's for `url`. */
export function signedBy(url: string, sig: string): boolean {
  if (!KEY || !sig) return false;
  const want = Buffer.from(sigOf(url));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got);
}

/** A photo's link through the resizer, or the link itself when it needs none. */
export function viaPortal(src: string): string {
  if (!KEY || !/^https?:\/\//.test(src) || NATIVE.test(src)) return src;
  return `${PHOTO}?u=${encodeURIComponent(src)}&k=${sigOf(src)}`;
}

/** A copy of `x` with every photo (`src`) going through the resizer. */
export function signPhotos<T>(x: T): T {
  if (!KEY) return x;
  return JSON.parse(JSON.stringify(x, (k, v) => (k === "src" && typeof v === "string" ? viaPortal(v) : v))) as T;
}
