import { addressOf, live } from "@/lib/kv";
import { KEY, MAX_BODY, sync } from "@/lib/updatr/syncServer";

// Updatr's reader, shared between their devices (lib/updatr/syncServer.ts).
// POST { state } with the device's key as a bearer token: the state is merged
// with what the server has and the result comes back, with `reader` true when
// this is the reader the daily research follows. With no database connected:
// { live: false }, and the app keeps everything on the device, as before.
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  if (!live) return json({ live: false });
  const key = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!KEY.test(key)) return json({ live: true, error: "no key" }, 401);
  const text = await request.text().catch(() => "");
  if (text.length > MAX_BODY) return json({ live: true, error: "too big" }, 413);
  let body: { state?: unknown } | null = null;
  try {
    body = JSON.parse(text);
  } catch {}
  if (!body || typeof body !== "object") return json({ live: true, error: "bad state" }, 400);
  try {
    const out = await sync(key, body.state, addressOf(request));
    if (!out.ok) return json({ live: true, error: out.error }, out.status);
    return json({ live: true, state: out.state, reader: out.reader });
  } catch {
    return json({ live: false }, 503);
  }
}
