import { kv, kvLive } from "@/lib/upstash";
import { allowed } from "@/lib/noticss/readers";

/*
 * Where the 120 Hz probe (Probe.tsx) sends what a phone measured, so Claude can read it without a copy and paste:
 * the rates, where it ran, the screen and the browser's user agent (for the iOS version). Nothing else. Kept in the
 * portal's Upstash, the newest 300 reports.
 *
 *   POST a result → 204
 *   GET           → the newest 60 visits, the last report of each, newest first
 */

export const dynamic = "force-dynamic";

const KEY = "cal35:probe";
const KEEP = 300;
const MAX_BYTES = 2_000;
const num = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max ? v : 0);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

export async function POST(request: Request) {
  if (!kvLive) return new Response(null, { status: 204 });
  const text = await request.text();
  if (text.length > MAX_BYTES) return new Response(null, { status: 413 });
  let b: Record<string, unknown>;
  try {
    b = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!b || typeof b !== "object" || !str(b.sid, 24)) return new Response(null, { status: 400 });
  if (!(await allowed(request, "cal35-probe", 120, 600))) return new Response(null, { status: 429 });
  const entry = {
    at: new Date().toISOString(),
    commit: (process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 7),
    sid: str(b.sid, 24),
    v: str(b.v, 12),
    place: str(b.place, 40),
    raf: num(b.raf, 1000),
    rafMs: num(b.rafMs, 1000),
    touch: num(b.touch, 2000),
    samples: num(b.samples, 5000),
    scroll: num(b.scroll, 2000),
    w: num(b.w, 10000),
    h: num(b.h, 10000),
    dpr: num(b.dpr, 10),
    ua: str(b.ua, 300),
  };
  await kv([
    ["LPUSH", KEY, JSON.stringify(entry)],
    ["LTRIM", KEY, 0, KEEP - 1],
  ]);
  return new Response(null, { status: 204 });
}

export async function GET() {
  if (!kvLive) return Response.json({ error: "no store connected" }, { status: 503 });
  const [list] = (await kv([["LRANGE", KEY, 0, KEEP - 1]])) as [string[]];
  const seen = new Set<string>();
  const out: unknown[] = [];
  for (const s of list) {
    try {
      const e = JSON.parse(s) as { sid: string };
      if (seen.has(e.sid)) continue;
      seen.add(e.sid);
      out.push(e);
      if (out.length >= 60) break;
    } catch {}
  }
  return Response.json(out, { headers: { "cache-control": "no-store" } });
}
