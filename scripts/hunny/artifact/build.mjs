// Hunny as a Claude artifact, built from the app's own code: the reader bundled with esbuild, its stylesheet, the
// shelf read as the site reads it (lib/hunny/load.ts), the drawings as files beside the page. The books are files
// beside it too, in two parts an edition as on the site (lib/hunny/parts.ts): the page carries only their list and
// fetches them from books/.
//
//   node scripts/hunny/artifact/build.mjs <outDir> [hunnyDir] [bookish|eva02]
//
// Without a lab named it is eva01, the workshop, with its bench tools on (the turntable).
// eva01 and eva02 start with The Book of Hunny open halfway, at Chapter Nine, where it has no place yet, so its first
// opening passes its pages (reader.ts, `place`).
// bookish: Bookish, a lab page of its own for the books in depth: the same build, titled Bookish, opening with The
// Book of Hunny up on the turntable (a tap on a shelf book lifts it there instead of opening it).
// eva02: the next release, played as the app plays it (no bench tools), with its own start: a tap on the shelf away
// from any book lets the books on screen arrive again (reader.ts, "a book arrives whole"). eva01 has it too, on its
// bench as a slow network, so an arrival is seen held while the book's inside comes in (reader.ts, `slow`).
//
// What is published: hunny.html (as index.html), book3d.js, and everything in img/ (the covers, and each book's
// pictures packed), books/ and fonts/.
//
// hunnyDir: a folder with hunny.md and miel.md (The Book of Hunny as it stands in Marcos's private repo, which may
// be ahead of the copy in data/hunny/books/hunny). Without it the artifact leaves The Book of Hunny out.
import fs from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";
import { loadPopular, loadShelf, shelfParts } from "../../../lib/hunny/load.ts";
import { VEIL0 } from "../../../lib/hunny/veil0.ts";

const root = process.cwd();
const out = process.argv[2] || "out-hunny";
const hunnyDir = process.argv[3];
const lab = process.argv[4] === "bookish" || process.argv[4] === "eva02" ? process.argv[4] : "eva01";
const bookish = lab === "bookish";
const books = loadShelf(
  undefined,
  hunnyDir ? { "hunny:en": path.join(hunnyDir, "hunny.md"), "hunny:es": path.join(hunnyDir, "miel.md") } : {},
  (id) => id !== "hunny" || !!hunnyDir,
);

// The books in depth (lib/hunny/book3d.ts, with three) are a file of their own beside the page, fetched once the
// shelf is up, as the site's chunk is: the reader's `import("./book3d")` is left for the browser to make.
const bundle = await esbuild.build({
  stdin: {
    contents: `import { mountHunny } from "./lib/hunny/reader.ts";\nmountHunny(document.getElementById("hunny"), window.HUNNY);`,
    resolveDir: root,
    loader: "ts",
  },
  bundle: true,
  write: false,
  format: "iife",
  target: "es2020",
  minify: true,
  plugins: [{ name: "book3d", setup: (b) => b.onResolve({ filter: /^\.\/book3d$/ }, () => ({ path: "./book3d.js", external: true })) }],
});
const js = bundle.outputFiles[0].text;
const deep = await esbuild.build({ entryPoints: [path.join(root, "lib/hunny/book3d.ts")], bundle: true, write: false, format: "esm", target: "es2020", minify: true });
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "book3d.js"), deep.outputFiles[0].text);
const css = fs.readFileSync(path.join(root, "app/(hunny)/kit/hunny/hunny.css"), "utf8");
const layout = fs.readFileSync(path.join(root, "app/(hunny)/kit/hunny/layout.tsx"), "utf8");
const fonts = /const FONTS =\s*"([^"]+)"/.exec(layout)[1];

// only the drawings the shelf uses travel with it: each book's pictures and the one stamped on its cover.
// An artifact holds at most 512 files, and the drawings alone come to more (693 on 6 Dec), so a book's pictures
// travel packed: end to end, in reading order, in files of about 1.5 MB, each drawing its slice of one
// (lib/hunny/pictures.ts, "packed"). The covers stay files of their own: the shelf shows every cover
// at once, and a cover in a pack would bring its book's pictures with it. (A pack is named .webp, a type an
// artifact is sure to take; it starts as its first drawing does.)
const PACK = 1.5 * 2 ** 20;
const loose = new Set();
const inside = new Map(); // book → its pictures, in reading order
for (const b of books) {
  if (b.cover.art) loose.add(b.cover.art.src);
  if (b.cover.frontis) loose.add(b.cover.frontis.src);
  if (!inside.has(b.id)) inside.set(b.id, []);
  for (const u of b.units) for (const bl of u.blocks) if (bl.k === "img") inside.get(b.id).push(bl.src);
}
const drawing = (s) => path.join(root, "public/kit/hunny/img", `${s}.webp`);
const put = (rel, body) => {
  fs.mkdirSync(path.dirname(path.join(out, rel)), { recursive: true });
  fs.writeFileSync(path.join(out, rel), body);
};
fs.rmSync(path.join(out, "img"), { recursive: true, force: true });
for (const s of loose) put(`img/${s}.webp`, fs.readFileSync(drawing(s)));
const packs = {};
const placed = new Set(loose);
let packed = 0;
for (const [id, list] of inside) {
  let n = 1;
  let parts = [];
  let at = 0;
  const flush = () => {
    if (!parts.length) return;
    put(`img/${id}/pack-${n++}.webp`, Buffer.concat(parts));
    parts = [];
    at = 0;
  };
  for (const s of list) {
    if (placed.has(s)) continue;
    placed.add(s);
    const body = fs.readFileSync(drawing(s));
    if (at && at + body.length > PACK) flush();
    packs[`img/${s}.webp`] = [`img/${id}/pack-${n}.webp`, at, body.length];
    parts.push(body);
    at += body.length;
    packed++;
  }
  flush();
}

// the cuts the covers' stamping is struck from (lib/hunny/cover.ts, "the type the stamping is struck from")
fs.rmSync(path.join(out, "fonts"), { recursive: true, force: true });
fs.mkdirSync(path.join(out, "fonts"), { recursive: true });
for (const f of fs.readdirSync(path.join(root, "public/kit/hunny/fonts"))) fs.copyFileSync(path.join(root, "public/kit/hunny/fonts", f), path.join(out, "fonts", f));

// the books in parts, with their popular quotes placed in them as the site places them. An artifact's files have
// no version in their addresses (so no stamps for the drawings either): the reader asks each time whether a part
// has changed, and keeps nothing on the device.
const { shelf, files } = shelfParts(books, loadPopular(books), {}, "books/", false);
fs.rmSync(path.join(out, "books"), { recursive: true, force: true });
fs.mkdirSync(path.join(out, "books"), { recursive: true });
for (const f of files) fs.writeFileSync(path.join(out, "books", f.name), f.body);

// the app's changelog rides in the page, so its version opens the same list as on the site
const changelog = fs.readFileSync("app/(hunny)/kit/hunny/CHANGELOG.md", "utf8");
const version = /^## (\d+\.\d+\.\d+) ·/m.exec(changelog)?.[1] ?? "";
// the lab says it is the lab, beside the version, so it is never taken for the site
// and its bench tools are on (the turntable: book3d.ts)
const labName = { eva01: "eva01", bookish: "Bookish", eva02: "eva02" }[lab];
const payload = JSON.stringify({ shelf, base: "img/", packs, fonts: "fonts/", version: version && `${version} · ${labName}`, changelog, bench: lab !== "eva02", ...(bookish ? { start: "hunny" } : {}), ...(lab === "eva02" ? { replay: true } : lab === "eva01" ? { replay: true, slow: true, fresh: true, newer: true, veil: true } : {}), ...(bookish ? {} : { place: { hunny: { u: "c9", i: 3 } } }) }).replace(/</g, "\\u003c");
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#000000"><title>${bookish ? "Bookish" : lab === "eva02" ? "Hunny eva02" : "Hunny"}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${fonts}">
<style>${css}</style></head><body><script>${VEIL0}</script><div id="hunny"></div>
<script>window.HUNNY=${payload};</script>
<script>${js}</script>
</body></html>`;
fs.writeFileSync(path.join(out, "hunny.html"), html);
console.log(path.join(out, "book3d.js"), (deep.outputFiles[0].text.length / 1024).toFixed(0) + " KB (fetched after the shelf is up)");
console.log(path.join(out, "hunny.html"), (html.length / 1024).toFixed(0) + " KB,", loose.size, "drawings of their own and", packed, "packed,", books.map((b) => `${b.id}/${b.lang}`).join(" "));
for (const f of files) console.log(" ", path.join(out, "books", f.name), (f.body.length / 1024).toFixed(0) + " KB");
