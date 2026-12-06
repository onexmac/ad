import { kv, kvLive } from "@/lib/upstash";
import { fromWorkflow } from "@/lib/noticss/oidc";
import { allowed } from "@/lib/noticss/readers";

/*
 * Where Noticss reports what went wrong (1.3.2; lib/noticss/telemetry.ts): a
 * page the browser ended ("killed"), an error, a promise that failed. Kept in
 * Upstash, the newest 500, and printed to the function's log. Read by the
 * workflow only (`report: yes`, scripts/noticss/report.mjs), with its GitHub
 * token (lib/noticss/oidc.ts).
 *
 *   POST a report → 204
 *   GET           → the newest 200, newest first
 */

export const dynamic = "force-dynamic";

const KEY = "noticss:telemetry";
const KEEP = 500;
const MAX_BYTES = 24_000;
const KINDS = new Set(["killed", "error", "rejection"]);

export async function POST(request: Request) {
  if (!kvLive) return new Response(null, { status: 204 });
  const text = await request.text();
  if (text.length > MAX_BYTES) return new Response(null, { status: 413 });
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!body || typeof body !== "object" || !KINDS.has(String(body.kind))) return new Response(null, { status: 400 });
  if (!(await allowed(request, "tel", 30, 600))) return new Response(null, { status: 429 });
  const entry = { at: new Date().toISOString(), commit: (process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 7), ...body };
  console.log(`noticss telemetry: ${body.kind} ${String(body.message ?? "").slice(0, 120)} ${String(body.ua ?? "").slice(0, 80)}`);
  await kv([
    ["LPUSH", KEY, JSON.stringify(entry)],
    ["LTRIM", KEY, 0, KEEP - 1],
  ]);
  return new Response(null, { status: 204 });
}

export async function GET(request: Request) {
  if (!(await fromWorkflow(request))) return Response.json({ error: "only the Noticss workflow reads this" }, { status: 401 });
  if (!kvLive) return Response.json({ error: "no store connected" }, { status: 503 });
  const [list] = (await kv([["LRANGE", KEY, 0, 199]])) as [string[]];
  return Response.json(
    list.map((s) => {
      try {
        return JSON.parse(s);
      } catch {
        return { raw: s };
      }
    }),
    { headers: { "cache-control": "no-store" } },
  );
}
