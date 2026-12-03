import { kv, kvLive } from "@/lib/upstash";
import { fromWorkflow } from "@/lib/noticss/oidc";
import { docOf } from "@/lib/noticss/reader";
import { READERS, readerKey } from "@/lib/noticss/readers";
import { categoryName, type Category } from "@/data/noticss/types";

/*
 * What readers lean toward (1.3.1), for the pipeline to curate the day's
 * suggestions with (scripts/noticss/taste.mjs). Only Noticss's workflow on
 * main may ask (lib/noticss/oidc.ts), and it gets totals only: no reader, no
 * story, no id. A feature (a lens, Costa Rica or the world, a tag, an outlet)
 * adds up the weight of every like, follow and long read that carried it,
 * against every dislike, over the last two months.
 *
 * GET → { readers, examples, liked: [{ label, weight }], disliked: [...] }
 */

export const dynamic = "force-dynamic";

const WINDOW_MS = 60 * 86400_000;
const BATCH = 50;
const READABLE = /^(cat|scope|tag|src):/;

function labelOf(f: string): string {
  const at = f.indexOf(":");
  const k = f.slice(0, at);
  const v = f.slice(at + 1);
  if (k === "cat") return categoryName[v as Category] ?? v;
  if (k === "scope") return v === "mundo" ? "el mundo" : "Costa Rica";
  if (k === "tag") return `#${v}`;
  return v;
}

export async function GET(request: Request) {
  if (!(await fromWorkflow(request))) return Response.json({ error: "only the Noticss workflow asks" }, { status: 401 });
  if (!kvLive) return Response.json({ error: "no store connected" }, { status: 503 });
  const [ids] = (await kv([["SMEMBERS", READERS]])) as [string[]];
  const since = Date.now() - WINDOW_MS;
  const pos = new Map<string, number>();
  const neg = new Map<string, number>();
  let readers = 0;
  let examples = 0;
  for (let i = 0; i < ids.length; i += BATCH) {
    const [docs] = (await kv([["MGET", ...ids.slice(i, i + BATCH).map(readerKey)]])) as [(string | null)[]];
    for (const s of docs) {
      if (!s) continue;
      let doc;
      try {
        doc = docOf(JSON.parse(s));
      } catch {
        continue;
      }
      if (!doc) continue;
      let counted = false;
      for (const { ev } of Object.values(doc.taste)) {
        if (!ev || ev.at < since) continue;
        counted = true;
        examples++;
        const into = ev.label ? pos : neg;
        for (const f of ev.features) if (READABLE.test(f)) into.set(f, (into.get(f) ?? 0) + ev.weight);
      }
      if (counted) readers++;
    }
  }
  const all = new Set([...pos.keys(), ...neg.keys()]);
  const rows = [...all].map((f) => {
    const p = pos.get(f) ?? 0;
    const n = neg.get(f) ?? 0;
    // How far it leans, -1 to 1, held back while there is little to go on.
    return { label: labelOf(f), p, n, lean: (p - n) / (p + n + 2) };
  });
  const round = (x: number) => Math.round(x * 10) / 10;
  const liked = rows
    .filter((r) => r.p >= 1 && r.lean >= 0.25)
    .sort((a, b) => b.p * b.lean - a.p * a.lean)
    .slice(0, 12)
    .map((r) => ({ label: r.label, weight: round(r.p) }));
  const disliked = rows
    .filter((r) => r.n >= 1 && r.lean <= -0.25)
    .sort((a, b) => b.n * -b.lean - a.n * -a.lean)
    .slice(0, 8)
    .map((r) => ({ label: r.label, weight: round(r.n) }));
  return Response.json({ readers, examples, liked, disliked }, { headers: { "cache-control": "no-store" } });
}
