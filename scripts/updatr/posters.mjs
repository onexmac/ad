/**
 * The posters' videos (Marcos, 8 Dec: "the poster updates should open a
 * summary of the update, not only sent me to the steam, i should be able to
 * see video sources, those usually come first with a video and then you catch
 * on the date, new season 3.5 date, look for new season 3.5 video").
 *
 * A game's next season or update is usually shown before it is dated: a
 * trailer, a special program, a roadmap on the game's own channel. So each
 * poster looks for its video among the uploads the run has already read (the
 * followed games' own channels and the outlets', channels.mjs, readUploads),
 * and among the issue's stories that carry one: a video of that game that
 * names what the poster says is coming (its number, "3.5", "Season 2",
 * "12.7.0", or its name, "Colosseum"). The newest such video wins, a
 * trailer or a programme before the rest, a full video before a Short; a
 * poster keeps the one it had while its season stays the same and nothing
 * newer names it. Nothing is written by a model and nothing is guessed: no
 * match, no video.
 *
 * What the poster rests on goes with it (`also`): the video's page, the story
 * it was told of (s2/dates.mjs, `asked`), and the other pages its date was
 * read from, so the poster's page in the app can show its sources.
 */

/** Words a poster's name shares with any video: never enough to match on. */
const COMMON = new Set(["update", "season", "version", "patch", "chapter", "next", "debut", "debuts", "launch", "trailer", "official", "release", "reloaded", "with", "and", "the", "new", "part", "event", "battle", "pass"]);

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** What a video's title must name to be the poster's: its number or season, else a word of its name. */
export function keysOf(n) {
  const keys = [];
  const label = n.label ?? "";
  const num = label.match(/\d+(?:\.\d+)+/)?.[0];
  if (num) {
    // "12.7.0" is also said "12.7"; "3.5" never matches "3.50" or "13.5".
    const short = num.replace(/(\.\d+)\.0$/, "$1");
    keys.push(new RegExp(`(^|[^\\d.])v?(${esc(num)}${short !== num ? `|${esc(short)}(?![\\d.])` : ""})(?![\\d])`, "i"));
  }
  const season = label.match(/\bseason\s+(\d+)\b/i)?.[1];
  if (season) keys.push(new RegExp(`\\bseason\\s*0?${season}\\b`, "i"));
  const chapter = label.match(/\bchapter\s+(\d+)\b/i)?.[1];
  if (chapter) keys.push(new RegExp(`\\bchapter\\s*0?${chapter}\\b`, "i"));
  for (const w of (n.name ?? "").split(/[^A-Za-z0-9]+/)) {
    if (w.length >= 5 && !COMMON.has(w.toLowerCase())) keys.push(new RegExp(`\\b${esc(w)}\\b`, "i"));
  }
  return keys;
}

/** A programme or a trailer is the update's own showing; gameplay and the rest come after. */
const SHOWING = /\b(trailer|teaser|special program(me)?|livestream|showcase|reveal|overview|roadmap|preview)\b/i;
/** What is not about what comes next: streams of play, esports, guides. */
const CHATTER = /\b(tournament|esports|finals? (day|week)|guide|tips|tier list|highlights? reel|vod)\b/i;

const still = (vid, short) => `https://i.ytimg.com/vi/${vid}/${short ? "hqdefault" : "maxresdefault"}.jpg`;

/**
 * Each poster with its video and its sources.
 *
 *   posters   the run's posters (edition.mjs, nextUp)
 *   old       the edition's posters before the run (to keep a video)
 *   uploads   the channels' uploads the run read (readUploads), or []
 *   entries   the issue's stories, videos checked
 *   names     each followed game's name, by id (a video names its game)
 */
export function posterVideos({ posters, old = [], uploads = [], entries = [], names = {}, log = console.log }) {
  const before = new Map(old.map((n) => [n.franchise, n]));
  const out = posters.map((n) => {
    const keys = keysOf(n);
    const game = names[n.franchise];
    const ofGame = (title, g) => g === n.franchise || (!!game && new RegExp(`\\b${esc(game)}\\b`, "i").test(title));
    const names_ = (title) => keys.some((k) => k.test(title));
    const found = [];
    if (keys.length) {
      for (const u of uploads) {
        if (!u?.vid || !u.title || !ofGame(u.title, u.game) || CHATTER.test(u.title) || !names_(u.title)) continue;
        found.push({ video: { id: u.vid, kind: u.short ? "short" : "video", title: u.title.slice(0, 140), by: u.by, thumb: still(u.vid, u.short) }, at: u.at || 0, showing: SHOWING.test(u.title), short: !!u.short });
      }
      for (const e of entries) {
        if (!e?.video || e.franchise !== n.franchise) continue;
        const title = `${e.video.title ?? ""} ${e.title ?? ""}`;
        if (CHATTER.test(title) || !names_(title)) continue;
        found.push({ video: e.video, at: Date.parse(e.date ?? "") || 0, showing: SHOWING.test(title), short: e.video.kind === "short", story: e });
      }
    }
    found.sort((a, b) => Number(a.short) - Number(b.short) || Number(b.showing) - Number(a.showing) || b.at - a.at);
    const prev = before.get(n.franchise);
    const kept = prev && prev.label === n.label ? prev.video : undefined;
    const video = found[0]?.video ?? kept;
    const story = entries.find((e) => e.id === n.asked);
    const also = [
      ...(video ? [`https://www.youtube.com/watch?v=${video.id}`] : []),
      ...(found[0]?.story?.url ? [found[0].story.url] : []),
      ...(story?.url ? [story.url] : []),
      ...(n.also ?? []),
      ...(prev && prev.label === n.label ? (prev.also ?? []) : []),
    ].filter((u, i, all) => u && u !== n.url && all.indexOf(u) === i);
    const stored = { ...n };
    delete stored.also;
    delete stored.video;
    if (video) stored.video = video;
    if (also.length) stored.also = also.slice(0, 6);
    return stored;
  });
  log(`poster videos: ${out.map((n) => `${n.franchise} ${n.video ? `"${(n.video.title ?? n.video.id).slice(0, 48)}"` : "none"}`).join("; ") || "no posters"}`);
  return out;
}
