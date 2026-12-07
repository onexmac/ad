/**
 * Updatr: what the research may know of the reader. The app keeps what they
 * liked, turned down, follow and opened (with the share of each taken in:
 * lib/updatr/telemetry.ts) on its server (lib/updatr/syncServer.ts);
 * the edition's run asks for it, showing the token GitHub signed for this
 * run (UPDATR_RUN_TOKEN, set by the workflow; no secret is involved).
 *
 * Only ids come back. Each is looked up in the editions already in the repo,
 * so the words that reach the prompt are the tracker's own, never text a
 * device sent. Any failure means "no taste": the research runs as it always
 * has.
 */
const SITE = process.env.UPDATR_SITE || "https://magi0s.vercel.app";

export async function readerTaste(editions) {
  const token = process.env.UPDATR_RUN_TOKEN;
  if (!token) return null;
  try {
    const res = await fetch(`${SITE}/kit/updatr/sync/taste`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15000) });
    const out = await res.json().catch(() => null);
    if (!res.ok || !out?.live || !out.reader) {
      console.log(`reader: nothing to read (${res.status}${out?.error ? `, ${out.error}` : out?.live === false ? ", no database" : out?.reader === false ? ", no reader yet" : ""})`);
      return null;
    }
    const byId = new Map();
    for (const ed of editions) for (const e of [...(ed.items ?? []), ...(ed.suggestions ?? [])]) if (!byId.has(e.id) && !e.mock) byId.set(e.id, e);
    const lines = (ids, max) =>
      (Array.isArray(ids) ? ids : [])
        .map((id) => byId.get(id))
        .filter(Boolean)
        .slice(0, max)
        .map((e) => `${e.title} [${e.franchise}, ${e.kind}${e.tags?.length ? `; ${e.tags.join(", ")}` : ""}]`);
    // Opened stories, the most taken in first, each with its share (the server sends ids and numbers only).
    const opened = (Array.isArray(out.opened) ? out.opened : [])
      .filter((o) => o && typeof o.id === "string" && byId.has(o.id))
      .slice(0, 20)
      .map((o) => {
        const share = Math.round(Math.min(1, Math.max(0, Number(o.share) || 0)) * 100);
        return `${lines([o.id], 1)[0]} (${share ? `${share}% taken in` : "opened"})`;
      });
    const taste = { more: lines(out.likes, 20), less: lines(out.dislikes, 20), following: lines(out.follows, 12), opened };
    console.log(`reader: ${taste.more.length} liked, ${taste.less.length} turned down, ${taste.opened.length} opened, ${taste.following.length} followed`);
    return taste.more.length || taste.less.length || taste.opened.length || taste.following.length ? taste : null;
  } catch (err) {
    console.log(`reader: not reachable (${err instanceof Error ? err.message : err})`);
    return null;
  }
}
