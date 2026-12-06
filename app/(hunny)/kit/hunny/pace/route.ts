import { kvLive } from "@/lib/upstash";
import { addBatch, checkBatch, summary } from "@/lib/hunny/pace";

// Hunny's reading speeds (lib/hunny/pace.ts). POST: a batch of timed stretches of reading from the reader, sent as
// plain text (a beacon as the page goes, or a fetch every twelve). GET: what has been gathered, in short. With no
// database connected: { live: false }, and nothing is kept.
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  if (!kvLive) return json({ live: false });
  const text = await request.text().catch(() => "");
  if (text.length > 40_000) return json({ live: true, error: "too big" }, 413);
  let raw: unknown = null;
  try {
    raw = JSON.parse(text);
  } catch {
    /* not a batch */
  }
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

export async function GET() {
  if (!kvLive) return json({ live: false });
  try {
    return json({ live: true, ...(await summary()) });
  } catch {
    return json({ live: false }, 503);
  }
}
