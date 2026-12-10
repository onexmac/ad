/**
 * Updatr: what the research may know of the reader. The app keeps what they
 * liked, turned down, follow and opened (with the share of each taken in:
 * lib/updatr/telemetry.ts), and the algorithm's mix (lib/updatr/mix.ts), on
 * its server (lib/updatr/syncServer.ts);
 * the edition's run asks for it, showing the token GitHub signed for this
 * run (UPDATR_RUN_TOKEN, set by the workflow; no secret is involved).
 *
 * Ids come back, each looked up in the editions already in the repo, so the
 * words that reach the research's prompt are the tracker's own, never text a
 * device sent; the topics Random searches for are counted from those words
 * too. The one text is the reader's comments (the like fan's top choice):
 * only the comment reader sees them, fenced as the reader's words
 * (s2/comments.mjs), and no log prints them. Any failure means "no taste":
 * the research runs as it always has, at the default mix.
 */
import { FRANCHISES } from "./schema.mjs";

const SITE = process.env.UPDATR_SITE || "https://magi0s.vercel.app";
/** The mix by default (lib/updatr/syncState.ts, DEFAULT_MIX). */
export const DEFAULT_MIX = { watched: 30, sources: 50, random: 20 };
const GENRE = new Map(FRANCHISES.filter((f) => f.genre).map((f) => [f.id, f.genre]));

/** The mix as the server sent it: whole points that add up to a hundred, else the default. */
function mixOf(raw) {
  const p = (v) => (Number.isInteger(v) && v >= 0 && v <= 100 ? v : null);
  const m = { watched: p(raw?.watched), sources: p(raw?.sources), random: p(raw?.random) };
  return m.watched !== null && m.sources !== null && m.random !== null && m.watched + m.sources + m.random === 100 ? m : { ...DEFAULT_MIX };
}

/**
 * The topics the reader sees most, as the app counts them (lib/updatr/taste.ts,
 * topTopics): the genres and tags of what they liked, followed and opened,
 * each by its weight (a like 1, a follow 0.6, an opening 2/3 and as much again
 * for all of it taken in). Topics, not games: the games are Watched's.
 */
function topicsOf(byId, out, max = 6) {
  const sum = new Map();
  const add = (id, w) => {
    const e = byId.get(id);
    if (!e) return;
    const genre = e.genre ?? GENRE.get(e.franchise);
    for (const t of [...(genre ? [genre] : []), ...(e.tags ?? [])]) sum.set(t, (sum.get(t) ?? 0) + w);
  };
  for (const id of Array.isArray(out.likes) ? out.likes : []) add(id, 1);
  for (const id of Array.isArray(out.follows) ? out.follows : []) add(id, 0.6);
  for (const o of Array.isArray(out.opened) ? out.opened : []) if (o && typeof o.id === "string") add(o.id, (2 / 3) * (1 + Math.min(1, Math.max(0, Number(o.share) || 0))));
  return [...sum]
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([t]) => t);
}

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
    // What the reader saw, the tracker's own words for it: s2 leaves another outlet's story on it out unless it moved (s2/rules.mjs).
    const seen = (Array.isArray(out.seen) ? out.seen : [])
      .map((id) => byId.get(id))
      .filter(Boolean)
      .slice(0, 200)
      .map((e) => ({ id: e.id, title: e.title, dek: e.dek ?? "", franchise: e.franchise, url: e.url ?? null }));
    // The reader's comments, each with the story it is on (one the editions no longer have is left out).
    const comments = (Array.isArray(out.comments) ? out.comments : [])
      .filter((c) => c && typeof c.id === "string" && typeof c.text === "string" && c.text.trim() && byId.has(c.id))
      .slice(0, 60)
      .map((c) => {
        const e = byId.get(c.id);
        return { id: c.id, text: c.text.slice(0, 500), at: Number(c.at) || 0, title: e.title, franchise: e.franchise, nodes: e.nodes ?? [], day: e.added ?? e.date ?? null };
      });
    const taste = {
      more: lines(out.likes, 20),
      less: lines(out.dislikes, 20),
      following: lines(out.follows, 12),
      opened,
      mix: mixOf(out.mix),
      topics: topicsOf(byId, out),
      seen,
      comments,
      // The acts themselves, as ids, for the nodes' trickle (s2/nodes.mjs, affinity).
      ids: {
        likes: (Array.isArray(out.likes) ? out.likes : []).filter((id) => typeof id === "string"),
        dislikes: (Array.isArray(out.dislikes) ? out.dislikes : []).filter((id) => typeof id === "string"),
        follows: (Array.isArray(out.follows) ? out.follows : []).filter((id) => typeof id === "string"),
        opened: (Array.isArray(out.opened) ? out.opened : []).filter((o) => o && typeof o.id === "string").map((o) => ({ id: o.id, share: Number(o.share) || 0 })),
        seen: (Array.isArray(out.seen) ? out.seen : []).filter((id) => typeof id === "string"),
      },
    };
    console.log(
      `reader: ${taste.more.length} liked, ${taste.less.length} turned down, ${taste.opened.length} opened, ${taste.following.length} followed, ${seen.length} seen, ${comments.length} comments; ` +
        `mix ${taste.mix.watched}:${taste.mix.sources}:${taste.mix.random}${taste.topics.length ? `; topics ${taste.topics.join(", ")}` : ""}`,
    );
    const said = taste.more.length || taste.less.length || taste.opened.length || taste.following.length || seen.length || comments.length;
    return said || taste.mix.watched !== DEFAULT_MIX.watched || taste.mix.sources !== DEFAULT_MIX.sources ? taste : null;
  } catch (err) {
    console.log(`reader: not reachable (${err instanceof Error ? err.message : err})`);
    return null;
  }
}
