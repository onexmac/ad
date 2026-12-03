/*
 * The portal's Redis database on Upstash, connected to the Vercel project from
 * its Storage tab, which gives the project its address and keys as environment
 * variables (MAGI_KV_REST_API_URL, MAGI_KV_REST_API_TOKEN and the read-only
 * MAGI_KV_REST_API_READ_ONLY_TOKEN; the unprefixed KV_ and UPSTASH_REDIS_REST_
 * names work too). Nothing about it is in this repo. Server code only.
 *
 * The Cubes keep their own helper (lib/axis-cube/scores.ts); Noticss uses this.
 */

const env = (...names: string[]) => names.map((n) => process.env[n]).find(Boolean) || "";
const URL_ = env("MAGI_KV_REST_API_URL", "KV_REST_API_URL", "UPSTASH_REDIS_REST_URL");
const TOKEN = env("MAGI_KV_REST_API_TOKEN", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_TOKEN");
const READ = env("MAGI_KV_REST_API_READ_ONLY_TOKEN", "KV_REST_API_READ_ONLY_TOKEN") || TOKEN;

/** True when the database is connected. */
export const kvLive = !!(URL_ && TOKEN);

/** Runs commands in one round trip, uncached; throws on any error. */
export async function kv(commands: (string | number)[][]): Promise<unknown[]> {
  const res = await fetch(`${URL_}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`redis ${res.status}`);
  const out = (await res.json()) as { result?: unknown; error?: string }[];
  return out.map((r) => {
    if (r.error) throw new Error(r.error);
    return r.result;
  });
}

/**
 * A key's value through Next's data cache: read once, then kept until its tag
 * is revalidated (or `revalidate` seconds pass). Null when absent. With the
 * read-only key.
 */
export async function kvCachedGet(key: string, opts: { tags: string[]; revalidate: number }): Promise<string | null> {
  const res = await fetch(`${URL_}/get/${encodeURIComponent(key)}`, {
    headers: { Authorization: `Bearer ${READ}` },
    next: { tags: opts.tags, revalidate: opts.revalidate },
  });
  if (!res.ok) throw new Error(`redis ${res.status}`);
  const out = (await res.json()) as { result?: string | null; error?: string };
  if (out.error) throw new Error(out.error);
  return out.result ?? null;
}
