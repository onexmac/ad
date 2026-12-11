// Builds Updatr as one standalone HTML page for a Claude artifact preview:
// the app's own components bundled with esbuild, Tailwind compiled, press
// images downloaded and resized next to it (artifacts can't hotlink images).
//
//   npm i --no-save esbuild@0.24.2      (once per session)
//   node scripts/updatr/artifact/build.mjs <outDir> [eva00|eva01|eva02|eva05|eva07] [--latest]
//
// --latest: the newest edition only, and only its pictures (Marcos, 11 Dec:
// "Don't go to previous editions. Just test it out with latest"): the build
// for trying a redesign in a lab, fast and in one upload.
//
// Then publish <outDir>/updatr.html (or updatr-<lab>.html) with the files in
// <outDir>/img/ and <outDir>/covers/. A lab (lib/updatr/lab.ts) is the whole app, all in black,
// white, dark blue-greys and one red: the app (the quiet cut), eva01 (the quiet cut, with the
// workshop's bench), eva02 (the next release) and eva07 (folio as eva01 was
// before the quiet cut, with the bench, parked) wear hyperion in the folio
// paint; eva05 is hyperion bare with the bench (the app and eva01 until 10
// Dec); eva00 is noir.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import * as esbuild from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const HERE = path.join(ROOT, "scripts/updatr/artifact");
const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const LATEST = process.argv.includes("--latest");
const OUT = path.resolve(args[0] ?? "updatr-artifact");
const LAB = args[1] ?? "";
if (LAB && !["eva00", "eva01", "eva02", "eva05", "eva07"].includes(LAB)) {
  console.error(`no lab called ${LAB}: eva00, eva01, eva02, eva05 or eva07`);
  process.exit(1);
}
const NAME = LAB ? `updatr-${LAB}.html` : "updatr.html";
// The look it opens in (lib/updatr/lab.ts), set before the first paint, and its ground for the viewer's bars.
const LOOK = LAB === "eva00" ? "noir" : "hyperion";
// The app, eva01, eva02 and eva07 wear hyperion in the folio paint (lib/updatr/lab.ts), with its serifs.
const PAINT = LAB === "eva00" || LAB === "eva05" ? "" : "folio";
// The app, eva01 and eva02 are the quiet cut; eva07 keeps the folio as it was (lib/updatr/lab.ts, CUT).
const CUT = PAINT && LAB !== "eva07" ? "quiet" : "";
// Black: the issue is a vvt frame on a black screen (components/updatr/Frame.tsx).
const GROUND = "#000000";
const TITLE = LAB ? `Updatr ${LAB}` : "Updatr";
fs.mkdirSync(path.join(OUT, "img"), { recursive: true });

// 1. Images: download every hotlinked image, resize to 1200px (needs ImageMagick or python3+Pillow).
const allEditions = fs.readdirSync(path.join(ROOT, "data/updatr")).filter((f) => /^\d{4}-W\d{2}\.json$/.test(f));
const editionFiles = LATEST ? allEditions.sort().slice(-1) : allEditions;
// An artifact holds at most 511 files: the page, images.json, the covers' clips and stills, and the pictures. Every picture a
// page leads with goes in (an entry's own, a poster's, a video's still); a story's other photos follow, the newest
// week and day first, while there is room. The page leaves out a photo that isn't there (entry.tsx), so an older
// story's gallery may come up shorter here than in the app (10 Dec: every story's photos took the count past 511).
const MOST_FILES = 511;
const newestFirst = [...editionFiles].sort().reverse().map((f) => JSON.parse(fs.readFileSync(path.join(ROOT, "data/updatr", f), "utf8")));
const coverFiles = newestFirst.flatMap(({ cover }) => [cover?.clip, cover?.still]).filter((s) => s && fs.existsSync(path.join(ROOT, "public", s))).length;
const entriesOf = (ed) => [...ed.items, ...ed.suggestions, ...(ed.next ?? [])];
const leads = newestFirst.flatMap((ed) => entriesOf(ed).flatMap((e) => [e.image, e.video?.thumb]));
// A story the refresh rotated out (`away`) is shown no more: its photos come last.
const photos = newestFirst.flatMap((ed) => entriesOf(ed).sort((a, b) => Number(!!a.away) - Number(!!b.away) || (b.added ?? "").localeCompare(a.added ?? "")).flatMap((e) => e.photos ?? []));
const wanted = [...new Set([...leads, ...photos].filter(Boolean))];
// The page and images.json (11 Dec: without images.json in the count, a full build came to 512).
const room = MOST_FILES - 2 - coverFiles;
const urls = wanted.slice(0, room);
if (wanted.length > room) console.warn(`${wanted.length - room} of ${wanted.length} pictures left out: an artifact holds ${MOST_FILES} files`);
const map = {};
urls.forEach((u) => {
  // Named by its address, so a new picture never renames the ones already published.
  const file = `img/${createHash("sha1").update(u).digest("hex").slice(0, 10)}.jpg`;
  // Already there from an earlier build into this folder: a picture's address is its name, so it is the same picture.
  if (fs.existsSync(path.join(OUT, file))) {
    map[u] = file;
    return;
  }
  try {
    execFileSync("python3", [
      "-c",
      "import sys,io,urllib.request\nfrom PIL import Image\nr=urllib.request.Request(sys.argv[1],headers={'User-Agent':'Mozilla/5.0'})\nim=Image.open(io.BytesIO(urllib.request.urlopen(r,timeout=30).read())).convert('RGB')\nim.thumbnail((1200,1200))\nim.save(sys.argv[2],quality=82)",
      u,
      path.join(OUT, file),
    ]);
    map[u] = file;
  } catch {
    console.warn("image failed:", u);
  }
});
// The covers' clips and their stills (scripts/updatr/cover.mjs): the app serves them itself, so they are copied as they are.
for (const f of editionFiles) {
  const { cover } = JSON.parse(fs.readFileSync(path.join(ROOT, "data/updatr", f), "utf8"));
  for (const served of [cover?.clip, cover?.still]) {
    const from = served && path.join(ROOT, "public", served);
    if (!from || !fs.existsSync(from)) continue;
    const file = `covers/${path.basename(served)}`;
    fs.mkdirSync(path.join(OUT, "covers"), { recursive: true });
    fs.copyFileSync(from, path.join(OUT, file));
    map[served] = file;
  }
}
const imagesJson = path.join(OUT, "images.json");
fs.writeFileSync(imagesJson, JSON.stringify(map));

// The app's version and its list of changes (docs/changelog.md, "Artifacts"): the page has no server to ask. A lab shows neither.
const changelog = LAB ? "" : fs.readFileSync(path.join(ROOT, "app/(updatr)/kit/updatr/CHANGELOG.md"), "utf8");
const version = (/^## (\d+\.\d+\.\d+) ·/m.exec(changelog) || [, ""])[1];

// 2. Bundle.
const js = await esbuild.build({
  entryPoints: [path.join(HERE, "entry.tsx")],
  bundle: true,
  minify: true,
  write: false,
  format: "iife",
  target: "es2020",
  jsx: "automatic",
  // A page for the chat has no server and can't play a video inside itself (lib/updatr/lab.ts: PREVIEW).
  define: { "process.env.NODE_ENV": '"production"', __UPDATR_PREVIEW__: "true", __UPDATR_LATEST__: String(LATEST), __UPDATR_VERSION__: JSON.stringify(version), __UPDATR_CHANGELOG__: JSON.stringify(changelog), ...(LAB ? { __UPDATR_LAB__: JSON.stringify(LAB) } : {}) },
  alias: { "next/link": path.join(HERE, "link.tsx"), "@": ROOT, "updatr-images": imagesJson },
  nodePaths: [path.join(ROOT, "node_modules")],
});

// 3. CSS.
const cssIn = `@import "${path.join(ROOT, "app/(updatr)/kit/updatr/globals.css")}";`;
const css = (await postcss([tailwind({ base: ROOT })]).process(cssIn, { from: path.join(HERE, "style.css") })).css;

// 4. Page.
const page = `<meta charset="utf-8">
<title>${TITLE}</title>
<meta name="theme-color" content="${GROUND}">
<script>document.documentElement.dataset.theme=${JSON.stringify(LOOK)}${PAINT ? `;document.documentElement.dataset.paint=${JSON.stringify(PAINT)}` : ""}${CUT ? `;document.documentElement.dataset.cut=${JSON.stringify(CUT)}` : ""}</script>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@100..900&family=Geist+Mono:wght@400;500&family=Anton&family=Archivo:ital,wdth,wght@0,62..125,100..900;1,62..125,100..900&family=Michroma&family=Chakra+Petch:wght@600;700${PAINT ? "&family=Instrument+Serif:ital@0;1&family=Newsreader:ital,opsz,wght@0,6..72,300..600;1,6..72,300..600&family=Playfair+Display:wght@800" : ""}&display=swap">
<style>
:root { color-scheme: dark; }
html, body { background: ${GROUND}; }
body { margin: 0; }
${css.replace(/<\/style/g, "<\\/style")}
:root { --font-geist-sans: "Geist", "Helvetica Neue", Arial, sans-serif; --font-geist-mono: "Geist Mono", ui-monospace, monospace; --font-anton: "Anton", Impact, sans-serif; --font-archivo: "Archivo", "Helvetica Neue", sans-serif; --font-michroma: "Michroma", sans-serif; --font-chakra: "Chakra Petch", sans-serif;${PAINT ? ' --font-instrument: "Instrument Serif"; --font-newsreader: "Newsreader"; --font-playfair: "Playfair Display";' : ""} }
</style>
<div id="root" data-app></div>
<script>${js.outputFiles[0].text.replace(/<\/script/g, "<\\/script")}</script>
`;
fs.writeFileSync(path.join(OUT, NAME), page);
console.log(`ok: ${path.join(OUT, NAME)} + ${Object.keys(map).length} files`);
