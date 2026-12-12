/**
 * s2 engine: the posters' dates (Marcos, 8 Dec: "Why there aren't any dates in
 * the watch posters? If you cannot set a date via s2 (i hope you can). Run a
 * small sonnet query to find it (this goes only when a new version, update,
 * season, release date gets picked up by s2)").
 *
 * A followed game's poster is its next season or major update (edition.mjs,
 * nextUp). When a story of the issue's own on a game's new version, update,
 * season or release date is one the game's poster has not been told of yet:
 *
 *   1. by rule: the story names what it is ("Season 2", "Version 3.5",
 *      "Update 12.6.0") and its date (rules.mjs, whenOf, or the writer's) is
 *      ahead: that is the poster, dated, and no model is asked;
 *   2. else one small call: Sonnet, three web searches at most, asked only for
 *      that game's next season or update and the day it starts, in the shape
 *      the audit gives a poster (schema.mjs, NextModel). Held against the
 *      month's cap before it starts and charged to the ledger after, as the
 *      writer is; at the cap, without a key or a ledger, nothing is asked.
 *
 * One story, one telling: the poster keeps the id of the last story it was
 * told of (`asked`), through the audit's posters too, so a story never asks
 * twice; a game is asked once a run, for its newest such story.
 *
 * The followed games' own posts on Steam count as such stories, every run,
 * whether the issue carries them or not (Marcos, 8 Dec: "Weird that no first
 * descendant content isn't at posters. Or call of duty. The finals also have
 * something for the 10th"), and two more rules read them before any query:
 *
 *   schedule  a maintenance or patch notice whose schedule table says when it
 *             ends, naming the update it brings ("Update 1.4.11" in The
 *             First Descendant's notice for 9 to 10 Dec): dated, the
 *             instant the maintenance ends;
 *   beat      a game that patches on a beat (THE FINALS: "Update 12.4.0",
 *             "12.5.0", "12.6.0", a week apart): the next one, expected a beat
 *             after the last, until its post says otherwise.
 */
import fs from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { costOf } from "./store.mjs";
import { windowDays, windowIn } from "../../../lib/updatr/window.mjs";

const MODEL = process.env.UPDATR_S2_MODEL || "claude-sonnet-5-5";
/** What one query may cost at most, held against the cap before it starts (a usual one is a few cents). */
export const DATE_BUDGET = 0.15;
const FRANCHISES = JSON.parse(fs.readFileSync(new URL("../../../data/updatr/franchises.json", import.meta.url), "utf8"));
const GAMES = new Map(FRANCHISES.filter((f) => f.steam).map((f) => [f.id, f]));

/** A story on a game's new version, update, season or release date, by its title. */
const ABOUT =
  /\b(seasons?|version|update|patch|expansion|dlc|chapter|episode|release date|launch(es|ed)?|out (now|today)|arriv(es|ing)|early access|roadmap)\b|\bv?\d+\.\d+(\.\d+)?\b/i;
/** What the story names, as a poster's label. */
const LABEL = /\b(season\s+\d+(?:\s+reloaded)?|version\s+\d+(?:\.\d+)+|update\s+\d+(?:\.\d+)+|patch\s+\d+(?:\.\d+)+|chapter\s+\d+)\b|\b(\d+\.\d+(?:\.\d+)?)\b/i;
const titled = (s) => s.replace(/\s+/g, " ").replace(/\b[a-z]/g, (c) => c.toUpperCase());
export const labelOf = (title) => {
  const m = title.match(LABEL);
  if (!m) return null;
  return m[1] ? titled(m[1]) : `Version ${m[2]}`;
};
export const isAbout = (e) => GAMES.has(e.franchise) && ABOUT.test(e.title);

const PROMPT = (date, game, story, poster) => `Today is ${date}. Updatr, a video games tracker, just picked up this story on ${game.name}:

"${story.title}" (${story.source}${story.date ? `, ${story.date}` : ""})
${story.dek}
${story.url ?? ""}

${poster ? `Its poster now says: ${poster.label}${poster.name ? ` (${poster.name})` : ""}, ${poster.state}${poster.at ? ` ${poster.at}` : poster.window ? ` ${poster.window}` : ""}.` : "It has no poster yet."}

Find ${game.name}'s next season or major update that has not started yet, and the day it starts. If the story's own season, update or release has not started yet, that is the one. Search the studio's and publisher's own pages first; a few searches at most. When the studio hasn't given the day, a credible estimate counts, as "expected": a games outlet's report of the schedule, a datamine or leak it reports, or the game's own steady rhythm of seasons; give its day, or its window ("Late January"), and its site.

Answer with one JSON object and nothing else:
{"label": short ("Season 2", "Version 3.5", or the update's name), "name": what it brings, short, or null, "state": "dated" if the studio or publisher gave the date, "expected" for someone else's estimate, "tba" if nothing is announced, "at": "YYYY-MM-DD" as announced, or an ISO instant in UTC only when a source gives the time with its zone, else null, "window": for an estimate without a day ("Late January"), else null, "now": what is live now, at most 22 characters ("3.4 is live"), or null, "source": the site, "url": the page that gives the date, or null}
Never guess a date: no source, no date.`;

/** The last JSON object in a text. */
function lastObject(text) {
  const end = text.lastIndexOf("}");
  for (let start = text.lastIndexOf("{", end); start >= 0; start = text.lastIndexOf("{", start - 1)) {
    try {
      return JSON.parse(text.slice(start, end + 1));
    } catch {}
  }
  return null;
}

const DAY = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?(\.\d+)?Z)?$/;
const str = (v, max = 80) => (typeof v === "string" && v.trim() ? v.replace(/\s+/g, " ").trim().slice(0, max) : null);

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const ON_DAY = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b(?:,?\s*(\d{4}))?/i;

/**
 * An estimate's window as the poster shows it: no source in brackets (the
 * W50 poster read "Around January 22, 2027 (Game8", cut at 30), cut at a word.
 */
function windowOf(v) {
  const w = str(typeof v === "string" ? v.replace(/\s*\([^)]*\)?/g, "") : v, 80);
  if (!w || w.length <= 24) return w;
  // Too long to show: the part that names the month ("first half of February"), else cut at a word.
  const m = /\b(?:(?:early|mid|late|end of|start of|first half of|second half of)[\s-]*)?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i.exec(w);
  if (m && m[0].length <= 24) return m[0][0].toUpperCase() + m[0].slice(1);
  return w.slice(0, 25).replace(/\s+\S*$/, "");
}

/** A window that names a day ("Around January 22, 2027") as that day, YYYY-MM-DD; the next one on or after `date` when it has no year. */
function dayOf(window, date) {
  const m = window && ON_DAY.exec(window);
  if (!m) return null;
  const month = MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1;
  const day = Number(m[2]);
  if (!month || day < 1 || day > 31) return null;
  const [y, rm, rd] = date.split("-").map(Number);
  // No year: the next such day, but a day earlier this month has passed, not next year's.
  if (!m[3] && month === rm && day < rd) return null;
  const year = m[3] ? Number(m[3]) : month < rm ? y + 1 : y;
  const at = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return Number.isNaN(Date.parse(at)) ? null : at;
}

/* ---------- the game's own posts, by rule ---------- */

/** A schedule table's zones, hours from UTC. */
const ZONES = { UTC: 0, GMT: 0, PST: -8, PDT: -7, MST: -7, CST: -6, EST: -5, EDT: -4, BST: 1, CET: 1, CEST: 2, KST: 9, JST: 9 };
/** A row's span: "2026.12.09 (Wed) 21:00 – 2026.12.10 (Thu) 07:00" (dots, hyphens or slashes). */
const SPAN = /(\d{4})[./-](\d{1,2})[./-](\d{1,2})\s*(?:\([A-Za-z]+\))?\s*(\d{1,2}):(\d{2})\s*[–—~-]\s*(\d{4})[./-](\d{1,2})[./-](\d{1,2})\s*(?:\([A-Za-z]+\))?\s*(\d{1,2}):(\d{2})/;
/** What a post names, never a bare number (a schedule's dates are numbers too). */
const NAMED = /\b(season\s+\d+(?:\s+reloaded)?|version\s+\d+(?:\.\d+)+|update\s+\d+(?:\.\d+)+|patch\s+\d+(?:\.\d+)+|chapter\s+\d+)\b/i;
const dayIn = (ms) => new Date(ms - 6 * 3600000).toISOString().slice(0, 10);

/**
 * A maintenance or patch notice's schedule: the update it names, the instant
 * the maintenance ends (the first row whose zone is known), and the first
 * thing it lists. Null when it names no update (a plain maintenance).
 */
export function scheduleOf(post) {
  if (!/maintenance|schedule/i.test(post.title ?? "")) return null;
  const lines = (post.text ?? "").split("\n").map((l) => l.trim());
  let end = null;
  for (let i = 0; i < lines.length && end === null; i++) {
    const zone = lines[i].match(/^([A-Z]{3,4})$/)?.[1] ?? lines[i].match(/^([A-Z]{3,4})\b/)?.[1];
    if (!(zone in ZONES)) continue;
    const m = (SPAN.exec(lines[i]) ?? SPAN.exec(lines[i + 1] ?? ""));
    if (!m) continue;
    const [, , , , , , y, mo, d, h, mi] = m.map(Number);
    end = Date.UTC(y, mo - 1, d, h - ZONES[zone], mi);
  }
  const named = (post.text ?? "").match(NAMED)?.[1] ?? (post.title ?? "").match(NAMED)?.[1];
  if (end === null || !named) return null;
  const at = lines.findIndex((l) => /^■?\s*(maintenance|update|patch)?\s*details/i.test(l));
  const first = at >= 0 ? lines.slice(at + 1).find((l) => /^[-•·]\s*\S/.test(l)) : null;
  return { label: titled(named), at: new Date(end).toISOString().replace(/\.000Z$/, "Z"), name: first ? str(first.replace(/^[-•·]\s*/, "").replace(/['‘’]/g, ""), 60) : null };
}

/**
 * The next patch of a game that patches on a beat: its last three "Update
 * X.Y.Z" posts a steady week or two apart (a day either way), the next
 * expected a beat after the last, its minor number one up. Null when there is
 * no beat or its day has passed.
 */
export function beatOf(posts, date) {
  const ups = posts
    .filter((p) => /^update\s+\d+\.\d+\.\d+\s*$/i.test(p.title ?? "") && p.published)
    .sort((a, b) => Date.parse(b.published) - Date.parse(a.published))
    .slice(0, 4);
  if (ups.length < 3) return null;
  const at = ups.map((p) => Date.parse(p.published));
  const gaps = at.slice(1).map((t, i) => (at[i] - t) / 86400000);
  const beat = Math.round([...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 2)]);
  if (beat < 6 || beat > 15 || gaps.some((g) => Math.abs(g - beat) > 1)) return null;
  const day = dayIn(at[0] + beat * 86400000);
  if (day <= date) return null;
  const [maj, min] = ups[0].title.match(/(\d+)\.(\d+)\.\d+/).slice(1).map(Number);
  return { label: `Update ${maj}.${min + 1}.0`, at: day, url: ups[0].url, last: ups[0] };
}

/** A game's own post as a story the query may be asked of (asked once: its id). */
const storyOf = (post) => ({
  id: `stm-${post.key}`,
  franchise: post.franchise,
  title: post.title,
  dek: (post.text ?? "").replace(/\s+/g, " ").slice(0, 280),
  source: "Steam",
  url: post.url,
  date: post.published ? dayIn(Date.parse(post.published)) : undefined,
});

/** The model's answer as a poster (NextModel), or null when it is not one. */
function posterOf(raw, franchise, date) {
  if (!raw || typeof raw !== "object") return null;
  const label = str(raw.label, 40);
  let state = ["dated", "expected", "tba"].includes(raw.state) ? raw.state : null;
  if (!label || !state) return null;
  let at = typeof raw.at === "string" && DAY.test(raw.at) ? raw.at : null;
  let window = at ? null : windowOf(raw.window);
  // A window that names its day is that day: the poster shows it, marked as an estimate unless the studio gave it.
  const day = !at && state !== "tba" ? dayOf(window, date) : null;
  if (day) [at, window, state] = [day, null, state === "dated" ? "dated" : "expected"];
  return {
    franchise,
    label,
    name: str(raw.name, 60),
    state: state === "dated" && !at ? "tba" : state,
    at,
    window,
    now: str(raw.now, 22),
    source: str(raw.source, 40) ?? "Updatr tracker",
    url: typeof raw.url === "string" && /^https?:\/\//.test(raw.url) ? raw.url : null,
    also: [],
  };
}

async function ask(client, prompt) {
  let messages = [{ role: "user", content: prompt }];
  const used = [];
  // The server's search loop can pause; resume it as it is, twice at most.
  for (let turn = 0; turn < 3; turn++) {
    const message = await client.beta.messages
      .stream({
        model: MODEL,
        max_tokens: 4000,
        output_config: { effort: "low" },
        tools: [{ type: "web_search_20260209", name: "web_search", max_uses: 3 }],
        messages,
      })
      .finalMessage();
    used.push(message);
    if (message.stop_reason !== "pause_turn") {
      const text = message.content
        .filter((b) => b.type === "text")
        .map((b) => b.text)
        .join("\n");
      return { raw: message.stop_reason === "end_turn" ? lastObject(text) : null, used };
    }
    messages = [messages[0], { role: "assistant", content: message.content }];
  }
  return { raw: null, used };
}

/**
 * Today's posters from the stories: `entries` the issue's own (this run's and
 * the week's), newest first; `posters` the edition's; `fresh` the audit's of
 * today, which s2 leaves alone when they have a day. Returns posters in the
 * audit's shape (NextModel) with `asked`, each over the game's old one.
 */
export async function datePosters({ entries, official = [], posters, fresh = [], date, store, cap, log = console.log }) {
  const before = new Map(posters.map((n) => [n.franchise, n]));
  const settled = new Set(fresh.filter((n) => n.at).map((n) => n.franchise));
  const out = [];
  // A poster dated ahead, no later than `at`: what the rule found is no news.
  const ahead = (n, at) => n?.at && n.at.slice(0, 10) > date && n.at.slice(0, 10) <= at.slice(0, 10) && n.state === "dated";
  // The game's own posts, by rule first: a schedule notice, else the beat.
  const recent = official.filter((p) => GAMES.has(p.franchise) && p.published && dayIn(Date.parse(p.published)) >= dayIn(Date.parse(`${date}T12:00:00-06:00`) - 21 * 86400000));
  const ruled = new Set();
  for (const franchise of GAMES.keys()) {
    const posts = recent.filter((p) => p.franchise === franchise).sort((a, b) => Date.parse(b.published) - Date.parse(a.published));
    const old = before.get(franchise) ?? fresh.find((n) => n.franchise === franchise);
    const notice = posts.map((p) => ({ p, s: scheduleOf(p) })).find(({ s }) => s && s.at.slice(0, 10) >= date && Date.parse(s.at) > Date.parse(`${date}T00:00:00-06:00`));
    const beat = notice ? null : beatOf(official.filter((p) => p.franchise === franchise), date);
    const rule = notice
      ? { label: notice.s.label, name: notice.s.name, state: "dated", at: notice.s.at, url: notice.p.url, why: "schedule" }
      : beat
        ? { label: beat.label, name: null, state: "expected", at: beat.at, url: beat.url, why: "beat" }
        : null;
    if (!rule) continue;
    ruled.add(franchise);
    if (ahead(old, rule.at) && (old.label ?? "").toLowerCase() !== rule.label.toLowerCase()) continue;
    out.push({ franchise, label: rule.label, name: rule.name, state: rule.state, at: rule.at, window: null, now: old?.now ?? null, source: "Steam", url: rule.url, also: [], ...(old?.asked ? { asked: old.asked } : {}) });
    log(`dates: ${franchise} ${rule.label} ${rule.state} ${rule.at}, by rule (${rule.why})`);
  }
  const due = new Map();
  // A game's own post asks only for a poster with no day or window ahead: one that has one is told by the stories.
  const dated = (f) => {
    const n = before.get(f);
    return !!n && n.state !== "tba" && (n.at ? n.at.slice(0, 10) > date : !!n.window);
  };
  const told = [...entries, ...recent.map(storyOf).filter((e) => !dated(e.franchise))].filter((e) => !ruled.has(e.franchise));
  for (const e of told.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))) {
    if (!isAbout(e) || due.has(e.franchise) || settled.has(e.franchise)) continue;
    if (before.get(e.franchise)?.asked === e.id) continue;
    due.set(e.franchise, e);
  }
  if (!due.size) return out;

  let client = null;
  let spent = null;
  const canAsk = !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) && store?.kind !== "none";
  for (const [franchise, story] of due) {
    const game = GAMES.get(franchise);
    const old = before.get(franchise);
    // 1. By rule: it names what it is and it is ahead.
    const label = labelOf(story.title);
    if (label && story.when && story.when > date) {
      out.push({ franchise, label, name: null, state: "dated", at: story.when, window: null, now: old?.now ?? null, source: story.source, url: story.url ?? null, also: [], asked: story.id });
      log(`dates: ${franchise} ${label} on ${story.when}, by rule`);
      continue;
    }
    // A poster already dated ahead for what the story names: nothing new to ask.
    if (label && old?.at && old.at.slice(0, 10) > date && old.label.toLowerCase() === label.toLowerCase()) {
      out.push({ ...old, name: old.name ?? null, window: old.window ?? null, now: old.now ?? null, url: old.url ?? null, at: old.at, also: [], asked: story.id });
      continue;
    }
    // 2. One small query, within the cap.
    if (!canAsk) {
      log(`dates: ${franchise} needs a query (${story.title}); no key or ledger, skipped`);
      continue;
    }
    try {
      spent ??= await store.spent();
      if (spent + DATE_BUDGET > cap) {
        log(`dates: month at $${spent.toFixed(2)} of $${cap}, ${franchise} not asked`);
        continue;
      }
      client ??= new Anthropic();
      const { raw, used } = await ask(client, PROMPT(date, game, story, old));
      const cost = used.reduce((sum, m) => sum + costOf(m.model ?? MODEL, m.usage), 0);
      spent = await store.charge(cost, "dates").catch(() => spent + cost);
      const poster = posterOf(raw, franchise, date);
      if (!poster) {
        log(`dates: ${franchise} asked, no answer to use; $${cost.toFixed(3)}`);
        continue;
      }
      out.push({ ...poster, asked: story.id });
      log(`dates: ${franchise} ${poster.label} ${poster.state}${poster.at ? ` ${poster.at}` : poster.window ? ` ${poster.window}` : ""}, asked; $${cost.toFixed(3)} (month $${spent.toFixed(2)} of $${cap})`);
    } catch (err) {
      log(`dates: ${franchise} query failed (${err instanceof Error ? err.message : err})`);
    }
  }
  return out;
}

/*
 * What the reader follows (Marcos, 11 Dec: "I'm marking more watching items
 * on update but the watched section doesn't show them"). The cards up front
 * were only the followed games' posters; an entry the reader marks to watch
 * now gets a card too, dated. One that carries its date (`when`, ahead) the
 * app dates itself. Every other one gets its ETA here, every run, the
 * refresh's too (Marcos, 11 Dec: "Watching can be many pages (all needed to
 * show all the currently watches with etas"):
 *
 *   1. by rule: the window its own words state ("heads to Xbox in Spring
 *      2027", "a February release"; lib/updatr/window.mjs), with no query;
 *   2. else one small query on what it points to and when, the newest
 *      follows first; then, with asks to spare, a query for the day of one
 *      the rule found only a window for. At most WATCH_ASKS a run, and only
 *      within WATCH_SHARE of the month's cap, so the writer keeps its last
 *      part. An entry is asked once; one that found no date, again after a
 *      week.
 *
 * Kept on the edition as `watching`, one per entry (`item`); one with no
 * date stays off the cards (Marcos, 7 Dec: "Only the ones where you have set
 * dates") and on the Watching list as being looked up, or not announced.
 */
const WATCH_PROMPT = (date, story) => `Today is ${date}. The reader of Updatr, a magazine of video games, film, TV and culture, follows this story, to be told when what it points to happens:

"${story.title}" (${story.source}${story.date ? `, ${story.date}` : ""})
${story.dek ?? ""}
${story.url ?? ""}

Find the next thing it points to that has not happened yet (the release, launch, season, episode, premiere, event or update the story is about) and the day it happens. Search the maker's own pages first; a few searches at most. When the maker hasn't given the day, a credible estimate counts, as "expected": a trusted outlet's report of the schedule; give its day, or its window ("Late January"), and its site.

Answer with one JSON object and nothing else:
{"label": what it is, short, at most 28 characters ("Season 4", "Spyro: A Realm Beyond", "The White Lotus S4"), "name": null, "state": "dated" if the maker gave the date, "expected" for someone else's estimate, "tba" if nothing is announced, "at": "YYYY-MM-DD" as announced, or an ISO instant in UTC only when a source gives the time with its zone, else null, "window": for an estimate without a day ("Late January"), else null, "now": null, "source": the site, "url": the page that gives the date, or null}
Never guess a date: no source, no date.`;

/** At most this many queries a run for the entries the reader follows. */
export const WATCH_ASKS = 10;
/** Their queries stop at this share of the month's cap: the writer keeps the rest. */
export const WATCH_SHARE = 0.8;
const WEEK = 7 * 86400000;

/** A poster in the audit's shape as the edition stores it: no nulls. */
const stored = (poster) => Object.fromEntries(Object.entries(poster).filter(([, v]) => v !== null && v !== undefined));

/** A looked-up date that still stands on `date`: a day ahead; a window not yet over (a rule's, once asked about); none found, for a week. */
function stands(was, date) {
  if (was.at) return was.at.slice(0, 10) >= date;
  if (was.window) return (windowDays(was.window, was.checked ?? date)?.to ?? "9999-12-31") >= date && (!was.rule || !!was.checked);
  return !!was.checked && Date.parse(`${date}T12:00:00Z`) - Date.parse(`${was.checked}T12:00:00Z`) < WEEK;
}

/**
 * The followed entries' dates: `ids` the reader's follows, newest first;
 * `entries` every entry the editions hold; `old` the edition's `watching`.
 * Returns the new `watching`, one per followed entry found.
 */
export async function dateWatched({ ids = [], entries, old = [], date, store, cap, most = WATCH_ASKS, log = console.log }) {
  const byId = new Map(entries.map((e) => [e.id, e]));
  const before = new Map(old.filter((n) => n.item).map((n) => [n.item, n]));
  const out = [];
  const queue = [];
  for (const id of ids) {
    const e = byId.get(id);
    const was = before.get(id);
    // Its own date, ahead: the app reads it off the entry.
    if (e?.when && e.when > date) continue;
    if (was && stands(was, date)) {
      out.push(was);
      continue;
    }
    if (!e) {
      if (was) out.push(was);
      continue;
    }
    // By rule: the window its words state, kept until a query finds its day.
    const w = windowIn(`${e.title}. ${e.dek ?? ""}`, e.date ?? date, date);
    const ruled = w
      ? { item: id, franchise: e.franchise, label: str(e.title, 28) ?? "Followed", state: "expected", window: w.window, source: e.source ?? "Updatr tracker", ...(e.url ? { url: e.url } : {}), rule: true }
      : null;
    queue.push({ id, e, was, ruled });
  }
  // Ask first for those with nothing, then for the day of those the rule gave a window.
  queue.sort((a, b) => Number(!!a.ruled) - Number(!!b.ruled));
  let asks = 0;
  let client = null;
  let spent = null;
  const canAsk = !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) && store?.kind !== "none";
  const keep = (q) => {
    const k = q.ruled ?? q.was;
    if (k) out.push(k);
  };
  for (const q of queue) {
    const { id, e, ruled } = q;
    if (!canAsk || asks >= most) {
      keep(q);
      continue;
    }
    try {
      spent ??= await store.spent();
      if (spent + DATE_BUDGET > cap * WATCH_SHARE) {
        log(`dates: month at $${spent.toFixed(2)} of $${cap} (followed stop at ${Math.round(WATCH_SHARE * 100)}%), "${e.title.slice(0, 40)}" not asked`);
        keep(q);
        continue;
      }
      client ??= new Anthropic();
      asks++;
      const { raw, used } = await ask(client, WATCH_PROMPT(date, e));
      const cost = used.reduce((sum, m) => sum + costOf(m.model ?? MODEL, m.usage), 0);
      spent = await store.charge(cost, "dates").catch(() => spent + cost);
      const poster = posterOf(raw, e.franchise, date);
      const at = poster?.at && poster.at.slice(0, 10) >= date ? poster.at : null;
      const found = !!poster && poster.state !== "tba" && !!(at || poster.window);
      out.push(
        found
          ? { ...stored({ ...poster, at }), item: id, checked: date }
          : ruled
            ? { ...ruled, checked: date }
            : { item: id, franchise: e.franchise, label: str(e.title, 28) ?? "Followed", state: "tba", source: e.source ?? "Updatr tracker", checked: date },
      );
      log(`dates: followed "${e.title.slice(0, 40)}" ${found ? `${poster.state} ${at ?? poster.window}` : ruled ? `kept ${ruled.window}` : "no date"}; $${cost.toFixed(3)} (month $${spent.toFixed(2)} of $${cap})`);
    } catch (err) {
      log(`dates: followed "${e.title.slice(0, 40)}" query failed (${err instanceof Error ? err.message : err})`);
      keep(q);
    }
  }
  const byRule = out.filter((n) => n.rule && !n.checked).length;
  if (queue.length) log(`dates: ${ids.length} followed, ${out.length} dated or looked up (${byRule} by their own words), ${asks} asked`);
  return out;
}
