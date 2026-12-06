import { revalidateTag } from "next/cache";
import { kv, kvLive } from "@/lib/upstash";
import { fromWorkflow } from "@/lib/noticss/oidc";
import { EDITIONS_TAG, editionKeyOf, entryOf, INDEX_KEY } from "@/lib/noticss/store";
import type { EntryRef } from "@/lib/noticss/editions";

/*
 * Where the pipeline publishes (1.2.8): scripts/noticss/publish.mjs posts the
 * editions it made, they go into Upstash with the list of every edition, and
 * the pages that read them (lib/noticss/store.ts) are marked out of date at
 * once, so the next reader gets the new edition with no deploy. Only the
 * Noticss workflow on main gets in (lib/noticss/oidc.ts).
 *
 * POST { editions: [{ key, number, raw }] } → { published, editions }
 */

const KEY = /^(\d{4}-\d{2}-\d{2})(?:-(manana|tarde))?$/;
const MAX_EDITIONS = 40;

type Incoming = { key: string; number: number; raw: { date?: unknown; subjects?: unknown } };

/** A well-formed edition to publish, as a list entry and the text to keep, or null. */
function check(v: unknown): { entry: EntryRef; text: string } | null {
  if (!v || typeof v !== "object") return null;
  const e = v as Incoming;
  const m = typeof e.key === "string" ? e.key.match(KEY) : null;
  if (!m || !Number.isInteger(e.number) || e.number < 1) return null;
  if (!e.raw || typeof e.raw !== "object" || e.raw.date !== m[1] || !Array.isArray(e.raw.subjects)) return null;
  return { entry: { key: e.key, date: m[1], slot: (m[2] as "manana" | "tarde" | undefined) ?? null, number: e.number }, text: JSON.stringify(e.raw) };
}

export async function POST(request: Request) {
  if (!(await fromWorkflow(request))) return Response.json({ error: "only the Noticss workflow publishes" }, { status: 401 });
  if (!kvLive) return Response.json({ error: "no store connected" }, { status: 503 });
  let body: { editions?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "not JSON" }, { status: 400 });
  }
  const list = Array.isArray(body.editions) ? body.editions : [];
  if (!list.length || list.length > MAX_EDITIONS) return Response.json({ error: `1 to ${MAX_EDITIONS} editions` }, { status: 400 });
  const items = list.map(check);
  if (items.some((x) => !x)) return Response.json({ error: "an edition is not well formed" }, { status: 400 });
  const ok = items as { entry: EntryRef; text: string }[];

  // The list as it stands (read fresh, not through the cache), with these in it.
  const [current] = (await kv([["GET", INDEX_KEY]])) as [string | null];
  const all = new Map<string, EntryRef>();
  try {
    for (const v of current ? (JSON.parse(current) as unknown[]) : []) {
      const e = entryOf(v);
      if (e) all.set(e.key, e);
    }
  } catch {}
  for (const { entry } of ok) all.set(entry.key, entry);
  const index = [...all.values()].sort((a, b) => b.number - a.number);

  await kv([...ok.map(({ entry, text }) => ["SET", editionKeyOf(entry.key), text]), ["SET", INDEX_KEY, JSON.stringify(index)]]);
  revalidateTag(EDITIONS_TAG, { expire: 0 });
  return Response.json({ published: ok.map((x) => x.entry.key), editions: index.length });
}
