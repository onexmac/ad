/**
 * s2 engine: the day's brief for the edition (scripts/updatr/edition.mjs),
 * in the shape the model's research gave it (schema.mjs, Brief), made by rule:
 *
 *   stories   what the collector kept these last days (store.mjs), and the
 *             feeds read again now (feeds.mjs)
 *   picks     the rules (rules.mjs, data/updatr/s2.json): each part ranked
 *             and capped by the reader's mix, nothing the issue already tells,
 *             nothing the reader already saw unless it moved
 *   words     the writer (write.mjs), within the month's cap; else the
 *             feeds' own lines
 *
 * Watched's picks are the issue's items; Sources' its suggestions; Random's
 * its random. The posters (next) are the weekly audit's
 * (scripts/updatr/generate.mjs) and s2's dates (dates.mjs, run by the
 * edition once the week's stories are merged, with the followed games'
 * official posts: `official`); the pictures of older stories are the audit's.
 * The channels' uploads the collector kept (`uploads`) go to the edition's
 * trailers and Shorts (scripts/updatr/channels.mjs), never to the stories.
 */
import fs from "node:fs";
import { pageText, readAll } from "./feeds.mjs";
import { compile, entryOf, pick } from "./rules.mjs";
import { capOf, openStore } from "./store.mjs";
import { write } from "./write.mjs";
import { DEFAULT_MIX } from "../reader.mjs";

export const RULES = JSON.parse(fs.readFileSync(new URL("../../../data/updatr/s2.json", import.meta.url), "utf8"));
const FRANCHISES = JSON.parse(fs.readFileSync(new URL("../../../data/updatr/franchises.json", import.meta.url), "utf8"));
/** A chosen story with fewer words than this has its page read for more. */
const THIN = 300;

export async function s2Brief({ date, days, current, previous, taste, extraSeen = [], told = [], full = false, limit = null, nodes = null, log = console.log }) {
  const R = compile(RULES);
  const store = await openStore();
  let kept = [];
  try {
    kept = await store.recent(Math.min(10, days + 1));
  } catch (err) {
    log(`s2: store not reachable (${err instanceof Error ? err.message : err}); reading the feeds only`);
  }
  const uploads = kept.filter((c) => c.upload);
  kept = kept.filter((c) => !c.upload);
  const { candidates: now, health } = await readAll(RULES, { log });
  // The same story read twice: the newer reading, which has its whole text.
  const byKey = new Map(kept.map((c) => [c.key, c]));
  for (const c of now) byKey.set(c.key, c);
  const all = [...byKey.values()];
  // The followed games' own posts, the ones the rules drop too (a maintenance notice says when the update lands).
  const official = all.filter((c) => c.official && c.franchise);

  // This week's issue is told for good; last week's gets a soft reset
  // (rules.mjs, pick), all but its last day: a story never repeats into the
  // next day's edition, whatever the week.
  const lastDay = new Date(Date.parse(`${date}T12:00:00Z`) - 864e5).toISOString().slice(0, 10);
  const lastWeek = [...(previous?.items ?? []), ...(previous?.suggestions ?? [])];
  const late = (e) => Boolean(e.added) && e.added >= lastDay;
  // The audit's stories that were no news (edition.mjs) stay told, though not posted.
  const seen = [...(current?.items ?? []), ...(current?.suggestions ?? []), ...lastWeek.filter(late), ...extraSeen, ...told];
  const before = lastWeek.filter((e) => !late(e));
  const mix = taste?.mix ?? DEFAULT_MIX;
  const topics = taste?.topics?.length ? taste.topics : [...new Set(FRANCHISES.map((f) => f.genre).filter(Boolean))];
  // What the reader saw (opened, expanded, judged): its topic stays closed until it moves (rules.mjs).
  // What today's issue already holds of each part (an earlier run's today:
  // edition.mjs stamps `added`), so the run keeps it in the reader's weights
  // and fills the edition only up to its size (rules.mjs, roomOf). Each day's
  // issue is that day's own news. What a refresh rotated out comes back in
  // the other runs (edition.mjs, mark), so only the refresh leaves it out.
  // The magazines' pieces and photoshoots are no news: they keep their own count (magz.mjs, shoots.mjs).
  const live = (e) => (!limit || !e.away) && !e.mock && !e.reel && e.franchise !== "magz" && e.franchise !== "shoots" && e.added === date;
  const have = {
    watched: (current?.items ?? []).filter(live).length + extraSeen.length,
    sources: (current?.suggestions ?? []).filter((e) => live(e) && !e.random).length,
    random: (current?.suggestions ?? []).filter((e) => live(e) && e.random).length,
  };
  const { picks, caps, room, tally } = pick(all, { rules: R, mix, topics, seen, before, read: taste?.seen ?? [], full, limit, have, nodes });
  log(
    `s2: ${all.length} stories (${kept.length} kept, ${now.length} read now); dropped ${Object.entries(tally.dropped)
      .map(([k, n]) => `${k} ${n}`)
      .join(", ")}; ${tally.twins} twins, ${tally.told} already told${tally.back ? ` (${tally.back} back from last week, moved on)` : ""}, ${tally.saw} seen by the reader (${tally.moved} moved on); ` +
      `mix ${mix.watched}:${mix.sources}:${mix.random} → shares ${caps.watched}/${caps.sources}/${caps.random} of ${room.size}, picked ${picks.watched.length}/${picks.sources.length}/${picks.random.length}` +
      `${tally.headlines?.length ? `; ${tally.headlines.length} headline${tally.headlines.length > 1 ? "s" : ""} (${tally.headlines.map((h) => `${h.title.slice(0, 48)} ×${h.outlets}`).join("; ")})` : ""}` +
      `${tally.nodes ? `; ${tally.nodes} moved by the nodes` : ""}${Object.keys(tally.filled).length ? ` (filled: ${Object.entries(tally.filled).map(([p, n]) => `${p} +${n}`).join(", ")})` : ""}${tally.short ? `, ${tally.short} short` : ""}`,
  );

  // A story whose feed gave a line or two: its page's own paragraphs, read once now.
  const order = [...picks.watched, ...picks.sources, ...picks.random];
  await Promise.all(
    order
      .filter((p) => (p.c.text ?? "").length < THIN)
      .map(async (p) => {
        const more = await pageText(p.c.url);
        if (more.length > (p.c.text ?? "").length) p.c = { ...p.c, text: more };
      }),
  );

  const drafts = order.map(entryOf);
  const cap = capOf(RULES);
  const done = await write(drafts, order, { date, store, cap, log });
  // Written entries come back in order, less the ones that were not news: sorted back into their parts by id.
  const part = new Map(order.map((p, i) => [drafts[i].id, p.v.part]));
  const of = (name) => done.entries.filter((e) => part.get(e.id) === name);
  const brief = { items: of("watched"), suggestions: of("sources"), random: of("random"), pictures: [], next: [] };

  const run = {
    kind: "edition",
    date,
    read: all.length,
    picked: { watched: brief.items.length, sources: brief.suggestions.length, random: brief.random.length },
    writer: done.used ? `$${done.cost.toFixed(3)}` : done.why,
    failed: Object.fromEntries(Object.entries(health).filter(([, v]) => typeof v === "string")),
  };
  return { brief, store, run, uploads, official };
}
