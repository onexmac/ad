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
 */
import fs from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { costOf } from "./store.mjs";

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

Find ${game.name}'s next season or major update that has not started yet, and the day it starts. If the story's own season, update or release has not started yet, that is the one. Search the studio's and publisher's own pages first; a few searches at most.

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

async function ask(client, date, game, story, poster) {
  let messages = [{ role: "user", content: PROMPT(date, game, story, poster) }];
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
export async function datePosters({ entries, posters, fresh = [], date, store, cap, log = console.log }) {
  const before = new Map(posters.map((n) => [n.franchise, n]));
  const settled = new Set(fresh.filter((n) => n.at).map((n) => n.franchise));
  const due = new Map();
  for (const e of [...entries].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))) {
    if (!isAbout(e) || due.has(e.franchise) || settled.has(e.franchise)) continue;
    if (before.get(e.franchise)?.asked === e.id) continue;
    due.set(e.franchise, e);
  }
  if (!due.size) return [];

  const out = [];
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
      const { raw, used } = await ask(client, date, game, story, old);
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
