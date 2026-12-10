/**
 * s2 engine: a game's own post, filled from the press (Marcos, 10 Dec: "Don't
 * rely that much on steam. That's your reference point. But use other media
 * sources to fill up the stories").
 *
 * A story whose page is its game's own post on Steam (feeds.mjs, parseSteam)
 * says what the studio said, and its pictures are the studio's (magz.mjs,
 * withPagePhotos). Each of today's such stories is filled once: one small
 * call (Sonnet, a few web searches) finds what credible outlets wrote about
 * the same update and gives up to three short paragraphs of what they add
 * (what it changes, what players make of it), and the pages it used. Those
 * pages join the story's (`also`: the article lists them as its sources), and
 * their own photos follow Steam's, read once each (magz.mjs, pagePhotos); the
 * story's picture stays Steam's. Within the month's cap, held before and
 * charged after, as the writer is; no key, no ledger, at the cap or a failed
 * call, the story stays as Steam told it. Nothing made up: what the press
 * doesn't say, the fill doesn't either. `filled` marks it asked, found or not.
 */
import Anthropic from "@anthropic-ai/sdk";
import { ask } from "./about.mjs";
import { canonical } from "./feeds.mjs";
import { GALLERY, pagePhotos, readPage } from "./magz.mjs";
import { costOf } from "./store.mjs";

const MODEL = process.env.UPDATR_S2_MODEL || "claude-sonnet-5-5";
/** What one call may cost at most, held against the cap before it starts. */
export const FILL_BUDGET = 0.25;
/** Stories in one call, the most important first; the rest wait for the next run. */
const AT_ONCE = 6;
/** Paragraphs a story may gain, and pages it may name. */
const MORE = 3;
const PAGES = 3;

const isSteamPost = (url = "") => /^https:\/\/store\.steampowered\.com\/news\/app\/\d+\/view\/\d+/.test(url);
const hostOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

const PROMPT = (date, list) => `Today is ${date}. Updatr, a video games magazine for one reader, tells each game update from the studio's own post on Steam. That post is the reference: what the studio says is in the update. The reader also wants what the press says about it, so the story is not only the studio's word.

For each story below, search the web for what credible outlets wrote about this same update (games press such as PC Gamer, IGN, GamesRadar+, Eurogamer, Rock Paper Shotgun, Polygon, Dexerto, or the game's official wiki). Not Steam, not the studio's own posts, not forums or social media, not video. A few searches in all. Then give:
- "more": one to ${MORE} short plain paragraphs (40 to 80 words each) of what those outlets add to the studio's post: what the update changes in play, how big it is, what players and the press make of it. Not a repeat of the post. Name the outlet when a claim is its own.
- "pages": the addresses of the outlets' articles you used, ${PAGES} at most, each a page about this update.
Never invent: what the outlets don't say, leave out. When no outlet wrote about this update, give null.

${list
  .map(
    (e, i) => `${i + 1}. id: ${e.id}
   game: ${e.franchise}
   title: ${e.title}
   the studio's post: ${e.body.join(" ").slice(0, 1200)}
   ${e.url}`,
  )
  .join("\n\n")}

Answer with one JSON object and nothing else, each id to {"more": [...], "pages": [...]} or null:
{"<id>": {"more": ["…"], "pages": ["https://…"]}, …}`;

/** What one answer gives a story, cleaned: its paragraphs and pages, or null. */
function fillOf(v) {
  if (!v || typeof v !== "object") return null;
  const more = (Array.isArray(v.more) ? v.more : [])
    .filter((p) => typeof p === "string")
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter((p) => p.length >= 60 && p.length <= 700 && /[.!?"”]$/.test(p))
    .slice(0, MORE);
  // Each page once (by its canonical address), kept as the outlet gave it, so it is read and linked as it is.
  const seen = new Set();
  const pages = (Array.isArray(v.pages) ? v.pages : [])
    .filter((u) => typeof u === "string" && /^https:\/\//.test(u) && !/steampowered|steamcommunity|youtube\.com|youtu\.be|reddit\.com|x\.com|twitter\.com/i.test(u))
    .filter((u) => {
      let k = u;
      try {
        k = canonical(u);
      } catch {
        return false;
      }
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, PAGES);
  return more.length ? { more, pages } : null;
}

/**
 * The entries with today's Steam stories filled from the press: `entries` the
 * run's, returned in the same order; `which(e)` the ones that may be (today's).
 */
export async function fillStories({ entries, date, store, cap, which = () => true, page = readPage, client = null, log = console.log }) {
  const due = entries
    .filter((e) => which(e) && !e.mock && !e.filled && isSteamPost(e.url))
    .sort((a, b) => (b.importance ?? 1) - (a.importance ?? 1) || (b.date ?? "").localeCompare(a.date ?? ""))
    .slice(0, AT_ONCE);
  if (!due.length) return entries;
  if (!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) || !store || store.kind === "none") {
    log(`fill: ${due.length} Steam stories as Steam told them; no key or ledger, skipped`);
    return entries;
  }
  try {
    const spent = await store.spent();
    if (spent + FILL_BUDGET > cap) {
      log(`fill: month at $${spent.toFixed(2)} of $${cap}, not asked`);
      return entries;
    }
    const { raw, used } = await ask(client ?? new Anthropic(), date, due, PROMPT, 8);
    const cost = used.reduce((sum, m) => sum + costOf(m.model ?? MODEL, m.usage), 0);
    await store.charge(cost, "fill").catch(() => {});
    const g = GALLERY;
    const got = new Map();
    await Promise.all(
      due.map(async (e) => {
        const f = fillOf(raw?.[e.id]);
        if (!f) return got.set(e.id, { filled: date });
        // The outlets' own photos after Steam's: Steam's stay first, the reference.
        const theirs = [];
        for (const url of f.pages) {
          const html = await page(url);
          if (html) theirs.push(...pagePhotos(html, url).map((p) => p.url));
        }
        const photos = [...new Set([...(e.photos?.length ? e.photos : [e.image]), ...theirs].filter(Boolean))].slice(0, g.max);
        got.set(e.id, {
          body: [...e.body, ...f.more],
          also: [...new Set([...(e.also ?? []), ...f.pages])],
          ...(photos.length >= 2 ? { photos } : {}),
          filled: date,
        });
      }),
    );
    const told = [...got.values()].filter((x) => x.body);
    log(`fill: ${told.length} of ${due.length} Steam stories filled from ${[...new Set(told.flatMap((x) => x.also.map(hostOf)))].filter((h) => h && !/steampowered/.test(h)).join(", ") || "no outlet"}; $${cost.toFixed(3)}`);
    return entries.map((e) => (got.has(e.id) ? { ...e, ...got.get(e.id) } : e));
  } catch (err) {
    log(`fill: failed (${err instanceof Error ? err.message : err})`);
    return entries;
  }
}
