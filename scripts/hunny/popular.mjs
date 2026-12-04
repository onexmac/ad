// The Book of Hunny's popular quotes, counted from what its readers saved.
//
//   node scripts/hunny/popular.mjs [least]
//
// Reads data/hunny/books/hunny/readers.json (the ten imagined readers and every passage each one highlighted) and
// writes the popular.json beside it: the passages saved by at least `least` of them (5: half the readers), which the app
// underlines (lib/hunny/popular.ts).
//
// A highlight counts for a sentence when it covers most of it. Sentences side by side that enough readers saved
// are one passage, and its readers are everyone who saved any of it. The readers read the English; a passage's
// Spanish is the same sentences of the same paragraph (the two books match paragraph for paragraph). Where the
// Spanish paragraph is cut into sentences differently the script cannot tell which they are: it keeps the Spanish
// already in popular.json for that passage, and says so when there is none, to be written in by hand.
import fs from "node:fs";
import path from "node:path";
import { parseBook } from "../../lib/hunny/book.ts";
import { words } from "../../lib/hunny/popular.ts";

const dir = path.join(process.cwd(), "data/hunny/books/hunny");
const least = +(process.argv[2] ?? 5);
const meta = { subtitle: "", author: "", publisher: "", year: "" };
const book = (lang) => parseBook("hunny", lang, fs.readFileSync(path.join(dir, `${lang}.md`), "utf8"), meta);
const textOf = (b) => Object.fromEntries(b.units.flatMap((u) => u.blocks.filter((x) => x.i !== undefined).map((x) => [`${u.id}:${x.i}`, words(x)])));
const en = textOf(book("en"));
const es = textOf(book("es"));

/** A paragraph's sentences: [from, to) in its characters. */
function sentences(t) {
  const out = [];
  let a = 0;
  const re = /[.!?…]+[”’»"')\]]*(\s+|$)/g;
  let m;
  while ((m = re.exec(t))) {
    const end = m.index + m[0].length;
    // "Mr. Sanders", or dots in the middle of a sentence: what follows a real end starts like a sentence
    if (end < t.length && !/[A-ZÁÉÍÓÚÑÜ¿¡“‘«"'(—]/.test(t[end])) continue;
    out.push([a, m.index + m[0].trimEnd().length]);
    a = end;
  }
  if (a < t.length) out.push([a, t.length]);
  return out;
}

const record = JSON.parse(fs.readFileSync(path.join(dir, "readers.json"), "utf8"));
const marks = [];
for (const r of record.readers)
  for (const h of r.highlights) {
    const a = en[h.at]?.indexOf(h.quote) ?? -1;
    if (a < 0) console.warn(`not in the book any more: ${r.id} ${h.at} "${h.quote.slice(0, 50)}…"`);
    else marks.push({ by: r.id, at: h.at, a, b: a + h.quote.length });
  }

const file = path.join(dir, "popular.json");
const kept = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).quotes : [];
const order = record.readers.map((r) => r.id);
const quotes = [];
let owed = 0;
for (const [at, t] of Object.entries(en)) {
  const ss = sentences(t);
  const who = ss.map(([a, e]) => new Set(marks.filter((m) => m.at === at && Math.min(e, m.b) - Math.max(a, m.a) >= 0.6 * (e - a)).map((m) => m.by)));
  for (let k = 0; k < ss.length; k++) {
    if (who[k].size < least) continue;
    let j = k;
    while (j + 1 < ss.length && who[j + 1].size >= least) j++;
    const by = new Set();
    for (let n = k; n <= j; n++) who[n].forEach((x) => by.add(x));
    const [u, i] = at.split(":");
    const q = { u, i: +i, n: by.size, by: order.filter((x) => by.has(x)), en: t.slice(ss[k][0], ss[j][1]), es: "" };
    const se = sentences(es[at]);
    const was = kept.find((x) => x.u === q.u && x.i === q.i && x.en === q.en);
    if (was?.es && es[at].includes(was.es)) q.es = was.es;
    else if (se.length === ss.length) q.es = es[at].slice(se[k][0], se[j][1]);
    else {
      owed++;
      console.warn(`\nSpanish to write by hand, ${at} (${ss.length} sentences, ${se.length} in Spanish):\n  ${q.en}\n  ${es[at]}`);
    }
    quotes.push(q);
    k = j;
  }
}
const out = {
  note: "The Book of Hunny's popular quotes: the passages saved by the most of its ten imagined readers (readers.json). Written by scripts/hunny/popular.mjs; only `es` is checked, and where needed written, by hand.",
  readers: record.readers.length,
  least,
  quotes,
};
fs.writeFileSync(file, `{\n "note": ${JSON.stringify(out.note)},\n "readers": ${out.readers},\n "least": ${least},\n "quotes": [\n${quotes.map((q) => "  " + JSON.stringify(q)).join(",\n")}\n ]\n}\n`);
console.log(`${quotes.length} passages saved by ${least} or more of ${out.readers} readers (from ${marks.length} highlights)${owed ? `; ${owed} still need their Spanish` : ""}`);
