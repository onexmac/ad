import { rawEditions } from "@/data/updatr/index";

// A picture the phone couldn't load itself, fetched here and passed on
// (lib/updatr/picture.ts). Only addresses the editions carry, and YouTube's
// stills, so it is no open proxy; only images, never SVG, up to 12 MB. It
// asks as s2 does (scripts/updatr/photocheck.mjs), under its own name. The
// CDN keeps what it passed on.
export const dynamic = "force-dynamic";

const UA = "updatr-s2/1.0 (https://magi0s.vercel.app/kit/updatr)";
const MAX = 12 * 1024 * 1024;

const known = new Set<string>();
const walk = (v: unknown) => {
  if (typeof v === "string") {
    if (/^https?:\/\//.test(v)) known.add(v);
  } else if (Array.isArray(v)) v.forEach(walk);
  else if (v && typeof v === "object") Object.values(v).forEach(walk);
};
walk(rawEditions);

const allowed = (u: URL) =>
  known.has(u.href) || (u.protocol === "https:" && u.hostname === "i.ytimg.com" && /^\/vi\/[\w-]{6,}\/[\w]+\.jpg$/.test(u.pathname));

const no = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("u");
  let target: URL;
  try {
    target = new URL(raw ?? "");
  } catch {
    return no(400);
  }
  if (!allowed(target) && !known.has(raw ?? "")) return no(404);
  let res: Response;
  try {
    res = await fetch(raw ?? target.href, {
      headers: { "User-Agent": UA, Accept: "image/avif,image/webp,image/*;q=0.8" },
      redirect: "follow",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return no(502);
  }
  const type = res.headers.get("content-type") ?? "";
  if (!res.ok || !type.startsWith("image/") || type.includes("svg")) return no(502);
  const size = Number(res.headers.get("content-length") ?? 0);
  if (size > MAX) return no(413);
  const body = await res.arrayBuffer();
  if (body.byteLength > MAX) return no(413);
  return new Response(body, {
    headers: {
      "Content-Type": type,
      "Cache-Control": "public, max-age=86400, s-maxage=604800",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
