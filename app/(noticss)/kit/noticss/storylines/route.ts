import { storylinesOf } from "@/lib/noticss/store";

// Followed storylines that the edition at hand does not carry: each one's
// latest version before it (1.2.6). GET ?before=<edition key>&ids=a,b,c. The
// answer for a given edition and set of ids does not change, so the CDN keeps it.
const ID = /^[a-z0-9][a-z0-9-]{0,119}$/;
const KEY = /^\d{4}-\d{2}-\d{2}(-manana|-tarde)?$/;

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const before = q.get("before") ?? "";
  const ids = [...new Set((q.get("ids") ?? "").split(",").filter((id) => ID.test(id)))].slice(0, 60);
  if (!KEY.test(before)) return Response.json({ error: "bad edition" }, { status: 400 });
  const found = await storylinesOf(ids, before);
  return Response.json(found, { headers: { "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" } });
}
