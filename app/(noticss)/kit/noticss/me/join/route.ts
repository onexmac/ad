import { kv } from "@/lib/upstash";
import { allowed, bodyDoc, CODE, CODE_S, json, live, mergeInto, pairedKey, pairKey, readerId, READERS, setReader } from "@/lib/noticss/readers";

/*
 * Linking this device to another (1.3.0): the code the other one shows.
 *
 *   POST { code, doc } → { doc }: this browser's copy merged into the other
 *   reader's, and this browser takes that reader's id. Its own, if it had
 *   one, is left to lapse (another of its devices may still use it, and
 *   puts it back on the list if so). A code works once.
 */

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!live) return json({ error: "no store connected" }, 503);
  if (!(await allowed(request, "join", 12, 600))) return json({ error: "too many" }, 429);
  const got = await bodyDoc(request, "doc");
  if (!got?.doc) return json({ error: "not a reader's document" }, 400);
  const code = String(got.rest.code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!CODE.test(code)) return json({ error: "no such code" }, 404);
  const [target] = (await kv([["GETDEL", pairKey(code)]])) as [string | null];
  if (!target) return json({ error: "no such code" }, 404);
  const mine = await readerId();
  const doc = await mergeInto(target, got.doc);
  await kv([
    ["SET", pairedKey(code), "1", "EX", CODE_S],
    ...(mine && mine !== target ? [["SREM", READERS, mine]] : []),
  ]);
  await setReader(target);
  return json({ doc });
}
