// s2 in one folder: copies every file of Updatr's s2 engine into the s2 Engine app's folder,
// app/(s2engine)/kit/s2engine/_s2/, grouped the way the drawing explains it, with a map (README.md).
//
// A copy to read, not to run (Marcos, 8 Dec: "Can you have everything related to s2 under one folder. and dupe
// it ... That way I can check the structure from where it is explained"). The real files can't all live in one
// folder: Next.js serves routes only from app/, GitHub reads workflows only from .github/workflows, Vercel reads
// its crons only from vercel.json, and the edition pipeline imports the engine from scripts/updatr. So the copy
// sits in a private folder (the underscore keeps it out of routing), out of the type check and the lint
// (tsconfig.json, eslint.config.mjs), and nothing imports it. The copies are verbatim.
//
// Usage: node scripts/s2engine/mirror.mjs           refresh the copy (after any change to s2)
//        node scripts/s2engine/mirror.mjs --check   exit 1 if the copy is stale
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const OUT = "app/(s2engine)/kit/s2engine/_s2";

/** [group, copy's name, real place, what it does, where the drawing shows it] */
const FILES = [
  ["rules", "s2.json", "data/updatr/s2.json", "The rules, as data: feeds, followed games, drops, signals, kinds, run size, fill, cap, nodes", "SHT 03, every threshold"],
  ["rules", "nodes.json", "data/updatr/nodes.json", "The nodes' graph: names, kinds, parents, links, phrases; never a taste", "SHT 03, NODES"],

  ["engine", "feeds.mjs", "scripts/updatr/s2/feeds.mjs", "Reads RSS, Atom and Steam news into one shape", "A FEEDS"],
  ["engine", "collect.mjs", "scripts/updatr/s2/collect.mjs", "The collector run: read, gates 01–04, keep in the store", "B COLLECT"],
  ["engine", "store.mjs", "scripts/updatr/s2/store.mjs", "The store from a run: the route, a folder or none; prices; the cap", "D STORE, SHT 04"],
  ["engine", "rules.mjs", "scripts/updatr/s2/rules.mjs", "Classify, drop, dedupe, rank, room by the mix, fill: the picks", "E PICK, SHT 03"],
  ["engine", "index.mjs", "scripts/updatr/s2/index.mjs", "One run's brief: stored ∪ read now → pick → entries → write", "E PICK"],
  ["engine", "write.mjs", "scripts/updatr/s2/write.mjs", "The writer: words the picks, within the cap", "F WRITE"],
  ["engine", "dates.mjs", "scripts/updatr/s2/dates.mjs", "A followed game's poster gets its day", "F DATES"],
  ["engine", "about.mjs", "scripts/updatr/s2/about.mjs", "A trailer gets its about (a game, movie or TV show about what, and what is different); a magazine's video, a summary of what it says", "F WRITE"],
  ["engine", "fill.mjs", "scripts/updatr/s2/fill.mjs", "A game's Steam post filled from the press: what outlets add, their pages, their photos after Steam's", "not drawn yet"],
  ["engine", "screen.mjs", "scripts/updatr/s2/screen.mjs", "Film and TV trailers from the studios' channels, by the same rules", "SHT 03, SCREEN"],
  ["engine", "magz.mjs", "scripts/updatr/s2/magz.mjs", "The magazines' pieces for Featured, in turn, in their own words; the explainers in places of their own; every story's page photos", "SHT 03, MAGAZINES"],
  ["engine", "shoots.mjs", "scripts/updatr/s2/shoots.mjs", "The magazines' photoshoots, told by their pages' photos", "SHT 03, PHOTOSHOOTS"],
  ["engine", "nodes.mjs", "scripts/updatr/s2/nodes.mjs", "The nodes: a story's hidden topics, the graph's growth, your lift on each", "SHT 03, NODES; E PICK"],
  ["engine", "tag.mjs", "scripts/updatr/s2/tag.mjs", "The tagger: up to 20 nodes for each new entry, in one small call a run", "F TAG, SHT 03, NODES"],
  ["engine", "comments.mjs", "scripts/updatr/s2/comments.mjs", "The comment reader: your comments as leans on nodes, in one small call a run when there are any", "SHT 03, NODES (N7); SHT 04, gates"],
  ["engine", "nodeaudit.mjs", "scripts/updatr/s2/nodeaudit.mjs", "The month's audit of the graph, and the nodes' tuning", "F NODES, SHT 03, NODES"],

  ["server", "store-route.ts", "app/(updatr)/kit/updatr/s2/route.ts", "The store's door on Vercel: stories, ledger, log, on Redis", "C GATE, D STORE"],
  ["server", "cron-route.ts", "app/(updatr)/kit/updatr/cron/[run]/route.ts", "The clock: Vercel's cron starts each run on the minute", "E CLOCK"],
  ["server", "oidc.ts", "lib/updatr/oidc.ts", "Checks that a call is this repository's run on main", "C GATE"],
  ["server", "kv.ts", "lib/kv.ts", "The portal's Redis (Upstash)", "D STORE"],

  ["clock", "vercel.json", "vercel.json", "The cron table: the three editions and the collector", "E CLOCK, B"],
  ["clock", "updatr-s2.yml", ".github/workflows/updatr-s2.yml", "The collector's workflow (GitHub's schedule as backup)", "B COLLECT"],
  ["clock", "updatr.yml", ".github/workflows/updatr.yml", "The edition's workflow: morning, refresh, full; due", "E, G EDITION"],
  ["clock", "updatr-clock.yml", ".github/workflows/updatr-clock.yml", "The clock inside GitHub: waits, starts the edition and the collector on their hour, starts the next clock", "E CLOCK"],
  ["clock", "updatr-nodes.yml", ".github/workflows/updatr-nodes.yml", "The nodes audit's workflow: the 1st of each month", "F NODES"],

  ["around", "edition.mjs", "scripts/updatr/edition.mjs", "Takes s2's brief and makes the week's issue", "G EDITION"],
  ["around", "generate.mjs", "scripts/updatr/generate.mjs", "The audit, by hand only since 16 Dec", "F MON"],
  ["around", "schema.mjs", "scripts/updatr/schema.mjs", "The shape of a brief and an entry", "G"],
  ["around", "reader.mjs", "scripts/updatr/reader.mjs", "The reader's mix and taste, read by the run", "I TASTE"],
  ["around", "channels.mjs", "scripts/updatr/channels.mjs", "Game trailers from YouTube channels", "G"],
  ["around", "ledger.mjs", "scripts/updatr/ledger.mjs", "Everything shown, and the one check new posts pass: no repeat, whatever lane brings it", "not drawn yet"],
  ["around", "video.mjs", "scripts/updatr/video.mjs", "Checks a video plays", "G"],
  ["around", "tells.mjs", "lib/updatr/tells.mjs", "One thing, once: a video a story tells is the story's; two uploads of one video are one", "G"],
  ["around", "layout.mjs", "lib/updatr/layout.mjs", "The layout: which page each story gets and the order they run in, most deliberate, some chance", "not drawn yet"],
  ["around", "window.mjs", "lib/updatr/window.mjs", "A release window a story states (\"in Spring 2027\"): a followed entry's ETA by rule, before any query", "F DATES"],
  ["around", "isbn.mjs", "lib/updatr/isbn.mjs", "A book's Amazon page from the ISBN its cover's file is named by; the app reads it off covers the run gave no link", "not drawn yet"],
  ["around", "standin.mjs", "scripts/updatr/standin.mjs", "A picture by topic for a story whose pages had none", "SHT 03, STAND-INS"],
  ["around", "photocheck.mjs", "scripts/updatr/photocheck.mjs", "Every picture checked; no photo, no place", "SHT 03, STAND-INS"],
  ["around", "faces.mjs", "scripts/updatr/faces.mjs", "Where each picture is held when its box crops it: by its faces, else a tall one from its top", "not drawn yet"],
  ["around", "faces.py", "scripts/updatr/faces.py", "Finds the faces in the run's pictures, on the runner (OpenCV's YuNet)", "not drawn yet"],
];

const GROUPS = {
  rules: "What s2 decides by. To change a rule, change the real file (not this copy), never a prompt.",
  engine: "The engine itself (scripts/updatr/s2/): no network but the feeds, no model but the writer, the dates, the tagger and the month's nodes audit.",
  server: "What runs on Vercel: the store's route, the clock's route, and what they lean on.",
  clock: "Who starts what, and when.",
  around: "Outside s2: what takes its picks, and what it reads.",
};

const check = process.argv.includes("--check");
let stale = 0;
for (const [group, name, real] of FILES) {
  const to = path.join(OUT, group, name);
  const src = fs.readFileSync(real);
  if (check) {
    if (!fs.existsSync(to) || !src.equals(fs.readFileSync(to))) {
      console.log(`stale: ${to} (from ${real})`);
      stale++;
    }
    continue;
  }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, src);
}
if (check) {
  console.log(stale ? `${stale} stale; run node scripts/s2engine/mirror.mjs` : "the copy is up to date");
  process.exit(stale ? 1 : 0);
}

// What is in the copy and no longer in the list goes.
const keep = new Set(FILES.map(([g, n]) => path.join(OUT, g, n)).concat(path.join(OUT, "README.md")));
for (const group of fs.readdirSync(OUT, { withFileTypes: true })) {
  if (!group.isDirectory()) continue;
  for (const f of fs.readdirSync(path.join(OUT, group.name))) {
    const p = path.join(OUT, group.name, f);
    if (!keep.has(p)) fs.rmSync(p);
  }
}

const lines = (f) => fs.readFileSync(f, "utf8").split("\n").length - 1;
const commit = (() => {
  try {
    return execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
  } catch {
    return "?";
  }
})();
const day = new Date(Date.now() - 6 * 3_600_000).toISOString().slice(0, 10);
const real = (p) => `[\`${p}\`](../../../../../${p.replace(/ /g, "%20").replace(/\(/g, "%28").replace(/\)/g, "%29").replace(/\[/g, "%5B").replace(/\]/g, "%5D")})`;

let md = `# s2, in one folder

Every file of Updatr's s2 engine, copied here so its structure can be read in one place, next to the drawing that
explains it ([/kit/s2engine](https://magi0s.vercel.app/kit/s2engine)). **A copy to read, not to run:** nothing
imports it, nothing runs it, and a change made here does nothing. The real files are where the links point; they
can't all live in one folder (Next.js serves routes only from \`app/\`, GitHub reads workflows only from
\`.github/workflows\`, Vercel reads its crons only from \`vercel.json\`).

Copied from commit \`${commit}\` on ${day}. After a change to s2, refresh it with
\`node scripts/s2engine/mirror.mjs\`; \`--check\` says whether it is stale.

The route a story takes (the drawing's SHT 01): A feeds → B collect → C gate → D store → E pick → F write →
G edition → H magi0s → I taste, and back to E. The last column names the station or sheet.
`;
for (const [group, about] of Object.entries(GROUPS)) {
  md += `\n## ${group}/\n\n${about}\n\n| File | Lines | Real place | What it does | Drawing |\n| :--- | ---: | :--- | :--- | :--- |\n`;
  for (const [g, name, realPath, does, where] of FILES) {
    if (g !== group) continue;
    md += `| [\`${name}\`](${group}/${name}) | ${lines(realPath)} | ${real(realPath)} | ${does} | ${where} |\n`;
  }
}
fs.writeFileSync(path.join(OUT, "README.md"), md);
console.log(`${FILES.length} files copied to ${OUT}, with README.md (from ${commit})`);
