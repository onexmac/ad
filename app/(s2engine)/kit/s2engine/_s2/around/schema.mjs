/**
 * Updatr: the shape of one edition on disk (data/updatr/<year>-W<week>.json).
 *
 * An edition is a week's issue (Nº = ISO week). The daily run updates the
 * week's file: new entries are added, an entry whose story moved on is
 * replaced under the same id. `suggestions` is the new content: video games
 * news beyond the list, from the reader's sources (data/updatr/channels.json),
 * which their own taste picks from (half of what the issue shows, by
 * default), and Random's, marked `random`: from any top source, on the
 * topics the reader sees most (the algorithm's mix, lib/updatr/mix.ts).
 *
 * The model fills the brief through structured output; photos and numbering
 * come after. Dates the sources don't give are null: nothing is invented.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseYouTube } from "./video.mjs";
import { z } from "zod";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
/** What the reader follows (shared with the app). */
export const FRANCHISES = JSON.parse(fs.readFileSync(path.join(ROOT, "data/updatr/franchises.json"), "utf8"));
export const KINDS = ["game", "collab", "skin", "character", "movie", "book", "tv", "article", "shoot"];
export const STATUSES = ["out", "live", "upcoming"];

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** One entry as the model writes it. */
export const Entry = z.object({
  id: z.string(),
  franchise: z.enum(FRANCHISES.map((f) => f.id)),
  kind: z.enum(KINDS),
  status: z.enum(STATUSES),
  importance: z.number().int(),
  title: z.string(),
  dek: z.string(),
  body: z.array(z.string()),
  date: day.nullable(),
  when: day.nullable(),
  tags: z.array(z.string()),
  /** The game's genre as its store page or the press puts it; null for what is not one game. */
  genre: z.string().nullable(),
  source: z.string(),
  url: z.string().nullable(),
  /** Other pages on the same story: where a picture is looked for when the source has none. */
  also: z.array(z.string()),
  image: z.string().nullable(),
  /** The story's video on YouTube (its URL), when the notes have one. */
  video: z.string().nullable(),
});

/** The followed games (the posters at the top are theirs; film, books, TV and the radar have none). */
export const GAMES = FRANCHISES.filter((f) => !["film", "books", "tv", "radar", "magz", "shoots"].includes(f.id)).map((f) => f.id);

/** A game's next season or major update, as the model writes it. */
export const NextModel = z.object({
  franchise: z.enum(GAMES),
  label: z.string(),
  name: z.string().nullable(),
  state: z.enum(["dated", "expected", "tba"]),
  /** YYYY-MM-DD as announced, or an ISO instant in UTC when a source gives the time. */
  at: z.string().nullable(),
  window: z.string().nullable(),
  now: z.string().nullable(),
  source: z.string(),
  url: z.string().nullable(),
  also: z.array(z.string()),
});

/** As stored in the edition (the app's NextUp). */
export const StoredNext = z.object({
  franchise: z.string(),
  label: z.string(),
  name: z.string().optional(),
  state: z.enum(["dated", "expected", "tba"]),
  at: z.string().optional(),
  window: z.string().optional(),
  now: z.string().optional(),
  source: z.string(),
  url: z.string().optional(),
  image: z.string().optional(),
  /** The id of the last story the poster was told of (s2/dates.mjs): a story asks once. */
  asked: z.string().optional(),
  /** The update's own video, among the channels' uploads and the stories' videos (posters.mjs). */
  video: z
    .object({ id: z.string(), kind: z.enum(["video", "short"]), title: z.string().optional(), by: z.string().optional(), thumb: z.string().optional() })
    .optional(),
  /** What else it rests on: its video's page, the story it was told of, the other pages its date was read from. */
  also: z.array(z.string()).optional(),
  /** On an entry the reader follows (Edition.watching): the entry's id, and the day its date was last looked up (s2/dates.mjs, dateWatched). */
  item: z.string().optional(),
  checked: z.string().optional(),
  /** Its window read by rule from the entry's own words (lib/updatr/window.mjs), not by a query. */
  rule: z.boolean().optional(),
});

/**
 * What the model writes: the week's entries, the suggestion pool, and, for
 * entries already in the tracker without a picture, other pages on their
 * story where one may be found.
 */
export const Brief = z.object({
  items: z.array(Entry),
  suggestions: z.array(Entry),
  /** Random's: from any top source, on the topics the reader sees most (lib/updatr/mix.ts); [] when their mix gives it nothing. */
  random: z.array(Entry),
  pictures: z.array(z.object({ id: z.string(), also: z.array(z.string()) })),
  next: z.array(NextModel),
});

/** An entry as stored: empty fields left out, the app's Item shape. */
export const Stored = z.object({
  id: z.string(),
  franchise: z.string(),
  kind: z.enum(KINDS),
  status: z.enum(STATUSES),
  importance: z.number().int().optional(),
  title: z.string(),
  dek: z.string(),
  body: z.array(z.string()),
  date: day.nullable(),
  when: day.optional(),
  tags: z.array(z.string()).optional(),
  genre: z.string().optional(),
  source: z.string(),
  url: z.string().optional(),
  /**
   * The same story's other pages: other outlets' (s2's twins, the audit's
   * pages) and the videos a story tells but doesn't play (lib/updatr/tells.mjs).
   * The open article lists them under its own source (Marcos, 8 Dec: "When a
   * story has dupes you can have at the bottom a boxed button link with the
   * source (on the open article, not on main)").
   */
  also: z.array(z.string()).optional(),
  image: z.string().optional(),
  /** Checked against YouTube (scripts/updatr/video.mjs). */
  video: z
    .object({ id: z.string(), kind: z.enum(["video", "short"]), title: z.string().optional(), by: z.string().optional(), thumb: z.string().optional() })
    .optional(),
  mock: z.boolean().optional(),
  /** A trailer from one of the channels (channels.mjs), not a story of the research. */
  reel: z.boolean().optional(),
  /** A trailer's about (s2/about.mjs): what the game is and what is different. */
  about: z.string().optional(),
  /** The standfirst a roomy page shows under the title (s2/write.mjs for news, s2/about.mjs for magazine pieces): two or three sentences. */
  summary: z.string().optional(),
  /** Random's: from any top source, on the topics the reader sees most (lib/updatr/mix.ts), not only from the reader's sources. */
  random: z.boolean().optional(),
  /**
   * The day (Costa Rica) the run that brought it ran: each day's issue holds
   * only that day's (Marcos, 9 Dec: "Each daily edition (between times of the
   * day is ok) cannot repeat news from yesterday"; MagazineScreen).
   */
  added: day.optional(),
  /**
   * A story's photos, the first the plate's: a photoshoot's (scripts/updatr/s2/shoots.mjs),
   * or any article's, its page's own (s2/magz.mjs, galleryOf, withPagePhotos). Opened, a vertical gallery.
   */
  photos: z.array(z.string()).optional(),
  /** A books piece's covers, each to the book's page on Amazon, by the photo's address (s2/magz.mjs, bookLinks). */
  buy: z.record(z.string(), z.string()).optional(),
  /** The book on each of a books piece's covers, by the photo's address (s2/magz.mjs, bookShelf): its title and author. */
  shelf: z.record(z.string(), z.object({ title: z.string(), author: z.string().optional() })).optional(),
  /**
   * Where its picture is held when a box crops it (scripts/updatr/faces.mjs):
   * 0 to 1 of the picture's width and height, its faces' (Marcos, 10 Dec:
   * "Don't crop faces on posts"), or the top of a tall one with none.
   */
  focus: z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) }).optional(),
  /**
   * A stand-in picture: the story's page had none, so one of its topic's
   * (scripts/updatr/standin.mjs), and where it is from.
   */
  standin: z.object({ from: z.string(), topic: z.string(), page: z.string().optional() }).optional(),
  /** The day a game's Steam post was filled from the press (s2/fill.mjs), found or not: asked once. */
  filled: day.optional(),
  /** When the 1 pm refresh rotated it out of the live issue (the reader had seen it); the 7 pm full edition brings it back (edition.mjs). */
  away: z.string().optional(),
  /** Its topics, up to 20 node ids, the most telling first (scripts/updatr/s2/nodes.mjs). Never shown: they teach s2 what the reader favors. */
  nodes: z.array(z.string()).max(20).optional(),
});

/** The cover's clip (scripts/updatr/cover.mjs) and the entry it is of. */
export const StoredCover = z.object({
  item: z.string(),
  /** None when its entry had no footage to cut (scripts/updatr/cover.mjs): the cover is then the entry's own picture. */
  clip: z.string().optional(),
  still: z.string().optional(),
  /** The day it was made: one a day. */
  day: z.string().optional(),
  name: z.string().optional(),
  source: z.string().optional(),
  url: z.string().optional(),
  trailer: z.number().int().optional(),
});

/** The whole file. */
export const Edition = z.object({
  schemaVersion: z.literal(1),
  year: z.number().int(),
  week: z.number().int(),
  /** The day of the last update (Costa Rica): the app's "today". */
  date: day,
  updatedAt: z.string(),
  isSample: z.boolean(),
  items: z.array(Stored),
  suggestions: z.array(Stored),
  next: z.array(StoredNext).optional(),
  /** The dates of the entries the reader follows, beside the games' posters (s2/dates.mjs, dateWatched). */
  watching: z.array(StoredNext).optional(),
  cover: StoredCover.optional(),
  /** Which of the day's editions the file is now (edition.mjs, EDITIONS): the 7 pm full one is what the archive keeps. */
  run: z.enum(["morning", "refresh", "full"]).optional(),
  /** The stories this week's editions have led with, so each edition leads with another (scripts/updatr/cover.mjs). */
  led: z.array(z.string()).optional(),
  /** The Steam trailers this week's covers were cut from, so no day's clip is one seen before (scripts/updatr/cover.mjs). */
  shown: z.array(z.number().int()).optional(),
  /** Every video the issue ever carried, its dropped ones too, so none comes back as new (edition.mjs, channels.mjs). */
  aired: z.array(z.string()).optional(),
});

const slug = (s) =>
  String(s || "x")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "x";

/** Model entry → stored entry (nulls dropped). */
export function store(e) {
  const out = { ...e };
  for (const k of ["when", "url", "image", "video", "genre"]) if (out[k] == null) delete out[k];
  if (!out.tags?.length) delete out.tags;
  if (!out.nodes?.length) delete out.nodes;
  // The picture search reads them first; the open article lists them (Stored.also).
  if (!out.also?.length) delete out.also;
  return out;
}

/**
 * What the schema alone can't hold the model to: ids unique and slugged (an
 * id is a story's identity across days, so a followed one is found again),
 * importance 1..3, a few paragraphs, no suggestion repeating an entry.
 */
export function tidy(brief) {
  const problems = [];
  const seen = new Set();
  const uniq = (id) => {
    const base = slug(id);
    let out = base;
    for (let i = 2; seen.has(out); i++) out = `${base}-${i}`;
    seen.add(out);
    return out;
  };
  const fix = (e) => ({
    ...e,
    id: uniq(e.id),
    importance: Math.max(1, Math.min(3, Math.round(e.importance || 1))),
    body: e.body.filter(Boolean).slice(0, 4),
    tags: e.tags.map((t) => t.toLowerCase().trim()).filter(Boolean).slice(0, 3),
    // One or two words, capitalised as a sentence ("Extraction shooter"), or nothing.
    genre: e.genre?.trim() ? e.genre.trim().replace(/^./, (c) => c.toUpperCase()).slice(0, 24) : null,
    also: [...new Set((e.also ?? []).filter((u) => /^https?:\/\//.test(u) && u !== e.url))].slice(0, 3),
    // The feed's own picture when s2 gives one (an https link); the research gives none, found later.
    image: typeof e.image === "string" && /^https:\/\//.test(e.image) ? e.image : null,
    // Kept as the URL here; checked against YouTube, and stored as what it is, when the edition is written.
    video: e.video && parseYouTube(e.video) ? e.video : null,
  });
  // An entry nobody can check is not published: without a source page it is
  // dropped here, so an earlier, sourced version of the same story stays.
  const sourced = (e) => {
    if (e.url && /^https?:\/\//.test(e.url)) return true;
    problems.push(`${slug(e.id)}: no source url, dropped`);
    return false;
  };
  const items = brief.items.filter(sourced).map(fix);
  const titles = new Set(items.map((e) => e.title.toLowerCase()));
  const ids = new Set(items.map((e) => e.id));
  const suggestions = brief.suggestions
    .filter(sourced)
    .filter((e) => !titles.has(e.title.toLowerCase()) && !ids.has(slug(e.id)))
    .map(fix);
  for (const e of suggestions) titles.add(e.title.toLowerCase());
  const random = (brief.random ?? [])
    .filter(sourced)
    .filter((e) => !titles.has(e.title.toLowerCase()) && !ids.has(slug(e.id)))
    .map(fix)
    .map((e) => ({ ...e, franchise: "radar", random: true }));
  for (const e of [...items, ...suggestions, ...random]) if (!e.body.length) problems.push(`${e.id}: no body`);
  const pictures = (brief.pictures ?? [])
    .map((p) => ({ id: slug(p.id), also: [...new Set(p.also.filter((u) => /^https?:\/\//.test(u)))].slice(0, 3) }))
    .filter((p) => p.also.length);
  // Posters: one per game, a date only in a form the app reads, and a short "now".
  const DAY = /^\d{4}-\d{2}-\d{2}$/;
  const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?Z$/;
  const seenGame = new Set();
  const next = (brief.next ?? [])
    .filter((n) => !seenGame.has(n.franchise) && seenGame.add(n.franchise))
    .map((n) => {
      const at = n.at && (DAY.test(n.at) || INSTANT.test(n.at)) ? n.at : null;
      if (n.at && !at) problems.push(`next ${n.franchise}: unreadable date "${n.at}", dropped`);
      const state = n.state !== "tba" && !at && !n.window ? "tba" : n.state;
      return {
        ...n,
        state,
        at,
        now: n.now ? n.now.slice(0, 28) : null,
        url: n.url && /^https?:\/\//.test(n.url) ? n.url : null,
        also: [...new Set(n.also.filter((u) => /^https?:\/\//.test(u)))].slice(0, 3),
      };
    });
  return { brief: { items, suggestions, random, pictures, next }, problems };
}
