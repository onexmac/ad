import { kv } from "@/lib/upstash";
import { allowed, CODE, CODE_S, json, live, newCode, pairedKey, pairKey, readerId } from "@/lib/noticss/readers";

/*
 * A code to link another device (1.3.0): six letters and digits, good for ten
 * minutes and one use. The other device sends it to /me/join.
 *
 *   POST          → { code, seconds } (the browser has PUT its copy first, so it has a reader id)
 *   GET ?code=…   → { state: "waiting" | "used" | "gone" }, asked every few seconds while the code shows
 */

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!live) return json({ error: "no store connected" }, 503);
  const id = await readerId();
  if (!id) return json({ error: "no reader yet" }, 409);
  if (!(await allowed(request, "pair", 20, 600))) return json({ error: "too many" }, 429);
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    const [ok] = await kv([["SET", pairKey(code), id, "NX", "EX", CODE_S]]);
    if (ok === "OK") return json({ code, seconds: CODE_S });
  }
  return json({ error: "no code free" }, 503);
}

export async function GET(request: Request) {
  if (!live) return json({ state: "gone" });
  const code = new URL(request.url).searchParams.get("code") ?? "";
  if (!CODE.test(code)) return json({ state: "gone" });
  const [waiting, used] = (await kv([
    ["EXISTS", pairKey(code)],
    ["EXISTS", pairedKey(code)],
  ])) as [number, number];
  return json({ state: used ? "used" : waiting ? "waiting" : "gone" });
}
