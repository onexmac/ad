import { live } from "@/lib/axis-cube/scores";
import { addBatch, checkBatch } from "@/lib/axis-cube/telemetry";

// The Cubes' telemetry (lib/axis-cube/telemetry.ts). POST: a batch of gesture records from the app, sent as plain text
// (a beacon as the page goes, or a fetch every 50). With no database connected: { live: false }, and nothing is kept.
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  if (!live) return json({ live: false });
  const text = await request.text().catch(() => "");
  if (text.length > 120_000) return json({ live: true, error: "too big" }, 413);
  let raw: unknown = null;
  try { raw = JSON.parse(text); } catch { /* not a batch */ }
  const batch = checkBatch(raw);
  if (!batch) return json({ live: true, error: "bad batch" }, 400);
  const from = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  try {
    if (!(await addBatch(batch, from))) return json({ live: true, error: "slow down" }, 429);
    return json({ live: true });
  } catch {
    return json({ live: false }, 503);
  }
}
