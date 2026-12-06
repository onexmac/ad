import { allowed, bodyDoc, docAt, json, live, mergeInto, newId, readerId, setReader } from "@/lib/noticss/readers";

/*
 * The reader's document (1.3.0; lib/noticss/reader.ts, lib/noticss/readers.ts).
 *
 *   GET  → { doc } (null before the first PUT)
 *   PUT  the browser's copy → { doc }, merged with what is kept; the first PUT
 *        gives the browser its reader id (a cookie).
 */

export const dynamic = "force-dynamic";

export async function GET() {
  if (!live) return json({ doc: null, live: false });
  const id = await readerId();
  return json({ doc: id ? await docAt(id) : null });
}

export async function PUT(request: Request) {
  if (!live) return json({ error: "no store connected" }, 503);
  if (!(await allowed(request, "me", 120, 600))) return json({ error: "too many" }, 429);
  const got = await bodyDoc(request);
  if (!got?.doc) return json({ error: "not a reader's document" }, 400);
  let id = await readerId();
  if (!id) {
    id = newId();
    await setReader(id);
  }
  return json({ doc: await mergeInto(id, got.doc) });
}
