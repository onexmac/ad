import { addEntry, checkEntry, live, readBoards } from "@/lib/axis-cube/scores";

// The Cubes' fives, one for everybody (lib/axis-cube/scores.ts). GET: every puzzle's five, and Rush's. POST
// { key, cs, ini } (Rush: { key: "rush", pts, ini }): a new entry, answered with the fives as they are now and its
// place among the kept (place: 1 the best, 0 past the fifty). With no database connected: { live: false }, and the
// app keeps its fives on the device.
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET() {
  if (!live) return json({ live: false });
  try {
    return json({ live: true, boards: await readBoards() });
  } catch {
    return json({ live: false }, 503);
  }
}

export async function POST(request: Request) {
  if (!live) return json({ live: false });
  const entry = checkEntry(await request.json().catch(() => null));
  if (!entry) return json({ live: true, error: "bad entry" }, 400);
  const from = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  try {
    const place = await addEntry(entry, from);
    if (place === false) return json({ live: true, error: "slow down" }, 429);
    return json({ live: true, boards: await readBoards(), place });
  } catch {
    return json({ live: false }, 503);
  }
}
