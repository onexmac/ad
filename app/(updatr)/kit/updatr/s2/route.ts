import { addressOf, allow, live, redis, type Command } from "@/lib/kv";
import { AUDIENCE, verifyRunToken } from "@/lib/updatr/oidc";

// The s2 engine's memory (scripts/updatr/s2/): the stories its collector read
// from the feeds, kept a few days, one hash a day, by story; what Updatr's
// model use has cost this month, the ledger its hard cap reads; and a log of
// its runs. Only the repository's own workflow runs on main may read or write
// it: they show the token GitHub signs for them (lib/updatr/oidc.ts). Nothing
// here reaches a page.
export const dynamic = "force-dynamic";

const REPOSITORY = "onexmac/nerv";
const REF = "refs/heads/main";
const KEY = "updatr:s2";
/** Days a day's stories are kept (the rules' keepDays, at most). */
const KEEP_DAYS = 10;
/** A run's write, at most: stories, and the size of one. */
const MAX_STORIES = 400;
const MAX_STORY = 6000;
const MAX_LOG = 4000;

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MONTH = /^\d{4}-\d{2}$/;
/** This month, in Costa Rica (UTC-6). */
const monthNow = () => new Date(Date.now() - 6 * 3_600_000).toISOString().slice(0, 7);
const dayAgo = (n: number) => new Date(Date.now() - 6 * 3_600_000 - n * 86_400_000).toISOString().slice(0, 10);

async function gate(request: Request): Promise<Response | null> {
  if (!live) return json({ live: false });
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ live: true, error: "no token" }, 401);
  if (!(await allow(`updatr:rate:s2:${addressOf(request)}`, 30))) return json({ live: true, error: "slow down" }, 429);
  const claims = await verifyRunToken(token, { audience: AUDIENCE, repository: REPOSITORY, ref: REF });
  if (!claims) return json({ live: true, error: "not this repository's run" }, 403);
  return null;
}

/** GET ?days=N: the last N days' stories (newest day first), this month's spend and the last runs. */
export async function GET(request: Request) {
  try {
    const stop = await gate(request);
    if (stop) return stop;
    const days = Math.max(1, Math.min(KEEP_DAYS, Number(new URL(request.url).searchParams.get("days")) || 3));
    const month = monthNow();
    const dayKeys = Array.from({ length: days }, (_, i) => `${KEY}:cand:${dayAgo(i)}`);
    const out = await redis([["GET", `${KEY}:spend:${month}`], ["LRANGE", `${KEY}:log`, 0, 19], ...dayKeys.map((k): Command => ["HVALS", k])]);
    const seen = new Set<string>();
    const candidates: unknown[] = [];
    for (const list of out.slice(2) as string[][]) {
      for (const raw of list ?? []) {
        try {
          const c = JSON.parse(raw) as { key?: string };
          if (c.key && !seen.has(c.key)) {
            seen.add(c.key);
            candidates.push(c);
          }
        } catch {}
      }
    }
    const runs = ((out[1] as string[]) ?? []).flatMap((r) => {
      try {
        return [JSON.parse(r)];
      } catch {
        return [];
      }
    });
    return json({ live: true, month, spend: Number(out[0] ?? 0), runs, candidates });
  } catch {
    return json({ live: false }, 503);
  }
}

/**
 * POST, one of:
 *   { op: "put", day, candidates }   the collector's stories for a day (by key: a story read again is replaced)
 *   { op: "charge", usd, note }      what a model call cost, added to this month's ledger; answers the new total
 *   { op: "log", run }               a run's summary, the last sixty kept
 */
export async function POST(request: Request) {
  try {
    const stop = await gate(request);
    if (stop) return stop;
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body.op !== "string") return json({ live: true, error: "no op" }, 400);

    if (body.op === "put") {
      const day = String(body.day ?? "");
      const list = Array.isArray(body.candidates) ? body.candidates : [];
      if (!DAY.test(day) || !list.length || list.length > MAX_STORIES) return json({ live: true, error: "bad put" }, 400);
      const fields: (string | number)[] = [];
      for (const c of list) {
        const key = c && typeof c === "object" ? (c as { key?: unknown }).key : null;
        const raw = JSON.stringify(c);
        if (typeof key === "string" && /^[0-9a-f]{16}$/.test(key) && raw.length <= MAX_STORY) fields.push(key, raw);
      }
      if (!fields.length) return json({ live: true, error: "no stories" }, 400);
      const k = `${KEY}:cand:${day}`;
      await redis([["HSET", k, ...fields], ["EXPIRE", k, KEEP_DAYS * 86_400]]);
      return json({ live: true, stored: fields.length / 2 });
    }

    if (body.op === "charge") {
      const usd = Number(body.usd);
      const month = typeof body.month === "string" && MONTH.test(body.month) ? body.month : monthNow();
      if (!Number.isFinite(usd) || usd < 0 || usd > 50) return json({ live: true, error: "bad charge" }, 400);
      const k = `${KEY}:spend:${month}`;
      const [total] = await redis([["INCRBYFLOAT", k, usd.toFixed(6)], ["EXPIRE", k, 120 * 86_400]]);
      return json({ live: true, month, spend: Number(total) });
    }

    if (body.op === "log") {
      const raw = JSON.stringify({ ...(body.run as object), at: new Date().toISOString() });
      if (raw.length > MAX_LOG) return json({ live: true, error: "log too long" }, 400);
      await redis([["LPUSH", `${KEY}:log`, raw], ["LTRIM", `${KEY}:log`, 0, 59]]);
      return json({ live: true });
    }

    return json({ live: true, error: "unknown op" }, 400);
  } catch {
    return json({ live: false }, 503);
  }
}
