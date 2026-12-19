import { kv, kvLive } from "@/lib/upstash";

/*
 * Sr. Cubo's two-player server (Match and Async). Two phones meet through their cube codes (lib/sr-cubo/qrc.ts): the
 * one that reads the other's code asks for a game here, and the other, its code still up, finds the game waiting for
 * it. Nobody shares a link. A player is a number the phone made for itself (lib/sr-cubo/net.ts); nothing else is kept.
 *
 *   POST { op: "pair", me, them, mode }            → { game }   a game between the two, and an invite left for them
 *   GET  ?op=invite&me=                            → { game } | { game: null }   (asked while a code shows)
 *   GET  ?op=game&id=&me=                          → { game }
 *   Match, every second or so from each side:
 *   POST { op: "ship", id, me, cubos: [[w,h,k]] }  → { ok }     cubos sent to the other side
 *   POST { op: "state", id, me, fill, out }        → { ok }     how full my warehouse is; out: I can't cube any more
 *   GET  ?op=match&id=&me=&from=                   → { cubos (from `from` on), them: { fill, out, t } | null }
 *   Async, a round each on the same warehouse:
 *   POST { op: "score", id, me, round, points }    → { ok }
 *   GET  ?op=async&id=&me=                         → { game, mine: number[], theirs: number[] }
 *
 * The data lives in the portal's Redis (lib/upstash.ts). Without it, in development only, it lives in this process.
 */

export const dynamic = "force-dynamic";

const ID = /^\d{1,13}$/, GAME = /^[a-z0-9]{10}$/;
const DAY = 86400;
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store", "access-control-allow-origin": "*" } });

// ---- the store: Redis, or (developing without it) a map in memory
type Cmd = (string | number)[];
const mem = new Map<string, unknown>();
const local = process.env.NODE_ENV !== "production";
async function run(cmds: Cmd[]): Promise<unknown[]> {
  if (kvLive) return kv(cmds);
  return cmds.map(([op, key, ...a]) => {
    const k = String(key);
    switch (op) {
      case "SET": { if (a.includes("NX") && mem.has(k)) return null; mem.set(k, String(a[0])); return "OK"; }
      case "GET": { const v = mem.get(k); return typeof v === "string" ? v : null; }
      case "DEL": return mem.delete(k) ? 1 : 0;
      case "RPUSH": { const l = (mem.get(k) as string[]) ?? []; l.push(...a.map(String)); mem.set(k, l); return l.length; }
      case "LRANGE": { const l = (mem.get(k) as string[]) ?? []; const e = Number(a[1]); return l.slice(Number(a[0]), e < 0 ? l.length + e + 1 : e + 1); }
      case "HSET": { const h = (mem.get(k) as Record<string, string>) ?? {}; for (let i = 0; i < a.length; i += 2) h[String(a[i])] = String(a[i + 1]); mem.set(k, h); return 1; }
      case "HGETALL": { const h = (mem.get(k) as Record<string, string>) ?? {}; return Object.entries(h).flat(); }
      case "EXPIRE": return 1;
      default: throw new Error(`no ${op}`);
    }
  });
}
const ready = () => kvLive || local;

type Game = { id: string; mode: "match" | "async"; a: string; b: string; seed: number; at: number };
const gameKey = (id: string) => `srcubo:g:${id}`;
const inviteKey = (me: string) => `srcubo:inv:${me}`;
const toKey = (id: string, me: string) => `srcubo:g:${id}:to:${me}`;
const stKey = (id: string) => `srcubo:g:${id}:st`;
const scKey = (id: string) => `srcubo:g:${id}:sc`;
const ttl = (g: Game) => (g.mode === "async" ? 30 * DAY : DAY);
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
const pairs = (flat: unknown) => { const a = (flat as string[]) ?? [], o: Record<string, string> = {}; for (let i = 0; i < a.length; i += 2) o[a[i]] = a[i + 1]; return o; };

async function gameOf(id: string, me: string): Promise<Game | null> {
  if (!GAME.test(id) || !ID.test(me)) return null;
  const [raw] = await run([["GET", gameKey(id)]]);
  if (typeof raw !== "string") return null;
  const g = JSON.parse(raw) as Game;
  return g.a === me || g.b === me ? g : null;
}
const other = (g: Game, me: string) => (g.a === me ? g.b : g.a);

export async function OPTIONS() {
  return new Response(null, { headers: { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, POST", "access-control-allow-headers": "content-type" } });
}

export async function GET(request: Request) {
  if (!ready()) return json({ error: "no store connected" }, 503);
  const q = new URL(request.url).searchParams, op = q.get("op"), me = q.get("me") ?? "", id = q.get("id") ?? "";
  if (op === "ping") return json({ ok: true });
  if (!ID.test(me)) return json({ error: "who?" }, 400);
  if (op === "invite") {
    const [raw] = await run([["GET", inviteKey(me)]]);
    if (typeof raw !== "string") return json({ game: null });
    const g = await gameOf(raw, me);
    if (g) await run([["DEL", inviteKey(me)]]);
    return json({ game: g });
  }
  const g = await gameOf(id, me);
  if (!g) return json({ error: "no such game" }, 404);
  if (op === "game") return json({ game: g });
  if (op === "match") {
    const from = Math.max(0, Math.min(10000, Number(q.get("from")) || 0));
    const [list, st] = await run([["LRANGE", toKey(g.id, me), from, -1], ["HGETALL", stKey(g.id)]]);
    const them = pairs(st)[other(g, me)];
    return json({ cubos: ((list as string[]) ?? []).map((s) => JSON.parse(s)), them: them ? JSON.parse(them) : null });
  }
  if (op === "async") {
    const [sc] = await run([["HGETALL", scKey(g.id)]]);
    const all = pairs(sc), list = (who: string) => {
      const out: number[] = [];
      for (let r = 0; `${who}:${r}` in all; r++) out.push(Number(all[`${who}:${r}`]));
      return out;
    };
    return json({ game: g, mine: list(me), theirs: list(other(g, me)) });
  }
  return json({ error: "what?" }, 400);
}

export async function POST(request: Request) {
  if (!ready()) return json({ error: "no store connected" }, 503);
  let b: Record<string, unknown>;
  try { b = (await request.json()) as Record<string, unknown>; } catch { return json({ error: "bad body" }, 400); }
  const me = String(b.me ?? "");
  if (!ID.test(me)) return json({ error: "who?" }, 400);
  if (b.op === "pair") {
    const them = String(b.them ?? ""), mode = b.mode === "async" ? "async" : "match";
    if (!ID.test(them) || them === me) return json({ error: "who with?" }, 400);
    const g: Game = { id: newId(), mode, a: me, b: them, seed: Math.floor(Math.random() * 1e9), at: Date.now() };
    await run([
      ["SET", gameKey(g.id), JSON.stringify(g), "EX", ttl(g)],
      ["SET", inviteKey(them), g.id, "EX", g.mode === "async" ? 7 * DAY : 600],
    ]);
    return json({ game: g });
  }
  const g = await gameOf(String(b.id ?? ""), me);
  if (!g) return json({ error: "no such game" }, 404);
  if (b.op === "ship") {
    const cubos = Array.isArray(b.cubos) ? b.cubos.slice(0, 24) : [];
    const ok = cubos.filter((c): c is [number, number, number] => Array.isArray(c) && c.length === 3 && c.every((n) => Number.isInteger(n) && n >= 0 && n <= 8));
    if (!ok.length) return json({ ok: true });
    await run([["RPUSH", toKey(g.id, other(g, me)), ...ok.map((c) => JSON.stringify(c))], ["EXPIRE", toKey(g.id, other(g, me)), ttl(g)]]);
    return json({ ok: true });
  }
  if (b.op === "state") {
    const fill = Math.max(0, Math.min(1, Number(b.fill) || 0)), out = !!b.out;
    await run([["HSET", stKey(g.id), me, JSON.stringify({ fill, out, t: Date.now() })], ["EXPIRE", stKey(g.id), ttl(g)]]);
    return json({ ok: true });
  }
  if (b.op === "score") {
    const round = Number(b.round), points = Number(b.points);
    if (!Number.isInteger(round) || round < 0 || round > 8 || !Number.isFinite(points) || points < 0 || points > 1e7) return json({ error: "bad score" }, 400);
    await run([["HSET", scKey(g.id), `${me}:${round}`, Math.round(points)], ["EXPIRE", scKey(g.id), ttl(g)]]);
    return json({ ok: true });
  }
  return json({ error: "what?" }, 400);
}
