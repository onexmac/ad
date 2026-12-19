// A presupuesto as a spreadsheet (Marcos, 19 Dec: "when we open the budget presupuesto details it opens on a real
// spreadsheet"), Numbers' model: a book holds pages, a page holds tables, a table has header rows and columns and a
// footer row; cells hold a number, text or a formula. The book is versioned the Babychain way (lib/cal35/containers):
// AD's own is "original"; an edit to a sealed version, or to someone else's, makes a new one tagged by the day;
// nothing is ever deleted, a delete or a merge archives; a lock holds every AD figure inside one version at its
// dated value while AD goes on changing.
//
// Pure functions over plain data: the views keep the book in state and hand it back changed.
import { append, type Chain } from "../chain";
import { TC, fmt, fmtCur } from "../engine";
import { MODELS, PARTIDAS, PROJECTS, live, lotsOf } from "../system";
import { tagFor, houses } from "../containers";
import { compiled, err, evaluate, isErr, mapRefs, refText, type Reader, type Ref, type Val } from "./formula";

export type Fmt = "auto" | "num" | "crc" | "usd" | "pct" | "text";
/** A cell's colour, as a token of the app's palette (never a raw colour): its fill, or its text. */
export type Tone = "green" | "amber" | "blue" | "red" | "slate";
export type Cell = {
  v: string;
  f?: Fmt;
  dp?: number;
  b?: boolean; // bold
  i?: boolean; // italic
  u?: boolean; // underline
  s?: boolean; // struck through
  al?: "l" | "c" | "r";
  wrap?: boolean;
  fill?: Tone;
  ink?: Tone;
};
export type Col = { w: number; f?: Fmt; dp?: number };
export type Table = {
  id: string;
  name: string;
  x: number; // on its page's canvas (desktop, full)
  y: number;
  cols: Col[];
  rows: number;
  hr: number; // header rows
  hc: number; // header columns
  fr: number; // footer rows
  cells: Record<string, Cell>; // "r:c"
  stripes?: boolean;
  cat?: number; // the column its body rows are grouped by (categories)
  main?: boolean; // what the streamlined views show
  named?: boolean; // its name over it (false hides it; Numbers' "Table Name")
};
export type Page = { id: string; name: string; tables: Table[] };
export type Version = {
  id: string;
  tag: string;
  t: number; // when it was made (0: AD's original)
  who: string;
  sealed: boolean;
  parent?: string;
  archived?: { t: number; why: "archived" | "merged" };
  locked?: { t: number; vals: Record<string, number> };
  pages: Page[];
};
export type Book = { id: string; model: string; versions: Version[]; current: string; chain: Chain; total?: { table: string; r: number; c: number } };

export const uid = (p = "") => p + Math.random().toString(36).slice(2, 9);
export const key = (r: number, c: number) => `${r}:${c}`;
export const modelName = (m: string) => MODELS.find((x) => x.id === m)?.name ?? m;

// ----- AD: the figures a formula can read with AD("…") -----
// pre:<model>:<partida>  the budget of one house       real:<model>:<partida>  the real cost of one house, on average
// pre:lot:<lot>          a house's budget              real:lot:<lot>          a house's real cost so far
// casas:<model>          the model's houses            tc                      colones per dollar
const PART = Object.fromEntries(PARTIDAS.map((p) => [p.id, p.name]));
export function adValue(k: string): Val {
  const [a, b, c] = k.split(":");
  if (a === "tc") return TC;
  if (a === "casas") return lotsOf(b).length;
  if ((a === "pre" || a === "real") && b === "lot" && c) return live({ measure: a === "pre" ? "presupuesto" : "real", lot: c }).v;
  if ((a === "pre" || a === "real") && MODELS.some((m) => m.id === b)) {
    const n = lotsOf(b).length;
    if (!n) return err("#N/A");
    return Math.round(live({ measure: a === "pre" ? "presupuesto" : "real", model: b, partida: c || undefined }).v / n);
  }
  return err("#N/A");
}
export function adLabel(k: string): string {
  const [a, b, c] = k.split(":");
  if (a === "tc") return "Tipo de cambio";
  if (a === "casas") return `Casas · ${modelName(b)}`;
  const what = a === "pre" ? "Presupuesto" : "Real";
  if (b === "lot") return `${what} · lote ${c?.split("-")[1] ?? c}`;
  return [what, modelName(b), c ? PART[c] : "por casa"].join(" · ");
}
/** What the AD list offers for a model: every partida's budget and real cost, the houses, the exchange rate. */
export function adChoices(model: string): { key: string; label: string; group: string }[] {
  return [
    ...PARTIDAS.map((p) => ({ key: `pre:${model}:${p.id}`, label: p.name, group: "Presupuesto por casa" })),
    ...PARTIDAS.map((p) => ({ key: `real:${model}:${p.id}`, label: p.name, group: "Real por casa" })),
    { key: `casas:${model}`, label: `Casas del modelo ${modelName(model)}`, group: "Modelo" },
    { key: "tc", label: "Tipo de cambio", group: "Modelo" },
  ];
}
/** The AD keys a formula names. */
export const adKeysIn = (src: string) => [...src.matchAll(/AD\(\s*"([^"]+)"\s*\)/gi)].map((m) => m[1]);

// ----- what a cell holds -----
export type Input = { k: "f"; src: string } | { k: "n"; v: number; pct?: boolean; cur?: "crc" | "usd" } | { k: "s"; v: string } | { k: "e" };
export function input(raw: string | undefined): Input {
  const s = (raw ?? "").trim();
  if (!s) return { k: "e" };
  if (s.startsWith("=") && s.length > 1) return { k: "f", src: s.slice(1) };
  const m = s.replace(/[\s\u00a0]/g, "").match(/^([₡$]?)([−-]?)([₡$]?)(\d+\.?\d*|\.\d+)(%?)$/);
  if (m) {
    const v = parseFloat(m[4]) * (m[2] ? -1 : 1);
    const cur = m[1] || m[3];
    return { k: "n", v: m[5] ? v / 100 : v, pct: !!m[5], cur: cur === "₡" ? "crc" : cur === "$" ? "usd" : undefined };
  }
  return { k: "s", v: s };
}

// ----- calculating a version -----
/** A version's values, worked out as they're asked for and kept: each cell once, a loop caught as #CIRC!. */
export class Calc {
  private byName = new Map<string, Table>();
  private byId = new Map<string, Table>();
  private memo = new Map<string, Val>();
  private busy = new Set<string>();
  /** The AD figures this version read, and whether each was held by its lock. */
  readonly read = new Map<string, { v: Val; held: boolean }>();
  constructor(private ver: Version) {
    for (const p of ver.pages) for (const t of p.tables) { this.byName.set(t.name.toLowerCase(), t); this.byId.set(t.id, t); }
  }
  table(id: string) { return this.byId.get(id); }
  private find(ref: Ref, own: Table) { return ref.t ? this.byName.get(ref.t.toLowerCase()) : own; }
  value(tid: string, r: number, c: number): Val {
    const k = `${tid}:${r}:${c}`;
    if (this.memo.has(k)) return this.memo.get(k)!;
    const t = this.byId.get(tid);
    if (!t) return err("#REF!");
    const inp = input(t.cells[key(r, c)]?.v);
    let v: Val;
    if (inp.k === "e") v = null;
    else if (inp.k === "n") v = inp.v;
    else if (inp.k === "s") v = inp.v;
    else {
      if (this.busy.has(k)) return err("#CIRC!");
      this.busy.add(k);
      v = evaluate(compiled(inp.src), this.reader(t));
      this.busy.delete(k);
    }
    this.memo.set(k, v);
    return v;
  }
  reader(own: Table): Reader {
    return {
      cell: (ref) => {
        const t = this.find(ref, own);
        if (!t || ref.r >= t.rows || ref.c >= t.cols.length) return err("#REF!");
        return this.value(t.id, ref.r, ref.c);
      },
      range: (a, b) => {
        const t = this.find(a, own);
        if (!t) return [[err("#REF!")]];
        const r1 = Math.min(a.r, b.r), r2 = Math.min(Math.max(a.r, b.r), t.rows - 1);
        const c1 = Math.min(a.c, b.c), c2 = Math.min(Math.max(a.c, b.c), t.cols.length - 1);
        const out: Val[][] = [];
        for (let r = r1; r <= r2; r++) { const row: Val[] = []; for (let c = c1; c <= c2; c++) row.push(this.value(t.id, r, c)); out.push(row); }
        return out;
      },
      ad: (k) => {
        const held = this.ver.locked?.vals[k];
        const v = held !== undefined ? held : adValue(k);
        this.read.set(k, { v, held: held !== undefined });
        return v;
      },
    };
  }
}

/** The format a cell shows in: its own, else its column's. */
export const fmtOf = (t: Table, r: number, c: number): Fmt => t.cells[key(r, c)]?.f ?? t.cols[c]?.f ?? "auto";
export function show(v: Val, f: Fmt, dp?: number): string {
  if (v === null || v === "") return "";
  if (isErr(v)) return v.err;
  if (typeof v === "boolean") return v ? "VERDADERO" : "FALSO";
  if (typeof v === "string") return v;
  if (f === "crc") return fmtCur(v, "CRC");
  if (f === "usd") return fmtCur(v, "USD");
  if (f === "pct") return `${(v * 100).toFixed(dp ?? 1).replace(/\.0+$/, "")}%`;
  if (dp !== undefined) {
    const [int, frac] = Math.abs(v).toFixed(dp).split(".");
    return (v < 0 ? "−" : "") + int.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (frac ? "." + frac : "");
  }
  return fmt(v);
}

// ----- editing a table's shape: references follow -----
type Ver = Version;
/** Every formula in a version, rewritten. */
function rewrite(v: Ver, f: (src: string, own: Table) => string): Ver {
  return {
    ...v,
    pages: v.pages.map((p) => ({
      ...p,
      tables: p.tables.map((t) => {
        let changed = false;
        const cells: Record<string, Cell> = {};
        for (const [k, c] of Object.entries(t.cells)) {
          if (c.v.startsWith("=")) { const n = "=" + f(c.v.slice(1), t); if (n !== c.v) { changed = true; cells[k] = { ...c, v: n }; continue; } }
          cells[k] = c;
        }
        return changed ? { ...t, cells } : t;
      }),
    })),
  };
}
const aims = (ref: Ref, own: Table, target: Table) => (ref.t ? ref.t.toLowerCase() === target.name.toLowerCase() : own.id === target.id);
export const tableOf = (v: Ver, id: string) => v.pages.flatMap((p) => p.tables).find((t) => t.id === id)!;
const withTable = (v: Ver, id: string, f: (t: Table) => Table): Ver => ({ ...v, pages: v.pages.map((p) => ({ ...p, tables: p.tables.map((t) => (t.id === id ? f(t) : t)) })) });

/** A row inserted at `at` (rows from there move down); `n` rows removed at `at` when negative. */
export function insertRows(v: Ver, tid: string, at: number, n = 1): Ver {
  const target = tableOf(v, tid);
  const foot = target.rows - target.fr;
  // references first, against the table as it stood
  let out = rewrite(v, (src, own) =>
    mapRefs(src, (r, role) => {
      if (!aims(r, own, target)) return r;
      if (n > 0) {
        if (r.r >= at) return { ...r, r: r.r + n };
        // a range that ran to the last body row grows with a row added at its foot (a total keeps counting it)
        if (role === "b" && at === foot && r.r === at - 1) return { ...r, r: r.r + n };
        return r;
      }
      const gone = -n;
      if (r.r >= at && r.r < at + gone) {
        if (role === "one") return null;
        return role === "a" ? { ...r, r: at } : { ...r, r: Math.max(at - 1, 0) };
      }
      return r.r >= at + gone ? { ...r, r: r.r - gone } : r;
    }),
  );
  out = withTable(out, tid, (t) => {
    const cells: Record<string, Cell> = {};
    for (const [k, c] of Object.entries(t.cells)) {
      const [r, cc] = k.split(":").map(Number);
      if (n > 0) cells[key(r >= at ? r + n : r, cc)] = c;
      else if (r < at) cells[k] = c;
      else if (r >= at - n) cells[key(r + n, cc)] = c;
    }
    return { ...t, cells, rows: t.rows + n };
  });
  return out;
}
export function insertCols(v: Ver, tid: string, at: number, n = 1): Ver {
  const target = tableOf(v, tid);
  let out = rewrite(v, (src, own) =>
    mapRefs(src, (r, role) => {
      if (!aims(r, own, target)) return r;
      if (n > 0) return r.c >= at ? { ...r, c: r.c + n } : r;
      const gone = -n;
      if (r.c >= at && r.c < at + gone) {
        if (role === "one") return null;
        return role === "a" ? { ...r, c: at } : { ...r, c: Math.max(at - 1, 0) };
      }
      return r.c >= at + gone ? { ...r, c: r.c - gone } : r;
    }),
  );
  out = withTable(out, tid, (t) => {
    const cells: Record<string, Cell> = {};
    for (const [k, c] of Object.entries(t.cells)) {
      const [r, cc] = k.split(":").map(Number);
      if (n > 0) cells[key(r, cc >= at ? cc + n : cc)] = c;
      else if (cc < at) cells[k] = c;
      else if (cc >= at - n) cells[key(r, cc + n)] = c;
    }
    const cols = [...t.cols];
    if (n > 0) cols.splice(at, 0, ...Array.from({ length: n }, () => ({ ...(t.cols[at - 1] ?? { w: 120 }) })));
    else cols.splice(at, -n);
    return { ...t, cells, cols };
  });
  return out;
}
/** The body rows in a new order (`order[i]` is the old row that goes to place i); single references follow their
 *  rows, ranges over the body keep covering it. */
export function reorder(v: Ver, tid: string, order: number[]): Ver {
  const target = tableOf(v, tid);
  const to = new Map(order.map((old, i) => [old, target.hr + i]));
  let out = rewrite(v, (src, own) => mapRefs(src, (r, role) => (aims(r, own, target) && role === "one" && to.has(r.r) ? { ...r, r: to.get(r.r)! } : r)));
  out = withTable(out, tid, (t) => {
    const cells: Record<string, Cell> = {};
    for (const [k, c] of Object.entries(t.cells)) {
      const [r, cc] = k.split(":").map(Number);
      cells[key(to.get(r) ?? r, cc)] = c;
    }
    return { ...t, cells };
  });
  return out;
}
export function sortBody(v: Ver, tid: string, col: number, dir: 1 | -1): Ver {
  const t = tableOf(v, tid);
  const calc = new Calc(v);
  const body = Array.from({ length: t.rows - t.hr - t.fr }, (_, i) => t.hr + i);
  const val = (r: number) => calc.value(tid, r, col);
  const order = [...body].sort((a, b) => {
    const x = val(a), y = val(b);
    if (x === y) return a - b;
    if (x === null || x === "") return 1;
    if (y === null || y === "") return -1;
    if (typeof x === "number" && typeof y === "number") return (x - y) * dir;
    return String(x).localeCompare(String(y), "es") * dir;
  });
  return reorder(v, tid, order);
}
/** Categories: the body grouped by one column, groups in the order they first appear, rows kept in order inside. */
export function groupBody(v: Ver, tid: string, col: number): Ver {
  const t = tableOf(v, tid);
  const calc = new Calc(v);
  const body = Array.from({ length: t.rows - t.hr - t.fr }, (_, i) => t.hr + i);
  const groups: string[] = [];
  for (const r of body) { const g = String(calc.value(tid, r, col) ?? ""); if (!groups.includes(g)) groups.push(g); }
  const order = [...body].sort((a, b) => groups.indexOf(String(calc.value(tid, a, col) ?? "")) - groups.indexOf(String(calc.value(tid, b, col) ?? "")) || a - b);
  return withTable(reorder(v, tid, order), tid, (x) => ({ ...x, cat: col }));
}
export const setTable = withTable;
export function renameTable(v: Ver, tid: string, name: string): Ver {
  const old = tableOf(v, tid).name;
  const out = rewrite(v, (src) => mapRefs(src, (r) => (r.t && r.t.toLowerCase() === old.toLowerCase() ? { ...r, t: name } : r)));
  return withTable(out, tid, (t) => ({ ...t, name }));
}
export const refOf = (t: Table, r: number, c: number, from?: Table) => refText({ t: from && from.id !== t.id ? t.name : undefined, r, c });

// ----- versions -----
const made = (b: Book) => b.versions.map((v) => v.t);
export const versionOf = (b: Book, id: string) => b.versions.find((v) => v.id === id)!;
/** The book's figure that speaks for a version (the presupuesto's total per house). */
export function totalOf(b: Book, v: Version): number | undefined {
  if (!b.total) return undefined;
  const x = new Calc(v).value(b.total.table, b.total.r, b.total.c);
  return typeof x === "number" ? x : undefined;
}

/** An edit to version `vid` by `who`: in place on their own draft, else on a new version made from it, which
 *  becomes the default. Returns the book and the version the edit landed in. */
export function edit(b: Book, vid: string, who: string, f: (v: Version) => Version): { book: Book; vid: string; forked?: string } {
  const v = versionOf(b, vid);
  if (!v.sealed && v.who === who && !v.archived) {
    return { book: { ...b, versions: b.versions.map((x) => (x.id === vid ? f(x) : x)) }, vid };
  }
  const nv: Version = { ...f(v), id: uid("v"), tag: tagFor(made(b)), t: Date.now(), who, sealed: false, parent: v.id, archived: undefined };
  return { book: { ...b, versions: [...b.versions, nv], current: nv.id }, vid: nv.id, forked: nv.tag };
}
/** Drafts become versions when their author leaves them: each sealed, with its total, on the book's chain. */
export function seal(b: Book): Book {
  if (b.versions.every((v) => v.sealed)) return b;
  let chain = b.chain;
  const versions = b.versions.map((v) => {
    if (v.sealed) return v;
    chain = append(chain, { t: Date.now(), who: v.who, v: totalOf(b, v), why: "versioned", src: "Cal35", note: `${v.tag}, desde ${b.versions.find((x) => x.id === v.parent)?.tag ?? "original"}` });
    if (b.current === v.id) chain = append(chain, { t: Date.now(), who: v.who, why: "defaulted", src: "Cal35", note: v.tag });
    return { ...v, sealed: true };
  });
  return { ...b, versions, chain };
}
/** Delete, which only archives: the version leaves the tags and stays, sealed, for whatever reads it. */
export function archive(b0: Book, id: string, who: string): Book {
  const b = seal(b0);
  const live = b.versions.filter((v) => !v.archived);
  const gone = versionOf(b, id);
  if (!gone || gone.archived || live.length < 2) return b;
  const versions = b.versions.map((v) => (v.id === id ? { ...v, archived: { t: Date.now(), why: "archived" as const } } : v));
  const n = houses(b.model, made(b), gone.t);
  let chain = append(b.chain, { t: Date.now(), who, why: "archived", src: "Cal35", note: `${gone.tag}: archivada, no borrada${n ? ` · la siguen usando ${n} casas` : ""}` });
  let current = b.current;
  if (current === id) {
    current = [...versions].sort((x, y) => y.t - x.t).find((v) => !v.archived)!.id;
    chain = append(chain, { t: Date.now(), who, why: "defaulted", src: "Cal35", note: versionOf({ ...b, versions }, current).tag });
  }
  return { ...b, versions, current, chain };
}
/** Merge: the version picked is the default; every other one in sight is archived, named in the entry. */
export function merge(b0: Book, keep: string, who: string): Book {
  const b = seal(b0);
  const kept = versionOf(b, keep);
  const others = b.versions.filter((v) => !v.archived && v.id !== keep);
  const versions = b.versions.map((v) => (others.includes(v) ? { ...v, archived: { t: Date.now(), why: "merged" as const } } : v));
  let chain = append(b.chain, { t: Date.now(), who, why: "merged", src: "Cal35", note: `${others.map((v) => v.tag).join(", ") || "nada"} unidas en ${kept.tag}` });
  chain = append(chain, { t: Date.now(), who, why: "defaulted", src: "Cal35", note: kept.tag });
  return { ...b, versions, current: keep, chain };
}
/** A lock holds every AD figure inside one version at its value today. Only inside it: AD goes on changing, and
 *  every other version keeps reading it live. */
export function lock(b: Book, id: string, on: boolean, who: string): Book {
  const v = versionOf(b, id);
  let vals: Record<string, number> = {};
  if (on) {
    const keys = new Set(v.pages.flatMap((p) => p.tables.flatMap((t) => Object.values(t.cells).flatMap((c) => adKeysIn(c.v)))));
    for (const k of keys) { const x = adValue(k); if (typeof x === "number") vals[k] = x; }
  } else vals = {};
  const n = Object.keys(vals).length || Object.keys(v.locked?.vals ?? {}).length;
  const versions = b.versions.map((x) => (x.id === id ? { ...x, locked: on ? { t: Date.now(), vals } : undefined } : x));
  const chain = append(b.chain, { t: Date.now(), who, why: on ? "frozen" : "unfrozen", src: "Cal35", note: `${v.tag}: ${n} ${n === 1 ? "dato de AD" : "datos de AD"} ${on ? "con su valor de hoy; en AD siguen cambiando" : "vuelven a leer AD"}` });
  return { ...b, versions, chain };
}
export const housesOn = (b: Book, v: Version) => houses(b.model, made(b), v.t);

// ----- the presupuesto as AD has it -----
const ETAPA: Record<string, string> = { cim: "Obra gris", est: "Obra gris", lad: "Obra gris", tec: "Obra gris", ele: "Instalaciones", mec: "Instalaciones", aca: "Acabados", mob: "Mano de obra" };
const cellsOf = (rows: string[][], bold: (r: number) => boolean = () => false) => {
  const cells: Record<string, Cell> = {};
  rows.forEach((row, r) => row.forEach((v, c) => { if (v !== "") cells[key(r, c)] = bold(r) ? { v, b: true } : { v }; }));
  return cells;
};

/** One house model's presupuesto, the system's own version ("original"): its partidas with budget, an adjustment,
 *  the amount, the real cost so far and the gap; a summary of the model; and, on a second page, its houses. */
export function presupuesto(model: string): Book {
  const n = PARTIDAS.length;
  const last = n + 1; // the body's last row, 1-based
  const body = PARTIDAS.map((p, i) => {
    const r = i + 2;
    return [p.name, ETAPA[p.id], `=AD("pre:${model}:${p.id}")`, "0", `=C${r}*(1+D${r})`, `=AD("real:${model}:${p.id}")`, `=F${r}-E${r}`, `=SI.ERROR(F${r}/E${r};0)`];
  });
  const foot = ["Total", "", `=SUMA(C2:C${last})`, `=SI.ERROR(E${last + 1}/C${last + 1}-1;0)`, `=SUMA(E2:E${last})`, `=SUMA(F2:F${last})`, `=SUMA(G2:G${last})`, `=SI.ERROR(F${last + 1}/E${last + 1};0)`];
  const partidas: Table = {
    id: uid("t"), name: "Partidas", x: 0, y: 0, main: true,
    cols: [{ w: 168, f: "text" }, { w: 118, f: "text" }, { w: 132, f: "crc" }, { w: 86, f: "pct" }, { w: 132, f: "crc" }, { w: 132, f: "crc" }, { w: 120, f: "crc" }, { w: 96, f: "pct" }],
    rows: n + 2, hr: 1, hc: 1, fr: 1, stripes: true,
    cells: cellsOf([["Partida", "Etapa", "Presupuesto AD", "Ajuste", "Monto", "Real por casa", "Diferencia", "Real / monto"], ...body, foot]),
  };
  const resumen: Table = {
    id: uid("t"), name: "Resumen", x: 0, y: 0,
    cols: [{ w: 168, f: "text" }, { w: 150 }],
    rows: 5, hr: 0, hc: 1, fr: 0,
    cells: {
      ...cellsOf([["Casas del modelo"], ["Total por casa"], ["Total del modelo"], ["Tipo de cambio"], ["Por casa, en dólares"]]),
      [key(0, 1)]: { v: `=AD("casas:${model}")`, f: "num" },
      [key(1, 1)]: { v: `=Partidas::E${last + 1}`, f: "crc" },
      [key(2, 1)]: { v: "=B1*B2", f: "crc" },
      [key(3, 1)]: { v: `=AD("tc")`, f: "num", dp: 2 },
      [key(4, 1)]: { v: "=B2/B4", f: "usd" },
    },
  };
  const lots = lotsOf(model);
  const lr = lots.length;
  const lotes: Table = {
    id: uid("t"), name: "Casas", x: 0, y: 0,
    cols: [{ w: 92, f: "text" }, { w: 132, f: "text" }, { w: 112, f: "text" }, { w: 132, f: "crc" }, { w: 132, f: "crc" }, { w: 120, f: "crc" }],
    rows: lr + 2, hr: 1, hc: 1, fr: 1, stripes: true,
    cells: cellsOf([
      ["Lote", "Proyecto", "Entrega", "Presupuesto", "Real", "Diferencia"],
      ...lots.map((l, i) => [`Lote ${l.n}`, PROJECTS.find((p) => p.id === l.project)!.name, new Date(l.delivered).toLocaleDateString("es-CR", { day: "numeric", month: "short", year: "numeric" }).replace(".", ""), `=AD("pre:lot:${l.id}")`, `=AD("real:lot:${l.id}")`, `=E${i + 2}-D${i + 2}`]),
      ["Total", "", "", `=SUMA(D2:D${lr + 1})`, `=SUMA(E2:E${lr + 1})`, `=SUMA(F2:F${lr + 1})`],
    ]),
  };
  const v: Version = {
    id: uid("v"), tag: "original", t: 0, who: "AD · sincronización", sealed: true,
    pages: [
      { id: uid("p"), name: "Presupuesto", tables: [partidas, { ...resumen, y: (n + 2) * 32 + 72 }] },
      { id: uid("p"), name: "Casas", tables: [lotes] },
    ],
  };
  return {
    id: uid("b"), model, versions: [v], current: v.id, total: { table: partidas.id, r: n + 1, c: 4 },
    chain: append([], { t: Date.now(), who: "AD · sincronización", why: "posted", src: "AD", q: `Presupuesto · modelo ${modelName(model)}`, ref: `AD-PRE-${model.toUpperCase()}.0` }),
  };
}
