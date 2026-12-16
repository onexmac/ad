/**
 * The ledger: everything Updatr has ever shown, and the one check every new
 * post passes before it is published (Marcos, 16 Dec, after Mr. Records ran in
 * five editions and THE FINALS' same posts came back: "Do you think we can make
 * this work? If not I'll be pulling the plug").
 *
 * Each lane (s2's news, the channels' trailers and Shorts, film and TV, the
 * magazines, the shoots, the audit) had its own idea of seen, by id, by video
 * or by headline, and remembered one week back, and only what the issue still
 * held at its last run. Every repeat slipped through a seam between them. Now
 * one memory holds every post any edition ever carried (data/updatr/ledger.json),
 * kept DAYS days, and `gate` runs once, on every lane's new posts together:
 *
 *   - the same page (its link, a YouTube video by its id),
 *   - the same video, for a trailer or a Short (a story with an old video is still news),
 *   - the same headline (its words less the ones every trailer shares, JACCARD or more alike, two words at least),
 *   - the same id telling the same thing (a new link under an old id with a new
 *     headline is a story that moved on: it goes on),
 *
 * is a repeat and stays out, whatever lane brought it. What the issue holds
 * already (carried from its earlier runs) is not new, so it is not checked.
 *
 *   node scripts/updatr/ledger.mjs            replays the editions' history: the repeats each edition let in
 *   node scripts/updatr/ledger.mjs --write    the same, and writes the ledger it builds (the seed)
 *   node scripts/updatr/ledger.mjs --since D  counts only editions from day D on; exits 1 if any let one in
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { words, jaccard } from "./s2/rules.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const LEDGER = path.join(ROOT, "data/updatr/ledger.json");
/** How long a post stays remembered. */
export const DAYS = 60;
/** How alike two headlines are to be the same story. */
export const JACCARD = 0.6;

/** A page's address without what doesn't change the page: a YouTube video is its id. */
export function pageOf(url) {
  if (typeof url !== "string" || !url) return null;
  const yt = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `yt:${yt[1]}`;
  try {
    const u = new URL(url);
    return `${u.hostname.replace(/^www\./, "").toLowerCase()}${u.pathname.replace(/\/+$/, "")}`;
  } catch {
    return null;
  }
}

/** An entry's video, by its id. */
export const videoOf = (e) => (e?.video && typeof e.video === "object" && e.video.id ? e.video.id : null);

/** Words every trailer and announcement shares: two trailers are not alike for saying "Release Date Trailer" both. */
const SHARED = new Set("trailer trailers teaser official announcement announce announced announces reveal revealed gameplay launch launches release released date dated story overview dlc update season character the game games awards tga edition version vs x first look new coming out now available".split(" "));
/** A headline's words for telling one story from another, less the words every trailer shares. */
export const headline = (t) => new Set([...words(t ?? "")].filter((w) => !SHARED.has(w)));

/** What the ledger keeps of a post. */
export function recordOf(e, day) {
  const w = [...headline(e.title)].sort();
  return { id: e.id, page: pageOf(e.url), video: videoOf(e), w, day };
}

/** The ledger on disk, its records younger than DAYS. */
export function loadLedger(file = LEDGER) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")).records ?? [];
  } catch {
    return [];
  }
}

export function saveLedger(records, file = LEDGER) {
  fs.writeFileSync(file, JSON.stringify({ about: "Every post Updatr has shown, for the check new posts pass (scripts/updatr/ledger.mjs).", days: DAYS, records }, null, 1) + "\n");
}

/** The ledger with `entries` remembered on `day`: one record per id and page, the first day kept; past DAYS, gone. */
export function remember(records, entries, day) {
  const key = (r) => `${r.id}|${r.page ?? ""}|${r.video ?? ""}`;
  const by = new Map(records.map((r) => [key(r), r]));
  for (const e of entries) {
    if (!e?.id || e.mock) continue;
    const r = recordOf(e, day);
    if (!by.has(key(r))) by.set(key(r), r);
  }
  const floor = new Date(Date.parse(`${day}T12:00:00Z`) - DAYS * 864e5).toISOString().slice(0, 10);
  return [...by.values()].filter((r) => r.day >= floor);
}

/** Which earlier post `e` repeats, and how, or null. `w` is its headline's words. */
export function repeatOf(e, records, w = headline(e.title)) {
  const page = pageOf(e.url);
  // A trailer or Short is its video; a story with an old video is still news (a casting, a date).
  const video = e.reel ? videoOf(e) : null;
  for (const r of records) {
    if (page && r.page === page) return { r, why: "same page" };
    if (video && (r.video === video || r.page === `yt:${video}`)) return { r, why: "same video" };
  }
  if (w.size >= 2) {
    for (const r of records) {
      if (r.w.length < 2) continue;
      const rw = new Set(r.w);
      if (jaccard(w, rw) >= JACCARD) return { r, why: "same headline" };
    }
  }
  // An old id on a new page with a new headline is a story that moved on; an old id on its old headline is the same post.
  return null;
}

/**
 * The one check: `entries` less the repeats. `held` is the ids the issue
 * already holds (not new, not checked). A repeat within the run itself (two
 * lanes, one post) goes too, the first kept.
 */
export function gate(entries, { records, held = new Set(), log = console.log, lane = "" } = {}) {
  const keep = [];
  const out = [];
  const mine = [];
  for (const e of entries) {
    if (!e || held.has(e.id) || e.mock) {
      keep.push(e);
      if (e && !e.mock) mine.push(recordOf(e, ""));
      continue;
    }
    const w = headline(e.title);
    const hit = repeatOf(e, records.filter((r) => !held.has(r.id)), w) ?? repeatOf(e, mine, w);
    if (hit) {
      out.push({ e, ...hit });
      continue;
    }
    keep.push(e);
    mine.push(recordOf(e, ""));
  }
  for (const { e, r, why } of out) log(`ledger${lane ? ` (${lane})` : ""}: "${(e.title ?? e.id).slice(0, 70)}" is a repeat (${why} as ${r.id}${r.day ? `, ${r.day}` : ""}), left out`);
  return { keep, out };
}

/* ---------- The replay: what the history let in ---------- */

const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] });

/** Every committed version of every week's issue, oldest first. */
function history() {
  const lines = git("log", "--reverse", "--format=%H %ct", "--name-only", "--", "data/updatr/").split("\n");
  const out = [];
  let commit = null;
  for (const line of lines) {
    const m = line.match(/^([0-9a-f]{40}) (\d+)$/);
    if (m) commit = { sha: m[1], at: Number(m[2]) };
    else if (commit && /^data\/updatr\/\d{4}-W\d{2}\.json$/.test(line)) out.push({ ...commit, file: line });
  }
  return out;
}

function replay({ since = "" } = {}) {
  let records = [];
  const last = new Map();
  const report = [];
  for (const { sha, file } of history()) {
    let raw;
    try {
      raw = JSON.parse(git("show", `${sha}:${file}`));
    } catch {
      continue;
    }
    const all = [...(raw.items ?? []), ...(raw.suggestions ?? [])].filter((e) => !e.mock);
    const before = last.get(file) ?? new Set();
    const fresh = all.filter((e) => !before.has(e.id));
    // As the run sees it (edition.mjs): what the issue held before this run is not new, whatever it is called now.
    const held = before;
    const { out } = gate(fresh, { records, held, log: () => {} });
    if (out.length && (!since || raw.date >= since)) report.push({ sha: sha.slice(0, 7), file, date: raw.date, run: raw.run, out });
    records = remember(records, all, raw.date ?? "1970-01-01");
    last.set(file, new Set(all.map((e) => e.id)));
  }
  return { records, report };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k) => {
    const i = process.argv.indexOf(`--${k}`);
    return i < 0 ? null : process.argv[i + 1];
  };
  const since = arg("since") ?? "";
  const { records, report } = replay({ since });
  let n = 0;
  for (const { sha, file, date, run, out } of report) {
    console.log(`${date} ${run ?? ""} ${file.split("/").pop()} ${sha}: ${out.length} repeat${out.length > 1 ? "s" : ""}`);
    for (const { e, r, why } of out) console.log(`   ${why.padEnd(13)} ${(e.title ?? e.id).slice(0, 60).padEnd(60)} ← ${r.id} (${r.day})`);
    n += out.length;
  }
  console.log(`\n${n} repeats let in${since ? ` from ${since} on` : ""}, ${report.length} editions; the ledger holds ${records.length} posts`);
  if (process.argv.includes("--write")) {
    saveLedger(records);
    console.log(`written: ${path.relative(ROOT, LEDGER)}`);
  }
  if (since && n) process.exit(1);
}
