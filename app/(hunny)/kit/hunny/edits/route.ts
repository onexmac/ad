import { kvLive } from "@/lib/upstash";
import { checkEdit, editsOf, keepEdit } from "@/lib/hunny/edits";

// The words changed in a book whose words can be changed (lib/hunny/edits.ts). GET ?book=<id>: its changes, by
// block. POST: one block's change, from the reader's Save. With no database connected: { live: false }, and the
// reader keeps its changes on the device.
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request: Request) {
  if (!kvLive) return json({ live: false, edits: {} });
  const book = new URL(request.url).searchParams.get("book") ?? "";
  try {
    return json({ live: true, edits: await editsOf(book) });
  } catch {
    return json({ live: false, edits: {} }, 503);
  }
}

export async function POST(request: Request) {
  if (!kvLive) return json({ live: false });
  const text = await request.text().catch(() => "");
  if (text.length > 50_000) return json({ live: true, error: "too big" }, 413);
  let raw: unknown = null;
  try {
    raw = JSON.parse(text);
  } catch {
    /* not a change */
  }
  const e = checkEdit(raw);
  if (!e) return json({ live: true, error: "bad change" }, 400);
  const from = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  try {
    if (!(await keepEdit(e, from))) return json({ live: true, error: "slow down" }, 429);
    return json({ live: true });
  } catch {
    return json({ live: false }, 503);
  }
}
