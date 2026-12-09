#!/usr/bin/env node
/**
 * Noticss: makes one edition and hands it to the app.
 *
 *   node scripts/noticss/edition.mjs                 research and write today's edition
 *   node scripts/noticss/edition.mjs --from b.json   use a brief written elsewhere (same shape as the model's)
 *   node scripts/noticss/edition.mjs --manifest      only rebuild the list the app loads
 *   node scripts/noticss/edition.mjs --photos        searched photos for whatever the editions carried still lacks
 *   node scripts/noticss/edition.mjs --shrink        WordPress originals swapped for their smaller renditions
 *
 * Options: --slot manana|tarde (default: by the hour in Costa Rica), --date YYYY-MM-DD.
 *
 * Steps: what readers lean toward (taste.mjs, for the suggestions) → the brief (the model, or --from) → tidy → photos → the sky → number
 * → data/noticss/<date>-<slot>.json, checked against the schema → the
 * manifest (data/noticss/index.ts), which lists the newest editions for the app.
 * Run twice a day by .github/workflows/noticss.yml.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { Brief, Edition, INDICATORS, SLOTS, tidy } from "./schema.mjs";
import { attachShots, fillMissing } from "./shots.mjs";
import { weather } from "./weather.mjs";
import { DATA, onDisk } from "./disk.mjs";

/** How many editions the app carries (a week, twice a day). */
const KEEP = 14;

const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const flag = (name) => process.argv.includes(`--${name}`);

/** Costa Rica runs on UTC-6 all year. */
function crNow() {
  const d = new Date(Date.now() - 6 * 3600 * 1000);
  return { date: d.toISOString().slice(0, 10), hour: d.getUTCHours() };
}

async function writeManifest() {
  const list = (await onDisk()).reverse().slice(0, KEEP);
  const lines = list.map((e, i) => `import e${i} from "./${e.file}";`);
  const body = `// Written by scripts/noticss/edition.mjs: the editions the app carries, newest first.
// Do not edit by hand; run \`node scripts/noticss/edition.mjs --manifest\`.
${lines.join("\n")}

export const rawEditions = [
${list.map((e, i) => `  { raw: e${i}, slot: ${JSON.stringify(e.slot)}, number: ${e.number} },`).join("\n")}
];
`;
  await fs.writeFile(path.join(DATA, "index.ts"), body);
  console.log(`manifest: ${list.length} editions (${list.map((e) => e.file).join(", ")})`);
}

/**
 * Every storyline and note of the editions the app carries gets a photo:
 * where the sources gave none, a matching one is searched for. Storylines
 * made before `imageQuery` existed get theirs from the model first (without a
 * key, their tags and lens are searched instead).
 */
async function photos() {
  const list = (await onDisk()).reverse().slice(0, KEEP);
  const lacking = (s) => !s.image || s.snippets.some((n) => !n.image);
  // An outlet's photo without a stand-in for when it stops loading (1.3.7) also sends the storyline to the search.
  const bare = (s) => [s.image, ...s.snippets.map((n) => n.image)].some((im) => im && !im.stock && !im.backup);
  const need = new Map();
  for (const e of list) for (const s of [...e.raw.subjects, ...(e.raw.suggestions ?? [])]) if (!s.imageQuery && lacking(s)) need.set(s.id, s);
  let queries = {};
  if (need.size && (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN)) {
    const { imageQueries } = await import("./generate.mjs");
    // Without the model (no credit, an outage), their tags and lens are searched instead.
    queries = await imageQueries([...need.values()].map((s) => ({ id: s.id, title: s.title, synopsis: s.synopsis }))).catch((err) => {
      console.warn(`photos: no queries from the model (${err.message?.slice(0, 160)}); searching tags and lens`);
      return {};
    });
    console.log(`photos: ${Object.keys(queries).length} queries written for earlier storylines`);
  }
  for (const e of list) {
    const subs = e.raw.subjects.map((s) => (s.imageQuery || !queries[s.id] ? s : { ...s, imageQuery: queries[s.id] }));
    const sugs = (e.raw.suggestions ?? []).map((s) => (s.imageQuery || !queries[s.id] ? s : { ...s, imageQuery: queries[s.id] }));
    if (![...subs, ...sugs].some((s) => lacking(s) || bare(s))) continue;
    const { subjects: all, searched } = await fillMissing([...subs, ...sugs]);
    const raw = { ...e.raw, subjects: all.slice(0, subs.length), ...(e.raw.suggestions ? { suggestions: all.slice(subs.length) } : {}) };
    await fs.writeFile(path.join(DATA, e.file), JSON.stringify(raw, null, 2) + "\n");
    console.log(`photos: ${e.file}: ${searched} found`);
  }
}

/** For editions already made: each WordPress original swapped for its smaller rendition (1.2.7). */
async function shrink() {
  const { shrinkShots } = await import("./shots.mjs");
  const list = (await onDisk()).reverse().slice(0, KEEP);
  for (const e of list) {
    const subs = e.raw.subjects;
    const sugs = e.raw.suggestions ?? [];
    const { subjects: all, shrunk } = await shrinkShots([...subs, ...sugs]);
    if (!shrunk) continue;
    const raw = { ...e.raw, subjects: all.slice(0, subs.length), ...(e.raw.suggestions ? { suggestions: all.slice(subs.length) } : {}) };
    await fs.writeFile(path.join(DATA, e.file), JSON.stringify(raw, null, 2) + "\n");
    console.log(`shrink: ${e.file}: ${shrunk} photos at the size a phone shows`);
  }
}

async function main() {
  if (flag("manifest")) return writeManifest();
  if (flag("photos")) return photos();
  if (flag("shrink")) return shrink();

  const now = crNow();
  const date = arg("date") || now.date;
  const slot = arg("slot") || (now.hour < 12 ? "manana" : "tarde");
  if (!SLOTS.includes(slot)) throw new Error(`slot must be one of ${SLOTS.join(", ")}`);
  const file = `${date}-${slot}.json`;

  const before = await onDisk();
  const last = [...before].reverse().find((e) => e.file !== file);
  const previous = last
    ? {
        label: `${last.date}${last.slot ? ` ${last.slot === "manana" ? "mañana" : "tarde"}` : ""}`,
        titles: last.raw.subjects.map((s) => ({ id: s.id, title: s.title })),
      }
    : null;

  let brief;
  const from = arg("from");
  if (from) {
    brief = Brief.parse(JSON.parse(await fs.readFile(path.resolve(from), "utf8")));
  } else {
    if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
      console.log("No ANTHROPIC_API_KEY: the editions already published stay as they are.");
      return;
    }
    const { generate } = await import("./generate.mjs");
    const { readersTaste } = await import("./taste.mjs");
    brief = await generate({ date, slot, previous, taste: await readersTaste() });
  }

  const { brief: clean, problems } = tidy(brief);
  if (problems.length) console.warn(`brief: ${problems.join("; ")}`);
  if (clean.subjects.length < 3) throw new Error("fewer than three storylines: not publishing");

  const all = await attachShots([...clean.subjects, ...clean.suggestions]);
  const subjects = all.slice(0, clean.subjects.length);
  const suggestions = all.slice(clean.subjects.length);

  // The figures always come in the same order, sourced or null.
  const indicators = INDICATORS.map(
    (i) => clean.indicators.find((x) => x.id === i.id) ?? { ...i, value: null, delta: null, series: null, seriesNote: null },
  );

  const existing = before.find((e) => e.file === file);
  const number = existing?.number ?? (before.length ? before[before.length - 1].number + 1 : 1);

  const edition = Edition.parse({
    schemaVersion: 7,
    date,
    slot,
    number,
    generatedAt: new Date().toISOString(),
    isSample: false,
    weather: await weather(slot),
    indicators,
    subjects,
    suggestions,
  });
  await fs.writeFile(path.join(DATA, file), JSON.stringify(edition, null, 2) + "\n");
  const notes = (list) => list.reduce((n, s) => n + s.snippets.length, 0);
  console.log(
    `wrote ${file}: Nº ${number}, ${subjects.length} storylines (${notes(subjects)} notes), ` +
      `${suggestions.length} suggestions (${notes(suggestions)} notes), ` +
      `${indicators.filter((i) => i.value !== null).length}/${indicators.length} figures`,
  );
  await writeManifest();
}

main().catch((err) => {
  console.error(err instanceof Error ? err.stack || err.message : err);
  process.exit(1);
});
