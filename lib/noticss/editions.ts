import type { Category, Edition, Indicator, Note, Picture, Subject, Weather } from "@/data/noticss/types";

/*
 * The raw edition files: Circa's schema (v5) for the first two, v6 since
 * (morning and afternoon editions, with a suggestion pool), written by
 * scripts/noticss/edition.mjs and listed in data/noticss/index.ts. This maps
 * them to the app's shape, and makes the paper a page carries: one edition,
 * the earlier storylines its suggestions are drawn from, and the list of
 * editions (1.2.6: before, every page carried every edition, four times).
 *
 * Pure: no data is imported here, so the client can use it. The editions
 * themselves come from the server (lib/noticss/store.ts) or, in the artifact,
 * from the files (lib/noticss/archive.ts).
 */

type RawImage = { url: string; color?: string | null; alt: string; credit: string | null; backup?: { url: string; credit: string | null } } | null | undefined;
type RawNote = Omit<Note, "image" | "corrected" | "why"> & { image: RawImage; corrected?: string | null; why: string | null };
type RawSubject = Omit<Subject, "image" | "notes" | "scope" | "headline"> & { image?: RawImage; scope?: "cr" | "mundo"; headline?: boolean; snippets: RawNote[] };
export type RawEdition = {
  date: string;
  suggestions?: RawSubject[];
  weather?: (Weather & Record<string, unknown>) | null;
  indicators: Indicator[];
  subjects: RawSubject[];
};

/** Where the photos are served from; the artifact build rewrites it. */
export const SHOTS = "/kit/noticss/shots/";

const picture = (im: RawImage): Picture | null => {
  if (!im) return null;
  const url = im.color ?? im.url;
  // Newer editions link the outlet's own photo; the first ones carry theirs.
  // An archive stand-in, where the outlet's photo may stop loading (1.3.7).
  if (/^https?:\/\//.test(url)) return { src: url, alt: im.alt, credit: im.credit, ...(im.backup ? { backup: { src: im.backup.url, credit: im.backup.credit } } : {}) };
  return { src: SHOTS + url.split("/").pop()!, alt: im.alt, credit: im.credit };
};

const subjectsOf = (list: RawSubject[] = []): Subject[] =>
  list.map((s) => ({
    id: s.id,
    category: s.category as Category,
    scope: s.scope ?? (s.category === "geopolitica" ? "mundo" : "cr"),
    title: s.title,
    synopsis: s.synopsis,
    importance: s.importance,
    headline: s.headline === true,
    image: picture(s.image),
    notes: s.snippets.map((n) => ({
      id: n.id,
      kind: n.kind,
      importance: n.importance,
      published: n.published,
      headline: n.headline,
      body: n.body,
      why: n.why,
      corrected: n.corrected ?? null,
      image: picture(n.image),
      tags: n.tags,
      source: n.source,
    })),
  }));

function edition(raw: RawEdition, number: number, slot: Edition["slot"]): Edition {
  const subjects = subjectsOf(raw.subjects);
  const w = raw.weather;
  return {
    date: raw.date,
    slot,
    number,
    weather: w
      ? {
          place: w.place,
          tempC: w.tempC,
          maxC: w.maxC,
          minC: w.minC,
          condition: w.condition,
          glyph: w.glyph,
          rainProb: w.rainProb,
          sunrise: w.sunrise,
          sunset: w.sunset,
          rainHours: w.rainHours,
          sky: w.sky,
        }
      : null,
    indicators: raw.indicators,
    subjects,
    suggestions: subjectsOf(raw.suggestions),
  };
}

/** An edition from its raw file. Nº counts from the first edition (Circa started on 6 Sept). */
export function editionOf(raw: RawEdition, number: number, slot: Edition["slot"]): Edition {
  return edition(raw, number, slot);
}

/** An edition's identity: two can share a date (morning and afternoon). */
export const editionKey = (ed: Pick<Edition, "date" | "slot">) => (ed.slot ? `${ed.date}-${ed.slot}` : ed.date);

/** An edition as the list of editions shows it, and as a card from an earlier edition carries it. */
export type EditionRef = Pick<Edition, "date" | "slot" | "number">;
/** An edition in the list, with its key. */
export type EntryRef = EditionRef & { key: string };
/** A storyline from an earlier edition the reader's taste may pick, `age` editions back. */
export type PoolItem = { subject: Subject; from: EditionRef; age: number };
/** The latest earlier version of followed storylines, by storyline id. */
export type Earlier = Record<string, { subject: Subject; from: EditionRef }>;
/** What a page of the paper carries: one edition, the earlier storylines its suggestions are drawn from, and every edition's ref, newest first. */
export type Paper = { edition: Edition; pool: PoolItem[]; index: EntryRef[] };

/** How many earlier editions the suggestions draw from, and how many notes a suggestion brings (components/noticss/b/model.ts). */
/** How many editions the picker lists (a week, twice a day), as before the store kept every one. */
export const SHELF = 14;
export const POOL_EDITIONS = 6;
export const POOL_NOTES = 2;

export const refOf = (e: EntryRef): EditionRef => ({ date: e.date, slot: e.slot, number: e.number });

/**
 * The paper for one edition. `raw(key)` gives an edition's raw file (null if
 * there is none); `index` lists them all, newest first. The pool is the
 * storylines of the POOL_EDITIONS editions before it (each storyline once, its
 * latest version, minus today's), each cut to the notes a suggestion shows.
 */
export function paperFrom(index: EntryRef[], raw: (key: string) => RawEdition | null, key?: string): Paper | null {
  const list = [...index].sort((a, b) => b.number - a.number);
  const at = key ? list.findIndex((e) => e.key === key) : 0;
  const me = list[at];
  const r = me && raw(me.key);
  if (!me || !r) return null;
  const ed = edition(r, me.number, me.slot);
  const today = new Set(ed.subjects.map((s) => s.id));
  const seen = new Set<string>();
  const pool: PoolItem[] = [];
  let age = 0;
  for (const e of list.slice(at + 1)) {
    if (age >= POOL_EDITIONS) break;
    const o = raw(e.key);
    if (!o) continue;
    age++;
    const older = edition(o, e.number, e.slot);
    for (const s of [...older.subjects, ...older.suggestions]) {
      if (today.has(s.id) || seen.has(s.id)) continue;
      seen.add(s.id);
      pool.push({ subject: s.notes.length > POOL_NOTES ? { ...s, notes: s.notes.slice(0, POOL_NOTES) } : s, from: refOf(e), age });
    }
  }
  return { edition: ed, pool, index: list.slice(0, Math.max(SHELF, at + 1)) };
}

/** The latest version, before the edition `before`, of each storyline in `ids` (whole: a followed topic shows every note). */
export function storylinesFrom(index: EntryRef[], raw: (key: string) => RawEdition | null, ids: string[], before: string): Earlier {
  const list = [...index].sort((a, b) => b.number - a.number);
  const at = list.findIndex((e) => e.key === before);
  const want = new Set(ids);
  const out: Earlier = {};
  for (const e of at < 0 ? [] : list.slice(at + 1)) {
    if (!want.size) break;
    const o = raw(e.key);
    if (!o) continue;
    for (const s of o.subjects) {
      if (!want.has(s.id)) continue;
      want.delete(s.id);
      const [one] = subjectsOf([s]);
      out[s.id] = { subject: one, from: refOf(e) };
    }
  }
  return out;
}

/** Every note of an edition with the subject it belongs to, in edition order. */
export function notesOf(ed: Edition) {
  return ed.subjects.flatMap((s) => s.notes.map((n) => ({ note: n, subject: s })));
}

/** Rewrites a storyline's photo paths (the artifact serves them from a relative folder). */
export function rebaseSubject(s: Subject, to: string): Subject {
  const fix = (p: Picture | null) => (p ? { ...p, src: p.src.replace(SHOTS, to) } : p);
  return { ...s, image: fix(s.image), notes: s.notes.map((n) => ({ ...n, image: fix(n.image) })) };
}

/** Rewrites every photo path of a paper (the artifact serves them from a relative folder). */
export function rebase(paper: Paper, to: string): Paper {
  const subject = (s: Subject) => rebaseSubject(s, to);
  const ed = paper.edition;
  return {
    ...paper,
    edition: { ...ed, subjects: ed.subjects.map(subject), suggestions: ed.suggestions.map(subject) },
    pool: paper.pool.map((p) => ({ ...p, subject: subject(p.subject) })),
  };
}
