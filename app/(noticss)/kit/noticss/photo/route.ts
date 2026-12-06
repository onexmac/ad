import sharp from "sharp";
import { signedBy } from "@/lib/noticss/sign";

/*
 * A photo at the size Noticss shows it (1.3.4; lib/noticss/sign.ts). Takes a
 * link the portal signed, asks its site for the picture, and gives it back
 * small enough to cover its place at about twice the screen's points: a card
 * on the tray, an open page, a section's cover. Vercel's CDN keeps each one, so
 * a picture is made once per size.
 *
 *   GET ?u=<the photo's link>&k=<signature>&s=card|page|cover
 *
 * A picture the site won't give or that can't be read sends the browser to the
 * link itself, as before (for a few minutes, then it tries again).
 */

export const maxDuration = 20;

/** The place each size covers, in pixels (it fills it, never past the original's own size). */
const BOX = {
  card: [300, 560],
  page: [660, 1240],
  cover: [1160, 1100],
} as const;
type Size = keyof typeof BOX;

const MAX_BYTES = 30_000_000;
/** What every browser shows: these may go out as they came. */
const SAFE = new Set(["jpeg", "jpg", "png", "webp", "gif"]);
const UA = "Mozilla/5.0 (compatible; Noticss/1.0; +https://magi0s.vercel.app/kit/noticss)";

const away = (u: string, why: string) => {
  console.warn(`noticss photo: ${why} · ${u.slice(0, 160)}`);
  return new Response(null, { status: 302, headers: { location: u, "cache-control": "public, max-age=300, s-maxage=300" } });
};

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const u = q.get("u") ?? "";
  const s = (q.get("s") ?? "page") as Size;
  if (!/^https?:\/\//.test(u) || !(s in BOX) || !signedBy(u, q.get("k") ?? "")) return new Response("not a photo of Noticss", { status: 403 });
  try {
    const res = await fetch(u, { headers: { "user-agent": UA, accept: "image/webp,image/jpeg,image/*;q=0.8" }, signal: AbortSignal.timeout(10_000), redirect: "follow" });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || (type && !type.startsWith("image/") && !type.startsWith("application/octet-stream"))) return away(u, `${res.status} ${type}`);
    if (Number(res.headers.get("content-length") ?? 0) > MAX_BYTES) return away(u, "too big");
    const input = Buffer.from(await res.arrayBuffer());
    if (input.length > MAX_BYTES) return away(u, "too big");
    const [width, height] = BOX[s];
    const img = sharp(input, { failOn: "none", limitInputPixels: 80_000_000 });
    const meta = await img.metadata();
    const { data: out, info } = await img.rotate().resize({ width, height, fit: "outside", withoutEnlargement: true }).webp({ quality: 78 }).toBuffer({ resolveWithObject: true });
    // Already no bigger than its place, and lighter as it came: sent as it came.
    // (A smaller picture always goes out smaller: its pixels are what a phone keeps, not its bytes.)
    const same = info.width === meta.width && info.height === meta.height;
    const asIs = same && out.length >= input.length && !!meta.format && SAFE.has(meta.format);
    return new Response(new Uint8Array(asIs ? input : out), {
      headers: {
        "content-type": asIs ? `image/${meta.format === "jpg" ? "jpeg" : meta.format}` : "image/webp",
        "cache-control": "public, max-age=31536000, s-maxage=31536000, immutable",
        "x-noticss-photo": `${s} ${meta.width}x${meta.height} > ${asIs ? "as is" : `${info.width}x${info.height}`} ${input.length} > ${asIs ? input.length : out.length}`,
      },
    });
  } catch (err) {
    const e = err as Error & { cause?: Error };
    return away(u, `${e.name}: ${e.message}${e.cause ? ` (${e.cause.message})` : ""}`);
  }
}
