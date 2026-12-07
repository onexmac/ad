/**
 * The portal's Redis (Upstash), for an app's server route. It is connected to
 * the Vercel project from its Storage tab, which gives the project its
 * address and key as environment variables (MAGI_KV_REST_API_URL and
 * MAGI_KV_REST_API_TOKEN as it was connected; the unprefixed names work too).
 * Nothing about it is in this repo. Until one is connected, `live` is false
 * and a route says so instead of failing.
 *
 * Server only: the token never reaches a page. The Cubes keeps its own copy
 * of this (lib/axis-cube/scores.ts), from before there was a second app.
 */
const env = (...names: string[]) => names.map((n) => process.env[n]).find(Boolean) || "";
const URL_ = env("MAGI_KV_REST_API_URL", "KV_REST_API_URL", "UPSTASH_REDIS_REST_URL");
const TOKEN = env("MAGI_KV_REST_API_TOKEN", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_TOKEN");

export const live = !!(URL_ && TOKEN);

export type Command = (string | number)[];

/** Runs the commands in one round trip, in order; throws if the database or any command fails. */
export async function redis(commands: Command[]): Promise<unknown[]> {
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

/** Who is asking, for a rate limit: the first address the request came through. */
export const addressOf = (request: Request) => (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";

/** Counts a request against `gate`; false once it is over `max` in the window. */
export async function allow(gate: string, max: number, seconds = 60): Promise<boolean> {
  const [count] = await redis([
    ["INCR", gate],
    ["EXPIRE", gate, seconds],
  ]);
  return Number(count) <= max;
}
