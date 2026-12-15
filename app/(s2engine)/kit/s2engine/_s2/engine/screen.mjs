/**
 * s2 engine: film and TV trailers (Marcos, 7 Dec: "I would be happy to see a
 * trailer of a movie I like in there"). Read from the studios' and streamers'
 * own YouTube channels (data/updatr/s2.json, screen) and chosen by rule, no
 * model: a trailer the reader is waiting for (the rules' `watching`, or a film
 * or show they liked or follow in the app) always; a big one on what they
 * like (sci-fi, anime, superheroes, game adaptations…) after it; one they
 * turned down never. Shown on pages of their own, Film & TV (Marcos, 9 Dec:
 * "remove the dates section and have a trailers section (movies and tv
 * shows)"), marked by their franchise, film or tv.
 */
import { blurb, cleanTitle, parseFeed, saysTrailer } from "../channels.mjs";
import { checkVideo } from "../video.mjs";
import { re, whenOf, words } from "./rules.mjs";

const HOUR = 3600000;
const CR = 6 * HOUR;
const crDay = (ms) => new Date(ms - CR).toISOString().slice(0, 10);

/** A trailer of the screen, not of a game: one of these is shown apart from the channels' (edition.mjs). */
export const isScreen = (e) => e.reel === true && (e.franchise === "film" || e.franchise === "tv");

async function readFeed(channel) {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channel.id}`, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

/**
 * A studio's title without its dressing: up to the part that says trailer,
 * so the streamer's name, the year tag and the cast after it go
 * ("Visitation (2027) – Trailer – Olivia Cooke, …" → "Visitation – Trailer").
 */
export function screenTitle(raw) {
  const parts = cleanTitle(raw)
    .replace(/\s*\((?:\d{4})(?:\s+movie)?\)/gi, "")
    .split(/\u00a0– /);
  const at = parts.findIndex((p) => saysTrailer(p));
  return (at >= 0 ? parts.slice(0, at + 1) : parts).join("\u00a0– ").trim();
}
/** A title's words that tell one film from another (not "trailer", "teaser", "new"…). */
const filmWords = (t) => new Set([...words(t)].filter((w) => !/^(trailer|teaser|avance|oficial|official|new|final|first|look|main|full|\d)$/.test(w)));

/** Two titles of one film or show (a trailer the games' channels also carry: GameTrailers uploads studios' ones too). */
export function sameFilm(a, b) {
  const x = filmWords(screenTitle(a));
  const y = filmWords(screenTitle(b));
  let both = 0;
  for (const w of x) if (y.has(w)) both++;
  return x.size > 0 && y.size > 0 && both / Math.min(x.size, y.size) >= 0.6;
}

/** A film's or show's name in a liked story's title: its words that say something (four letters or more). */
const nameWords = (title) => [...words(title)].filter((w) => w.length >= 4 && !/^\d/.test(w));
/** Does a trailer's title name it? Two of its words, or its only one. */
const names = (want, title) => {
  if (!want.length) return false;
  const have = words(title);
  const hits = want.filter((w) => have.has(w)).length;
  return hits >= Math.min(2, want.length);
};

/** The film and TV stories a taste line names ("Title [film, movie; tags]", scripts/updatr/reader.mjs). */
const screenTitles = (lines = []) => lines.filter((l) => /\[(film|tv),/.test(l)).map((l) => l.replace(/\s*\[.*$/, ""));

/**
 * The week's screen trailers: the ones the week keeps, plus at most `perRun`
 * new ones, `perWeek` in all. `before`: last week's, which none of the new
 * ones repeats (the same upload or the same film). `taste` is the reader's
 * (reader.mjs), or null.
 */
export async function screenTrailers({ rules, date, days, kept = [], before = [], taste = null, read = readFeed, check = checkVideo, log = console.log }) {
  const S = rules.screen;
  if (!S?.channels?.length) return kept;
  const like = re(S.like);
  const series = re(S.series);
  const movie = re(S.movie);
  const end = Date.parse(`${date}T23:59:59-06:00`);
  const start = Date.parse(`${date}T00:00:00-06:00`) - Math.max(days, 2) * 24 * HOUR;

  const waiting = [...(S.watching ?? []), ...screenTitles(taste?.more), ...screenTitles(taste?.following)].map(nameWords).filter((w) => w.length);
  const unwanted = screenTitles(taste?.less).map(nameWords).filter((w) => w.length);

  const feeds = await Promise.all(
    S.channels.map(async (c) => {
      try {
        return parseFeed(await read(c), c).map((u) => ({ ...u, by: c.name, home: c }));
      } catch (err) {
        log(`screen: ${c.name}'s feed did not answer (${err instanceof Error ? err.message : err})`);
        return [];
      }
    }),
  );
  // `before`: last week's, shown already: none of their trailers, and no other upload of their films.
  const keptVids = new Set([...kept, ...before].map((e) => e.video?.id).filter(Boolean));
  const keptWords = [...kept, ...before].map((e) => filmWords(e.title));
  const fresh = [];
  for (const u of feeds.flat()) {
    if (u.short || !saysTrailer(u.title) || !(u.at >= start && u.at <= end) || keptVids.has(u.vid)) continue;
    const title = screenTitle(u.title);
    if (unwanted.some((w) => names(w, title))) continue;
    const waited = waiting.some((w) => names(w, title));
    const liked = like.test(`${u.title}\n${u.text}`) || (u.home.tags ?? []).some((t) => like.test(t));
    // A channel that is `only: watching` (a Spanish-language one) gives only what the reader waits for.
    if (!waited && (u.home.only === "watching" || !(liked && u.views >= S.bar))) continue;
    fresh.push({ ...u, title, waited, w: filmWords(title) });
  }
  // One film, one trailer: the most watched upload of it, and none of a film the week already shows.
  fresh.sort((a, b) => Number(b.waited) - Number(a.waited) || b.views - a.views);
  const sameFilm = (a, b) => {
    let both = 0;
    for (const x of a) if (b.has(x)) both++;
    return a.size > 0 && b.size > 0 && both / Math.min(a.size, b.size) >= 0.6;
  };
  const picks = [];
  for (const u of fresh) {
    if (picks.length >= S.perRun || kept.length + picks.length >= S.perWeek) break;
    if (picks.some((p) => sameFilm(p.w, u.w)) || keptWords.some((k) => sameFilm(k, u.w))) continue;
    const video = await check(`https://www.youtube.com/watch?v=${u.vid}`);
    if (video) picks.push({ ...u, video });
  }

  const out = picks.map((u) => {
    const tv = u.home.franchise === "tv" ? !movie.test(u.title) : series.test(u.title);
    const when = whenOf({ title: u.title, text: u.text, published: new Date(u.at).toISOString() });
    const slug = [...u.w].join("-").replace(/[^a-z0-9-]+/g, "").slice(0, 44).replace(/-+$/, "");
    const words_ = blurb(u.text);
    const entry = {
      id: `trl-${slug || u.vid.toLowerCase()}`,
      franchise: tv ? "tv" : "film",
      kind: tv ? "tv" : "movie",
      status: when && when <= date ? "out" : "upcoming",
      importance: u.waited || u.views >= 2_000_000 ? 3 : u.views >= 500_000 ? 2 : 1,
      title: u.title,
      dek: `Trailer from ${u.by}'s channel.`,
      body: [...words_, words_.length ? `That is ${u.by}'s own description of the video.` : `From ${u.by}'s channel.`],
      date: crDay(u.at),
      ...(when ? { when } : {}),
      tags: ["trailer", tv ? "series" : "film"],
      source: u.by,
      url: `https://www.youtube.com/watch?v=${u.vid}`,
      video: u.video,
      reel: true,
    };
    if (u.video.thumb) entry.image = u.video.thumb;
    return entry;
  });
  log(
    `screen: ${feeds.flat().length} uploads read; ${fresh.length} would do (${fresh.filter((u) => u.waited).length} awaited); ` +
      `${out.length} added${out.length ? `: ${out.map((e) => e.title).join("; ")}` : ""}; ${kept.length + out.length} this week`,
  );
  return [...out, ...kept];
}
