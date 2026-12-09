// The books' own check: every book on the shelf is whole, and its editions agree with each other.
// Run it before a book's pull request, and when one is reviewed:
//
//   node scripts/hunny/check.mjs            every book
//   node scripts/hunny/check.mjs alice      only these
//
// It reads the shelf as the site does (lib/hunny/load.ts), so whatever stops the site's build stops this first,
// with the book's name on it. Then, for each book: its manifest (order, cloth and foil by name, source and rights
// for every edition), its editions against each other (the same units, the same number of text blocks in each:
// places, bookmarks and the change of language all go by that), its pictures (the file, its size, its place), and
// the two parts each edition goes out to the reader in (lib/hunny/parts.ts): put together again they are the book.
// Ends with a count; an error makes the exit code 1. How a book is added: data/hunny/README.md.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { BOOKS, bookIds, loadPopular, loadShelf, manifestOf } from "../../lib/hunny/load.ts";
import { firstPages, join, split } from "../../lib/hunny/parts.ts";

const root = process.cwd();
const IMG = path.join(root, "public/kit/hunny/img");
const css = fs.readFileSync(path.join(root, "app/(hunny)/kit/hunny/hunny.css"), "utf8");
const named = (attr) => new Set([...css.matchAll(new RegExp(`^\\[data-${attr}="([a-z]+)"\\] \\{`, "gm"))].map((m) => m[1]));
const CLOTHS = named("cloth").add("linen");
// (calf is no book's cloth: it is what every book wears on the shelf until it has arrived)
CLOTHS.delete("calf");
const FOILS = named("foil").add("cream");

const only = process.argv.slice(2);
const ids = bookIds().filter((id) => !only.length || only.includes(id));
for (const id of only) if (!ids.includes(id)) console.log(`error  ${id}: no data/hunny/books/${id}/book.json`);
let errors = only.filter((id) => !ids.includes(id)).length;
let warns = 0;
const err = (id, s) => (errors++, console.log(`error  ${id}: ${s}`));
const warn = (id, s) => (warns++, console.log(`warn   ${id}: ${s}`));

// the manifests, each on its own, and the orders across the whole shelf
const orders = new Map();
for (const id of bookIds()) {
  let m;
  try {
    m = manifestOf(id);
  } catch (e) {
    if (ids.includes(id)) err(id, `book.json does not read: ${e.message}`);
    continue;
  }
  if (orders.has(m.order) && (ids.includes(id) || ids.includes(orders.get(m.order)))) err(id, `\`order\` ${m.order} is also ${orders.get(m.order)}'s`);
  orders.set(m.order, id);
  if (!ids.includes(id)) continue;
  if (!/^[a-z][a-z0-9-]*$/.test(id)) err(id, "a book's folder is named in lower-case letters, digits and hyphens");
  if (m.cover && !CLOTHS.has(m.cover.cloth)) err(id, `no cloth called "${m.cover.cloth}" (hunny.css has: ${[...CLOTHS].join(", ")})`);
  if (m.cover && !FOILS.has(m.cover.foil)) err(id, `no foil called "${m.cover.foil}" (hunny.css has: ${[...FOILS].join(", ")})`);
  if (m.cover?.words && !FOILS.has(m.cover.words)) err(id, `no foil called "${m.cover.words}" for its words (hunny.css has: ${[...FOILS].join(", ")})`);
  for (const [lang, e] of Object.entries(m.editions ?? {})) {
    if (!["en", "es"].includes(lang)) err(id, `"${lang}" is not a language the reader has (en, es)`);
    if (!e.source?.trim()) err(id, `${lang}: \`source\` is missing (where the words came from)`);
    if (!e.rights?.trim()) err(id, `${lang}: \`rights\` is missing (why they may be published here)`);
  }
}

const size = async (file) => {
  const m = await sharp(file).metadata();
  return { w: m.width, h: m.height, alpha: !!m.hasAlpha, format: m.format };
};

for (const id of ids) {
  let eds;
  try {
    eds = loadShelf(BOOKS, {}, (x) => x === id);
  } catch (e) {
    err(id, e.message);
    continue;
  }
  if (!eds.length) continue;
  const text = (u) => u.blocks.filter((b) => b.k !== "hr" && b.k !== "img");
  for (const b of eds) {
    if (!b.title) err(id, `${b.lang}: no title (a first \`# \` line, or \`title\` in book.json)`);
    const body = b.units.filter((u) => u.id !== "title");
    if (!body.length) err(id, `${b.lang}: no units (no \`## A NOTE\`, no \`# Chapter One\`)`);
    for (const u of body) if (!text(u).length) warn(id, `${b.lang}: "${u.kicker || u.title}" (${u.id}) has no text`);
    const long = body.flatMap((u) => text(u).filter((x) => x.k === "p" && x.html.length > 6000).map(() => u.id));
    if (long.length) warn(id, `${b.lang}: a paragraph of over 6000 characters in ${[...new Set(long)].join(", ")} (lines not joined into paragraphs, or a break lost?)`);
  }
  // the editions against the first: the same units, the same text blocks
  const [a, ...rest] = eds;
  for (const b of rest) {
    const ua = a.units.map((u) => u.id).join(" ");
    const ub = b.units.map((u) => u.id).join(" ");
    if (ua !== ub) {
      err(id, `${a.lang} and ${b.lang} do not have the same units:\n         ${a.lang}: ${ua}\n         ${b.lang}: ${ub}`);
      continue;
    }
    for (const u of a.units) {
      const ta = text(u);
      const tb = text(b.units.find((x) => x.id === u.id));
      if (ta.length !== tb.length) {
        // where they part: the first block whose kind differs, or the end of the shorter
        let k = 0;
        while (k < Math.min(ta.length, tb.length) && ta[k].k === tb[k].k) k++;
        const show = (x) => (x ? `${x.k}: ${x.html.replace(/<[^>]+>/g, "").slice(0, 60)}` : "(the unit ends)");
        err(id, `${u.id} ("${u.kicker || u.title}"): ${ta.length} text blocks in ${a.lang}, ${tb.length} in ${b.lang}. They part at block ${k}:\n         ${a.lang}: ${show(ta[k])}\n         ${b.lang}: ${show(tb[k])}`);
      } else {
        const off = ta.findIndex((x, k) => x.k !== tb[k].k);
        if (off >= 0) warn(id, `${u.id}: block ${off} is "${ta[off].k}" in ${a.lang} and "${tb[off].k}" in ${b.lang}`);
      }
    }
  }
  // the pictures: placed in a unit that is there, and the file what the list says it is
  const dir = path.join(IMG, id);
  const picsFile = path.join(BOOKS, id, "pictures.json");
  const pics = fs.existsSync(picsFile) ? JSON.parse(fs.readFileSync(picsFile, "utf8")) : [];
  const usedFiles = new Set();
  const art = manifestOf(id).cover?.art;
  const look = async (what, src, w, h) => {
    usedFiles.add(`${src}.webp`);
    const file = path.join(dir, `${src}.webp`);
    if (!fs.existsSync(file)) return err(id, `${what}: public/kit/hunny/img/${id}/${src}.webp is not there`);
    const s = await size(file);
    if (s.format !== "webp") err(id, `${what}: ${src}.webp is ${s.format}, not webp`);
    if (!s.alpha) err(id, `${what}: ${src}.webp has no alpha (a drawing is its ink as alpha: scripts/hunny/ink.mjs)`);
    if (s.w !== w || s.h !== h) err(id, `${what}: ${src}.webp is ${s.w}×${s.h}, the list says ${w}×${h}`);
    if (Math.max(s.w, s.h) > 2000) warn(id, `${what}: ${src}.webp is ${s.w}×${s.h} (2000 on the long side is the most the reader needs)`);
  };
  if (art) await look("cover", art.src, art.w, art.h);
  const fr = manifestOf(id).cover?.frontis;
  if (fr) await look("frontispiece", fr.src, fr.w, fr.h);
  for (const p of pics) {
    const what = `picture ${p.src}`;
    const u = a.units.find((x) => x.id === p.unit);
    if (!u) err(id, `${what}: no unit "${p.unit}" (units: ${a.units.map((x) => x.id).join(" ")})`);
    // (9999 is how a picture is put at a unit's end on purpose)
    else if (p.at > text(u).length && p.at < 9999) warn(id, `${what}: \`at\` ${p.at} is past the end of ${p.unit} (${text(u).length} text blocks): it goes last`);
    await look(what, p.src, p.w, p.h);
  }
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (!usedFiles.has(f)) warn(id, `public/kit/hunny/img/${id}/${f} is not used`);
  // the popular quotes, when it has them: each placed in a paragraph that is there
  let popular = {};
  try {
    popular = loadPopular(eds);
  } catch (e) {
    err(id, `popular.json: ${e.message}`);
  }
  // the two parts an edition goes out in: the head (what the shelf shows of it, its contents, its first pages'
  // words), fetched for every book on the shelf, and the rest, fetched when the book is picked. Through the files
  // and together again they are the book as it was read here, and every quote is in one part or the other.
  const kb = (s) => `${Math.round(Buffer.byteLength(s) / 1024)} KB`;
  const sizes = [];
  for (const b of eds) {
    const whole = JSON.stringify(b.units);
    const pop = popular[`${b.id}:${b.lang}`] ?? [];
    const cut = split(b, pop);
    const [head, rest] = [JSON.stringify(cut.head), JSON.stringify(cut.rest)];
    const back = JSON.parse(head);
    const late = back.book.units.filter((u) => u.late);
    if (late.some((u) => u.blocks.length)) err(id, `${b.lang}: its head carries words of a unit that is in its rest`);
    join(back.book, JSON.parse(rest));
    if (back.book.units.some((u) => u.late)) err(id, `${b.lang}: a unit's words are in neither part`);
    // (what a unit waited with, the list of its drawings, is the reader's and not the book's)
    for (const u of back.book.units) for (const k of ["late", "pics", "lead"]) delete u[k];
    if (JSON.stringify(back.book.units) !== whole) err(id, `${b.lang}: split in two and put together again it is not the same book (lib/hunny/parts.ts)`);
    if (cut.head.pop.length + cut.rest.pop.length !== pop.length) err(id, `${b.lang}: a popular quote is in neither part`);
    if (Buffer.byteLength(head) > 120 * 1024)
      warn(id, `${b.lang}: its head is ${kb(head)} (${firstPages(b)} units through "${b.units[firstPages(b) - 1].kicker || b.units[firstPages(b) - 1].title}"): every reader fetches it with the shelf, whether or not they open the book`);
    sizes.push(`${b.lang} ${kb(head)} + ${kb(rest)}`);
  }
  const words = eds.map((b) => `${b.lang} ${b.units.length - 1} units, ${b.units.reduce((n, u) => n + u.words, 0).toLocaleString("en")} words`).join(" · ");
  // asked for by name, a book also says its units: their ids are what pictures.json places a drawing by
  if (only.length) console.log(`units  ${id}: ${a.units.map((u) => `${u.id}(${text(u).length})`).join(" ")}`);
  console.log(`read   ${id}: "${a.title}" · ${words} · ${pics.length} pictures · ${manifestOf(id).cover.cloth} and ${manifestOf(id).cover.foil}`);
  console.log(`parts  ${id}: ${sizes.join(" · ")} (head + rest)`);
}
console.log(`\n${ids.length} book${ids.length === 1 ? "" : "s"}, ${errors} error${errors === 1 ? "" : "s"}, ${warns} warning${warns === 1 ? "" : "s"}`);
process.exit(errors ? 1 : 0);
