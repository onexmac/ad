/**
 * One thing, once. A video of the issue (a trailer, a Short, a reveal) that
 * one of its stories already tells is that story's: the story takes it as
 * its video, when it has none, and the video's own plate goes. Marcos, 8 Dec,
 * on a Wardrobe page that showed The Finals' 12.6.0 story (its body names the
 * Gladius Operandi set) and, beside it, the set's trailer with the same
 * picture: "This is what I'm trying to avoid. See same article, same cover.
 * Even worse. On the same page."
 *
 * Shared, plain JS with no Node: the edition run folds before it writes
 * (scripts/updatr/edition.mjs), and the app folds what is already written
 * (lib/updatr/editions.ts), the archive included.
 */

const MONTH = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*$/;

/** The words a video's title dresses its subject in: what kind of video it is, not what it is of. */
const DRESS = new Set(
  `trailer teaser official video short shorts clip clips new now available out live coming soon today launch launches launching
  release released releases reveal reveals revealed announce announced announcement gameplay cinematic overview showcase
  highlight highlights pv cg animated animation story first look full deep dive dev developer developers diary behind scenes
  set sets skin skins outfit outfits bundle bundles cosmetic cosmetics collab collaboration character characters agent agents
  hero heroes demo the and for with from into your our their this that what when where who all every more most you are its
  was were will been has have had get gets got here heres just only also via ft feat game games update updates patch notes
  season version event events mode modes map maps weapon weapons pass battle battlepass ranked free sale store price edition
  deluxe ultimate pack packs item items reward rewards week weekly daily part chapter episode name exclusive report preview
  livestream stream special program ps4 ps5 vr2 xbox series pc nintendo switch steam playstation mobile ios android
  date dated dates`.split(/\s+/),
);

/** Words, as the s2 rules read them, with "Season 3" as one word ("season3"). */
const words = (text) =>
  new Set(
    String(text ?? "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/\b(season|chapter|episode|part|act|volume|update|patch|version|year)\s+(\d+(?:\.\d+)*)\b/g, "$1$2")
      .split(/[^a-z0-9.]+/)
      .map((w) => w.replace(/^\.+|\.+$/g, ""))
      .filter((w) => w.length > 1),
  );

/**
 * Each game's names as words, so a video isn't of its game's name alone.
 * @param {{ id: string, name: string }[]} franchises
 * @returns {Record<string, Set<string>>}
 */
export const namesOf = (franchises) => Object.fromEntries(franchises.map((f) => [f.id, words(f.name)]));

/** What a video is of: its title's words, less the game's names, the dressing, months and bare numbers. */
export function subjectOf(title, name = new Set()) {
  return [...words(title)].filter((w) => w.length > 2 && !name.has(w) && !DRESS.has(w) && !MONTH.test(w) && !/^[\d.]+$/.test(w));
}

const DAY = 864e5;

/**
 * How strongly a story tells what a video shows (0: it doesn't): the same
 * game, within ten days, and either the same video or picture, or the
 * video's subject in the story's words: all of it, or two words and two
 * thirds of it. A subject of one word must be in the story's title or dek,
 * not only in passing in its body.
 */
export function tells(story, video, name = new Set()) {
  if (story === video || story.franchise !== video.franchise) return 0;
  if (story.date && video.date && Math.abs(Date.parse(story.date) - Date.parse(video.date)) > 10 * DAY) return 0;
  const vid = video.video?.id;
  if (vid && story.video?.id === vid) return 100;
  if (story.image && (story.image === video.image || story.image === video.video?.thumb)) return 100;
  const subject = subjectOf(video.video?.title ?? video.title, name);
  if (!subject.length) return 0;
  const text = words([story.title, story.dek, ...(story.body ?? [])].join("\n"));
  const hits = subject.filter((w) => text.has(w)).length;
  if (subject.length === 1) return hits === 1 && words(`${story.title}\n${story.dek ?? ""}`).has(subject[0]) ? 1 : 0;
  return hits === subject.length || (hits >= 2 && hits * 3 >= subject.length * 2) ? hits : 0;
}

/** A description's opening, to tell two uploads of one video apart from two videos. */
const opening = (e) =>
  String(e.body?.[0] ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .slice(0, 60);

/**
 * Two uploads of one video, each on its own channel under its own name: the
 * same game and kind, within ten days, the same subject, and the same
 * description's opening (Marcos, 10 Dec, of the Twin Peaks game's trailer
 * shown twice, PlayStation's "Announcement Trailer" and Xbox's "Reveal
 * Trailer": "Fix it").
 */
export function sameVideo(a, b, name = new Set()) {
  if (a === b || a.franchise !== b.franchise || (a.video?.kind ?? "video") !== (b.video?.kind ?? "video")) return false;
  if (a.video?.id && a.video.id === b.video?.id) return true;
  if (a.date && b.date && Math.abs(Date.parse(a.date) - Date.parse(b.date)) > 10 * DAY) return false;
  const sa = subjectOf(a.video?.title ?? a.title, name);
  const sb = new Set(subjectOf(b.video?.title ?? b.title, name));
  if (!sa.length || sa.length !== sb.size || sa.some((w) => !sb.has(w))) return false;
  return opening(a).length >= 30 && opening(a) === opening(b);
}

/**
 * The issue's lists with every video a story tells folded into that story,
 * in the same shape and order. Stories are never dropped. A story with no
 * video takes the one it tells most (a Short, tall, never). Every other
 * video it tells goes, unless the story only names its subject in passing
 * (one word, in a list of them) and already plays another: then the video is
 * more than the story says, and keeps its plate. A video that goes and isn't
 * played joins the story's other pages (`also`), which the open article links.
 * Before that, two uploads of one video (sameVideo) are one: the weightier
 * stays (the first, between equals), the other's page joins its `also`.
 * @template {{ id: string, franchise: string, reel?: boolean, url?: string, also?: string[], video?: { id: string, kind?: string } }} T
 * @param {T[][]} lists
 * @param {Record<string, Set<string>>} names
 * @returns {T[][]}
 */
export function fold(lists, names = {}) {
  /** an upload that repeats another → the one kept */
  const twin = new Map();
  const reels = lists.flat().filter((e) => e.reel);
  const order = [...reels].sort((a, b) => (b.importance ?? 1) - (a.importance ?? 1));
  for (const [i, kept] of order.entries()) {
    if (twin.has(kept.id)) continue;
    for (const other of order.slice(i + 1)) if (!twin.has(other.id) && sameVideo(kept, other, names[kept.franchise])) twin.set(other.id, kept);
  }
  if (twin.size) {
    /** kept id → the repeats' pages */
    const extra = new Map();
    for (const [id, kept] of twin) {
      const url = reels.find((e) => e.id === id)?.url;
      if (url && url !== kept.url && !(kept.also ?? []).includes(url)) extra.set(kept.id, [...(extra.get(kept.id) ?? []), url]);
    }
    lists = lists.map((list) =>
      list.filter((e) => !twin.has(e.id)).map((e) => (extra.has(e.id) ? { ...e, also: [...(e.also ?? []), ...extra.get(e.id)] } : e)),
    );
  }
  const all = lists.flat();
  const stories = all.filter((e) => !e.reel);
  /** each video a story tells: the story that tells it most, and how much */
  const told = [];
  for (const v of all) {
    if (!v.reel) continue;
    let story = null;
    let best = 0;
    for (const s of stories) {
      const n = tells(s, v, names[v.franchise]);
      if (n > best) [story, best] = [s, n];
    }
    if (story) told.push({ v, story, best });
  }
  if (!told.length) return lists;
  /** story id → the video it takes */
  const given = new Map();
  for (const t of [...told].sort((a, b) => b.best - a.best))
    if (!t.story.video && !given.has(t.story.id) && t.v.video && t.v.video.kind !== "short") given.set(t.story.id, t.v);
  const gone = new Set(told.filter((t) => t.best > 1 || given.get(t.story.id) === t.v).map((t) => t.v.id));
  // A video that goes without being played is one of the story's other pages (`also`): the open article links it.
  /** story id → the pages of the videos it tells but doesn't play */
  const pages = new Map();
  for (const t of told)
    if (gone.has(t.v.id) && given.get(t.story.id) !== t.v && t.v.url) pages.set(t.story.id, [...(pages.get(t.story.id) ?? []), t.v.url]);
  const folded = (e) => {
    const more = (pages.get(e.id) ?? []).filter((u) => u !== e.url && !(e.also ?? []).includes(u));
    if (!given.has(e.id) && !more.length) return e;
    return { ...e, ...(given.has(e.id) ? { video: given.get(e.id).video } : {}), ...(more.length ? { also: [...(e.also ?? []), ...more] } : {}) };
  };
  return lists.map((list) => list.filter((e) => !gone.has(e.id)).map(folded));
}
