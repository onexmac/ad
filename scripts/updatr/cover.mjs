#!/usr/bin/env node
/**
 * Updatr: the issue's cover, a clip that swings (Marcos, 7 Dec: "a small slow
 * mo version of a short but looping slowly back and forth this will have to
 * be done on server side and be served as a cover for each issue").
 *
 * A few seconds of a followed game's newest trailer, slowed, and swung like a
 * pendulum: forth and back, easing to a stop at each end, so the loop has no
 * cut and no bounce. No model is involved: this is ffmpeg.
 *
 * The footage is the game's own trailer on its Steam store page (the store's
 * public listing, newest first, no key). YouTube does not serve a server (it
 * asks for a sign-in), and nothing here works around that.
 *
 *   1. The story. Of the followed games with a trailer and something in the
 *      issue, the one whose trailer is of one of its entries (their words in
 *      common), else the one the week says most about; that entry leads the
 *      issue (lib/updatr/issue.ts).
 *   2. The shot. One pass over the trailer's smallest rendition gives each
 *      frame's light, how much moved in it and how far it is from the frame
 *      before. The stretch kept is one with no cut and no flash in it, lit,
 *      and moving steadily, away from the trailer's opening and closing
 *      cards. A trailer that is still the newest the week after gives another
 *      stretch.
 *   3. The swing. The stretch's own frames (twice as many, blended, when the
 *      trailer runs under 50 a second), without the trailer's black bars,
 *      cut tall around where the frame moves, in its own colour (Marcos, 8 Dec:
 *      "let's put color on the cover video"; it was black and white), and set
 *      out along a pendulum's path.
 *   4. Written to public/kit/updatr/covers/<year>-W<week>-<MM-DD>-<run>.mp4
 *      and .jpg, one for each edition (the
 *      frame the swing starts from: what shows until the clip plays), and
 *      named in the edition as `cover`.
 *
 *   node scripts/updatr/cover.mjs                 the newest edition, if it has no cover yet
 *   node scripts/updatr/cover.mjs --week 2026-W49 that one
 *   node scripts/updatr/cover.mjs --force         again, even with one
 *   node scripts/updatr/cover.mjs --dry           say what it would take, write nothing
 *
 * Needs ffmpeg and ffprobe (the daily run installs them when its runner has
 * none). An issue stays without a cover clip rather than the run failing:
 * the app then shows the cover story's picture.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const run = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DATA = path.join(ROOT, "data/updatr");
const OUT = path.join(ROOT, "public/kit/updatr/covers");
/** Where the app finds them. */
const SERVED = "/kit/updatr/covers";

/** The clip: tall, small. */
const W = 480;
const H = 854;
/** Seconds of the trailer the swing covers, and the least it may. */
const TAKE = 2.4;
const TAKE_MIN = 1.6;
/** Kept clear of a cut on each side. */
const MARGIN = 0.2;
/** One swing, forth and back, in seconds, and the clip's frames a second. */
const SWING = 12;
const FPS = 30;
/** The swing's frames are the trailer's own at this rate; a slower trailer is blended up to it. */
const DENSE = 60;
/** The trailer's opening and closing seconds are cards, not footage. */
const HEAD = 4;
const TAIL = 8;
/** Only the first minutes are looked at, this many frames a second, this wide. */
const LOOK = 150;
const RATE = 12;
const SEEN = 320;
/** A cut or a flash: a frame this far from the one before (the scene score, 0 to 100), or with this much of it changed. */
const CUT = 4;
const FLASH = 9;
/** A stretch darker or brighter than this is a card or a fade (luma, 16 to 235), and so is one this flat. */
const DARK = 44;
const BRIGHT = 200;
const FLAT = 50;
/** The least and the most movement worth having: under it nothing swings, over it the frame is a blur. */
const STILL = 0.8;
const BUSY = 5;
/** The stretches a trailer has to offer: the best few, taken in turn week by week. */
const TURNS = 4;
/** Where the frame moves is found on a grid this size. */
const COLS = 96;
const ROWS = 40;

const get = (url) => fetch(url, { signal: AbortSignal.timeout(20000), headers: { "User-Agent": "updatr-cover" } });

/** A game's trailers on its store page, newest first. */
export async function steamTrailers(app) {
  const res = await get(`https://store.steampowered.com/api/appdetails?appids=${app}&filters=movies`);
  if (!res.ok) return [];
  const data = (await res.json())?.[app];
  if (!data?.success) return [];
  return (data.data?.movies ?? [])
    .filter((m) => m.hls_h264)
    .map((m) => ({ id: m.id, name: String(m.name ?? "").slice(0, 120), hls: m.hls_h264 }));
}

const STOP = new Set(["the", "and", "for", "with", "trailer", "teaser", "official", "launch", "gameplay", "reveal", "new", "now", "out", "live", "is", "of", "on", "in", "to", "at"]);
/** The words that say which thing a title is about: its numbers and its longer words. */
const words = (s) =>
  new Set(
    String(s)
      .toLowerCase()
      .replace(/[^a-z0-9.]+/g, " ")
      .split(" ")
      .map((w) => w.replace(/^\.+|\.+$/g, ""))
      .filter((w) => w && !STOP.has(w) && (w.length >= 4 || /\d/.test(w))),
  );
const shared = (a, b) => [...a].filter((w) => b.has(w)).length;

/**
 * Whose trailer covers the issue, and which entry it is of: { franchise,
 * item, trailer } or null. `franchises` are the followed games (each with its
 * `steam` app), `items` the issue's own entries, `shown` the trailers earlier
 * covers were cut from: a game's newest trailer not among them is its own.
 */
export async function pickStory(items, franchises, { avoid = [], not = null, shown = [] } = {}) {
  const skip = new Set(avoid);
  const seen = new Set(shown);
  const out = [];
  for (const f of franchises) {
    if (!f.steam) continue;
    const mine = items.filter((i) => i.franchise === f.id && !i.mock && !i.away && !skip.has(i.id));
    if (!mine.length) continue;
    // Its newest trailer no cover has been cut from yet (Marcos, 11 Dec: "If it ran why it has the same cover as
    // yesterday?": the same game led again, its newest trailer had one stretch, and the clip came out the same).
    const trailer = (await steamTrailers(f.steam).catch(() => [])).find((t) => !seen.has(t.id));
    if (!trailer) continue;
    const name = words(trailer.name);
    // The game's own name says nothing about which entry.
    for (const w of words(f.name)) name.delete(w);
    const ranked = mine
      .map((i) => ({ i, hit: shared(name, words(`${i.title} ${i.dek}`)) }))
      .sort((a, b) => b.hit - a.hit || (b.i.importance ?? 1) - (a.i.importance ?? 1) || (b.i.date ?? "").localeCompare(a.i.date ?? ""));
    const weight = mine.reduce((n, i) => n + (i.importance ?? 1), 0);
    out.push({ franchise: f, item: ranked[0].i, hit: ranked[0].hit, weight, trailer });
  }
  out.sort((a, b) => b.hit - a.hit || b.weight - a.weight);
  // Another game than the last cover's, when the issue has one: each edition looks like a new one.
  return out.find((o) => o.franchise.id !== not) ?? out[0] ?? null;
}

/**
 * The trailer's renditions, smallest first: each is a playlist of its own
 * (the stream's list of them names each one's size).
 */
async function renditions(hls) {
  const res = await get(hls);
  if (!res.ok) return [];
  const lines = (await res.text()).split("\n").map((l) => l.trim());
  const out = [];
  lines.forEach((line, i) => {
    const size = line.match(/^#EXT-X-STREAM-INF:.*RESOLUTION=(\d+)x(\d+)/);
    const uri = lines[i + 1];
    if (!size || !uri || uri.startsWith("#")) return;
    const url = new URL(uri, hls);
    if (!url.search) url.search = new URL(hls).search;
    out.push({ width: Number(size[1]), height: Number(size[2]), url: url.href });
  });
  return out.sort((a, b) => a.height - b.height);
}

/** How long a rendition runs and its frames a second, as it is (the list's own figure is not to be trusted). */
async function probe(url) {
  const { stdout } = await run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=avg_frame_rate:format=duration", "-of", "json", url], { maxBuffer: 1 << 24 });
  const info = JSON.parse(stdout);
  const [a, b] = String(info.streams?.[0]?.avg_frame_rate ?? "30/1").split("/").map(Number);
  return { fps: b ? a / b : a || 30, duration: Number(info.format?.duration) || 0 };
}

/**
 * The trailer, frame by frame, from one pass over its smallest rendition:
 * each frame's light, how much of it moved, how far it is from the frame
 * before, and where its picture ends (a trailer cut for the cinema has black
 * bars above and below).
 */
async function framesOf(small) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "updatr-cover-"));
  const stats = path.join(dir, "stats.txt");
  try {
    await run(
      "ffmpeg",
      ["-hide_banner", "-loglevel", "error", "-t", String(LOOK), "-i", small.url, "-an", "-vf", `fps=${RATE},scale=${SEEN}:-2,cropdetect=limit=24:round=2:reset=1,signalstats,scdet=t=10,metadata=print:file=${stats}`, "-f", "null", "-"],
      { maxBuffer: 1 << 24 },
    );
    const frames = [];
    let f = null;
    for (const line of fs.readFileSync(stats, "utf8").split("\n")) {
      const head = line.match(/pts_time:([\d.]+)/);
      if (head) {
        f = { t: Number(head[1]), y: 0, lo: 0, hi: 0, moved: 0, score: 0, top: 0, tall: 0 };
        frames.push(f);
        continue;
      }
      if (!f) continue;
      const [key, value] = line.split("=");
      if (key === "lavfi.signalstats.YAVG") f.y = Number(value);
      else if (key === "lavfi.signalstats.YLOW") f.lo = Number(value);
      else if (key === "lavfi.signalstats.YHIGH") f.hi = Number(value);
      else if (key === "lavfi.scd.mafd") f.moved = Number(value);
      else if (key === "lavfi.scd.score") f.score = Number(value);
      else if (key === "lavfi.cropdetect.y") f.top = Number(value);
      else if (key === "lavfi.cropdetect.h") f.tall = Number(value);
    }
    return { frames, height: Math.round((SEEN * small.height) / small.width / 2) * 2 };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * The picture inside the trailer's frame, as shares of its height: what most
 * of its frames agree on (a card that fills the frame does not move it), a
 * line in on each side so no bar is left.
 */
function pictureOf(frames, height) {
  const votes = new Map();
  for (const f of frames) {
    if (f.tall < height * 0.4) continue;
    const key = `${f.top}:${f.tall}`;
    votes.set(key, (votes.get(key) ?? 0) + 1);
  }
  const best = [...votes.entries()].sort((a, b) => b[1] - a[1])[0];
  if (!best) return { top: 0, tall: 1 };
  const [top, tall] = best[0].split(":").map(Number);
  // The whole frame: nothing to take off.
  if (tall >= height - 2) return { top: 0, tall: 1 };
  return { top: (top + 1) / height, tall: (tall - 2) / height };
}

/**
 * The stretches worth a cover, best first, none over another: `take` seconds
 * with no cut or flash in them or beside them, lit, not flat, moving
 * steadily. `ease` loosens what counts as a cut when a trailer is all cuts.
 */
function stretches(frames, picture, duration, take, ease = 1) {
  const n = Math.round(take * RATE);
  const pad = Math.ceil(MARGIN * RATE);
  const last = Math.min(duration || Infinity, LOOK) - TAIL;
  // A frame's light, without the bars' black in the average.
  const lit = (f) => (f.y - 16 * (1 - picture.tall)) / picture.tall;
  const found = [];
  for (let i = pad; i + n + pad < frames.length; i++) {
    if (frames[i].t < HEAD || frames[i + n].t > last) continue;
    const around = frames.slice(i - pad + 1, i + n + pad);
    if (around.some((f) => f.score > CUT * ease || f.moved > FLASH * ease)) continue;
    const inner = frames.slice(i, i + n);
    if (inner.some((f) => lit(f) < DARK || lit(f) > BRIGHT)) continue;
    const mean = (pick) => inner.reduce((sum, f) => sum + pick(f), 0) / inner.length;
    if (mean((f) => f.hi - f.lo) < FLAT) continue;
    const moved = mean((f) => f.moved);
    if (moved < STILL) continue;
    // Steady movement: its mean, less what its busiest frame adds.
    const peak = Math.max(...inner.map((f) => f.moved));
    found.push({ start: frames[i].t, moved, lit: mean(lit), worth: Math.min(moved, BUSY) - 0.3 * (peak - moved) });
  }
  found.sort((a, b) => b.worth - a.worth);
  const kept = [];
  for (const s of found) {
    if (kept.length >= TURNS) break;
    if (kept.every((k) => Math.abs(k.start - s.start) >= take + 1)) kept.push(s);
  }
  return kept;
}

/**
 * Where the stretch moves, across the frame: the left edge of the tall cut
 * that holds most of it, as a share of the room there is to move the cut.
 * `gray`: a few of its frames, small and grey, one after another.
 */
function focusOf(gray, wide) {
  const count = Math.floor(gray.length / (COLS * ROWS));
  if (count < 2 || wide >= COLS) return 0.5;
  const energy = new Float64Array(COLS);
  for (let k = 0; k < count; k++) {
    const at = k * COLS * ROWS;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const v = gray[at + y * COLS + x];
        // What moved since the frame before, and what there is to see (an edge).
        if (k) energy[x] += Math.abs(v - gray[at - COLS * ROWS + y * COLS + x]);
        if (x) energy[x] += 0.25 * Math.abs(v - gray[at + y * COLS + x - 1]);
      }
    }
  }
  let best = 0;
  let bestAt = (COLS - wide) / 2;
  for (let x0 = 0; x0 + wide <= COLS; x0++) {
    let sum = 0;
    for (let x = x0; x < x0 + wide; x++) sum += energy[x];
    // The middle is where a frame is composed: an edge has to earn it.
    const off = Math.abs(x0 - (COLS - wide) / 2) / ((COLS - wide) / 2);
    const worth = sum * (1 - 0.2 * off);
    if (worth > best) {
      best = worth;
      bestAt = x0;
    }
  }
  return bestAt / (COLS - wide);
}

/** The swing: `count` frames along a pendulum's path over `dense` frames, there and back. */
const pendulum = (dense, count) => Array.from({ length: count }, (_, k) => Math.round(((1 - Math.cos((2 * Math.PI * k) / count)) / 2) * (dense - 1)));

/**
 * Cuts the stretch, sets its frames along the swing and writes the clip and
 * its first frame. The stretch is found by reading the rendition from its
 * start: the store's streams do not take a seek.
 */
async function swing(big, picture, from, take, base) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "updatr-cover-"));
  try {
    // The picture without its bars, as tall as the clip and as wide as it comes.
    const bars = picture.tall < 1 ? `crop=iw:${Math.floor((big.height * picture.tall) / 2) * 2}:0:${Math.ceil((big.height * picture.top) / 2) * 2},` : "";
    const up = big.fps < 50 ? `minterpolate=fps=${DENSE}:mi_mode=blend` : `fps=${DENSE}`;
    await run(
      "ffmpeg",
      ["-hide_banner", "-loglevel", "error", "-i", big.url, "-ss", from.toFixed(3), "-t", take.toFixed(3), "-an", "-vf", `${bars}scale=-2:${H}:flags=lanczos,${up}`, "-q:v", "2", path.join(dir, "d%04d.jpg")],
      { maxBuffer: 1 << 24 },
    );
    const dense = fs.readdirSync(dir).filter((f) => /^d\d+\.jpg$/.test(f)).sort();
    if (dense.length < DENSE) throw new Error(`cover: only ${dense.length} frames came out of the stretch`);

    // Where it moves: a few frames, small and grey.
    const full = Math.round(((big.width / (big.height * picture.tall)) * H) / 2) * 2;
    const { stdout: gray } = await run(
      "ffmpeg",
      ["-hide_banner", "-loglevel", "error", "-framerate", String(DENSE), "-i", path.join(dir, "d%04d.jpg"), "-vf", `select='not(mod(n\,${Math.max(1, Math.floor(dense.length / 12))}))',scale=${COLS}:${ROWS}:flags=area,format=gray`, "-fps_mode", "vfr", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
      { encoding: "buffer", maxBuffer: 1 << 26 },
    );
    const focus = full > W ? focusOf(gray, Math.max(1, Math.round((COLS * W) / full))) : 0.5;
    // Black and white, as the look shows its pictures: it is also a third less to send.
    const tall = `crop=${W}:${H}:${Math.floor((Math.max(0, full - W) * focus) / 2) * 2}:0`;

    pendulum(dense.length, SWING * FPS).forEach((d, k) => fs.symlinkSync(path.join(dir, dense[d]), path.join(dir, `s${String(k).padStart(4, "0")}.jpg`)));
    fs.mkdirSync(OUT, { recursive: true });
    await run(
      "ffmpeg",
      ["-hide_banner", "-loglevel", "error", "-y", "-framerate", String(FPS), "-i", path.join(dir, "s%04d.jpg"), "-an", "-vf", tall, "-c:v", "libx264", "-preset", "slow", "-crf", "30", "-profile:v", "main", "-pix_fmt", "yuv420p", "-g", String(FPS * 2), "-movflags", "+faststart", `${base}.mp4`],
      { maxBuffer: 1 << 24 },
    );
    await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", path.join(dir, dense[0]), "-vf", tall, "-q:v", "4", `${base}.jpg`]);
    return { focus };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const nameOf = (edition) => `${edition.year}-W${String(edition.week).padStart(2, "0")}`;

/** Does the edition name a cover that is there: its entry still in the issue, its clip and its frame on disk? */
/** A day's clip: the week and the day (2026-W50-12-08); the day's three editions share it. */
export const coverName = (edition) => `${nameOf(edition)}-${String(edition.date ?? "").slice(5)}`;

export function hasCover(edition) {
  const c = edition.cover;
  if (!c || !edition.items.some((i) => i.id === c.item && !i.away)) return false;
  return [c.clip, c.still].every((served) => served && fs.existsSync(path.join(OUT, path.basename(served))));
}

/**
 * The edition's cover: the one it has, or a new one. One a day (Marcos,
 * 8 Dec: "Mmm no cover change per day. Just one"; scripts/updatr/edition.mjs
 * cuts it at the day's first run): `avoid`, the stories this week's earlier
 * days led with, and `not`, the last cover's game, so the next is another
 * story, another game's when the issue has one (a story again only when
 * nothing else has a trailer), and `shown`, the trailers earlier covers were
 * cut from, so no day's clip is one seen before. Returns the `cover`
 * to store, or null when there is no trailer or no stretch to make one from.
 */
export async function makeCover(edition, franchises, { force = false, dry = false, log = console.log, avoid = [], not = null, shown = [] } = {}) {
  const name = coverName(edition);
  const base = path.join(OUT, name);
  if (hasCover(edition) && !force) return edition.cover;

  // Today's stories first: the day's issue holds only what came today (Item.added; lib/updatr/editions.ts). Never a
  // trailer an earlier cover was cut from, while any game in the issue has another; only then the one there is.
  const today = edition.items.filter((i) => i.added === edition.date);
  const story =
    (today.length ? ((await pickStory(today, franchises, { avoid, not, shown })) ?? (await pickStory(today, franchises, { not, shown }))) : null) ??
    (await pickStory(edition.items, franchises, { avoid, not, shown })) ??
    (await pickStory(edition.items, franchises, { not, shown })) ??
    (await pickStory(edition.items, franchises, { not }));
  if (!story) {
    log("cover: no followed game in the issue has a trailer");
    return null;
  }
  const { franchise, item, trailer } = story;
  const sizes = await renditions(trailer.hls);
  if (!sizes.length) {
    log(`cover: ${trailer.name}: nothing to read`);
    return null;
  }
  // Looked at small; cut from the smallest rendition that is at least as tall as the clip.
  const small = sizes[0];
  const big = { ...(sizes.find((s) => s.height >= H) ?? sizes[sizes.length - 1]) };
  Object.assign(big, await probe(big.url));
  const { frames, height } = await framesOf(small);
  const picture = pictureOf(frames, height);
  // The longest stretch there is, a cut-free one first; a trailer that is all cuts gets a shorter swing, then looser cuts.
  let take = TAKE;
  let found = [];
  for (const [seconds, ease] of [[TAKE, 1], [TAKE_MIN, 1], [TAKE, 1.6], [TAKE_MIN, 1.6]]) {
    found = stretches(frames, picture, big.duration, seconds, ease);
    take = seconds;
    if (found.length) break;
  }
  if (!found.length) {
    log(`cover: ${trailer.name}: no stretch to swing in`);
    return null;
  }
  // The same trailer another week, or another day: another of its stretches.
  const stretch = found[(edition.week + avoid.length) % found.length];
  log(`cover: ${franchise.name}, "${trailer.name}" → ${item.id}; ${take} s from ${stretch.start.toFixed(1)} s, one of ${found.length} (moving ${stretch.moved.toFixed(1)}, lit ${stretch.lit.toFixed(0)}, picture ${Math.round(picture.tall * 100)}% of the frame)`);
  if (dry) return null;
  const cut = await swing(big, picture, stretch.start, take, base);
  const size = fs.statSync(`${base}.mp4`).size;
  log(`cover: ${path.relative(ROOT, base)}.mp4, ${(size / 1024).toFixed(0)} KB (from ${big.width}×${big.height} at ${Math.round(big.fps)} a second, cut ${Math.round(cut.focus * 100)}% across)`);
  return {
    item: item.id,
    clip: `${SERVED}/${name}.mp4`,
    still: `${SERVED}/${name}.jpg`,
    /** Whose footage it is, for the cover's small print. */
    name: trailer.name,
    source: "Steam",
    url: `https://store.steampowered.com/app/${franchise.steam}/`,
    trailer: trailer.id,
  };
}

/** The clips no edition the app carries shows any more (an earlier edition's, a dropped week's) are removed: `keep`, the clips' names. */
export function pruneCovers(keep) {
  if (!fs.existsSync(OUT)) return;
  for (const f of fs.readdirSync(OUT)) if (/^\d{4}-W\d{2}(-[\w-]+)?\.(mp4|jpg)$/.test(f) && !keep.has(f.replace(/\.\w+$/, ""))) fs.rmSync(path.join(OUT, f));
}

/** The names of an edition's cover files, for pruneCovers. */
export const coverNames = (edition) => (edition?.cover ? [edition.cover.clip, edition.cover.still].filter(Boolean).map((s) => path.basename(s).replace(/\.\w+$/, "")) : []);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (name) => {
    const at = process.argv.indexOf(`--${name}`);
    return at < 0 ? null : (process.argv[at + 1] ?? "");
  };
  const flag = (name) => process.argv.includes(`--${name}`);
  const files = fs.readdirSync(DATA).filter((f) => /^\d{4}-W\d{2}\.json$/.test(f)).sort();
  const file = arg("week") ? `${arg("week")}.json` : files[files.length - 1];
  if (!file || !fs.existsSync(path.join(DATA, file))) {
    console.error(`cover: no edition ${file ?? ""}`);
    process.exit(1);
  }
  const edition = JSON.parse(fs.readFileSync(path.join(DATA, file), "utf8"));
  const franchises = JSON.parse(fs.readFileSync(path.join(DATA, "franchises.json"), "utf8"));
  const cover = await makeCover(edition, franchises, { force: flag("force"), dry: flag("dry") });
  if (cover && !flag("dry")) {
    edition.cover = cover;
    fs.writeFileSync(path.join(DATA, file), `${JSON.stringify(edition, null, 2)}\n`);
    console.log(`cover: ${file} names it`);
  }
}
