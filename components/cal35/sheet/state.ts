/* eslint-disable react-hooks/refs -- the latest book, selection and edit are kept in refs for the handlers: keys come
   faster than renders, and each must read what the one before it wrote. */
// The sheet's working state, shared by its four views (desktop and phone, full and streamlined): which version and
// page are on screen, the selection, the cell being written, undo. Every change to the book goes through `change`,
// so an edit to a sealed version (or to someone else's) lands in a new one, and undo can put the book back as it was.
import { useMemo, useRef, useState } from "react";
import { haptic } from "@/lib/histok/haptic";
import {
  Calc, adValue, edit, input, key, seal, tableOf, versionOf, setTable, insertRows, insertCols, sortBody, groupBody, renameTable,
  archive as archiveV, merge as mergeV, lock as lockV,
  type Book, type Cell, type Fmt, type Table, type Version,
} from "@/lib/cal35/sheet/book";
import { refText, shift, tokenize } from "@/lib/cal35/sheet/formula";

export type Sel = { t: string; r: number; c: number; r2: number; c2: number }; // the anchor, and where it reaches
export type Mode = "num" | "formula" | "text";
export type Ed = { t: string; r: number; c: number; text: string; mode: Mode; fresh?: boolean }; // fresh: the first key replaces what is there (the keypad, as Cal35's canvas does)
export const box = (s: Sel) => ({ r1: Math.min(s.r, s.r2), r2: Math.max(s.r, s.r2), c1: Math.min(s.c, s.c2), c2: Math.max(s.c, s.c2) });

// what the app copied last, with its formulas, so a paste inside it moves them as a spreadsheet does
let clip: { text: string; cells: (Cell | undefined)[][]; r: number; c: number } | null = null;

/** Does the formula being written end where a reference can go (after =, an operator, "(" or a separator)? */
export function wantsRef(text: string): "add" | "swap" | false {
  const toks = tokenize(text.slice(1)).filter((t) => t.k !== "sp");
  const last = toks[toks.length - 1];
  if (!last || last.k === "(" || last.k === "," || (last.k === "op" && last.v !== "%")) return "add";
  if (last.k === "ref") return "swap";
  return false;
}
/** The formula with its last token taken off: a reference or a name whole, a range whole, else one character. */
export function dropLast(text: string): string {
  const body = text.slice(1);
  const toks = tokenize(body);
  while (toks.length && toks[toks.length - 1].k === "sp") toks.pop();
  const last = toks[toks.length - 1];
  if (!last) return "=";
  let cut = last.s.length;
  if (last.k === "ref") {
    const p = toks[toks.length - 2], q = toks[toks.length - 3];
    if (p?.k === "op" && p.v === ":" && q?.k === "ref") cut += p.s.length + q.s.length;
  }
  if (last.k === "(" && toks[toks.length - 2]?.k === "id") cut += toks[toks.length - 2].s.length;
  if (last.k === ")" ) {
    // AD("…") goes whole: its name, the key and both brackets
    const m = body.match(/AD\(\s*"[^"]*"\s*\)\s*$/i);
    if (m) cut = m[0].length;
  }
  return "=" + body.slice(0, body.length - cut).replace(/\s+$/, "");
}

/** How a cell is written: a formula, a number (the keypad), or text (the phone's own keyboard). */
export const modeFor = (t: Table, r: number, c: number, text = t.cells[key(r, c)]?.v ?? ""): Mode =>
  text.startsWith("=") ? "formula" : (t.cells[key(r, c)]?.f ?? t.cols[c]?.f) === "text" || r < t.hr || (c < t.hc && r >= t.hr) || input(text).k === "s" ? "text" : "num";

/** `epoch`: bumped when AD may have moved (the sheet opened, a late movement): the figures are read again. */
export function useBook(book: Book, setBook: (b: Book) => void, who: string, opts: { onlyMain?: boolean; epoch?: number } = {}) {
  const ref = useRef(book);
  ref.current = book;
  const [vid0, setVid] = useState(book.current);
  const vid = book.versions.some((v) => v.id === vid0) ? vid0 : book.current;
  const ver = versionOf(book, vid);
  const [pg, setPg] = useState(0);
  const page = ver.pages[Math.min(pg, ver.pages.length - 1)];
  const tables = opts.onlyMain ? page.tables.filter((t) => t.main).slice(0, 1) : page.tables;
  const [sel, setSel] = useState<Sel | null>(null);
  const [ed, setEd] = useState<Ed | null>(null);
  const edRef = useRef<Ed | null>(null);
  edRef.current = ed;
  const [note, setNote] = useState<{ text: string; n: number } | null>(null);
  const undo = useRef<{ book: Book; vid: string }[]>([]);
  const redo = useRef<{ book: Book; vid: string }[]>([]);
  const epoch = opts.epoch ?? 0;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- epoch is the reason to read AD again
  const calc = useMemo(() => new Calc(ver), [ver, epoch]);
  const vidRef = useRef(vid);
  vidRef.current = vid;

  const put = (b: Book) => { ref.current = b; setBook(b); };
  const say = (text: string) => setNote((n) => ({ text, n: (n?.n ?? 0) + 1 }));

  /** Every edit to the book: in place on the author's draft, else on a new version that becomes the default. */
  const change = (f: (v: Version) => Version) => {
    const b = ref.current;
    const r = edit(b, vidRef.current, who, f);
    undo.current.push({ book: b, vid: vidRef.current });
    if (undo.current.length > 120) undo.current.shift();
    redo.current = [];
    put(r.book);
    vidRef.current = r.vid;
    setVid(r.vid);
    if (r.forked) { say(`Nueva versión: ${r.forked}`); haptic.complete(); }
  };
  const back = (from: typeof undo, to: typeof undo) => {
    const s = from.current.pop();
    if (!s) return;
    to.current.push({ book: ref.current, vid: vidRef.current });
    put(s.book);
    vidRef.current = s.vid;
    setVid(s.vid);
    setEd(null);
    haptic.select();
  };

  const table = (id: string) => tableOf(ver, id);
  const setCells = (tid: string, cells: { r: number; c: number; raw?: string; patch?: Partial<Cell> }[]) =>
    change((v) =>
      setTable(v, tid, (t) => {
        const next = { ...t.cells };
        for (const x of cells) {
          const k = key(x.r, x.c);
          const was = next[k];
          const cell: Cell = { ...(was ?? { v: "" }), ...(x.raw !== undefined ? { v: x.raw } : {}), ...x.patch };
          // a number typed as 12% or ₡5 000 keeps the look it was typed in, where its column has none of its own
          if (x.raw !== undefined) {
            const inp = input(x.raw);
            if (inp.k === "n" && !cell.f && (inp.pct || inp.cur)) cell.f = inp.pct ? "pct" : inp.cur;
          }
          if (!cell.v && !cell.f && !cell.b && !cell.al && cell.dp === undefined) delete next[k];
          else next[k] = cell;
        }
        return { ...t, cells: next };
      }),
    );

  // ----- writing a cell -----
  const raw = (t: Table, r: number, c: number) => t.cells[key(r, c)]?.v ?? "";
  /** Starts writing the selected cell: `with` replaces what's there (a key typed), none keeps it to change. */
  const begin = (withText?: string, mode?: Mode, at: Sel | null = sel, fresh = false) => {
    if (!at) return;
    const t = table(at.t);
    const text = withText ?? raw(t, at.r, at.c);
    setSel({ ...at, r2: at.r, c2: at.c });
    const next: Ed = { t: at.t, r: at.r, c: at.c, text, mode: mode ?? modeFor(t, at.r, at.c, text), fresh: fresh && withText === undefined };
    edRef.current = next;
    setEd(next);
  };

  const type = (text: string) => {
    const e = edRef.current;
    if (!e) return;
    const next: Ed = { ...e, text, fresh: false, mode: text.startsWith("=") ? "formula" : e.mode === "formula" ? modeFor(table(e.t), e.r, e.c, text) : e.mode };
    edRef.current = next; // keys come faster than renders: the next one reads this
    setEd(next);
  };
  /** Puts the cell's new text in, then moves on (down, right, or nowhere). Nothing changed: no version made. */
  const commit = (move: "down" | "right" | "up" | "left" | "stay" = "stay") => {
    const e = edRef.current;
    if (!e) return;
    setEd(null);
    edRef.current = null;
    const t = table(e.t);
    let text = e.text;
    if (text === "=") text = "";
    // in a cell that shows percentages, 10 is 10% (as Numbers takes it)
    if ((t.cells[key(e.r, e.c)]?.f ?? t.cols[e.c]?.f) === "pct") { const inp = input(text); if (inp.k === "n" && !inp.pct) text = text.trim() + "%"; }
    // a formula left open gets its brackets closed
    if (text.startsWith("=")) { const open = (text.match(/\(/g) || []).length - (text.match(/\)/g) || []).length; if (open > 0) text += ")".repeat(open); }
    if (text !== raw(t, e.r, e.c)) setCells(e.t, [{ r: e.r, c: e.c, raw: text }]);
    const [dr, dc] = move === "down" ? [1, 0] : move === "up" ? [-1, 0] : move === "right" ? [0, 1] : move === "left" ? [0, -1] : [0, 0];
    const r = Math.max(0, Math.min(t.rows - 1, e.r + dr)), c = Math.max(0, Math.min(t.cols.length - 1, e.c + dc));
    setSel({ t: e.t, r, c, r2: r, c2: c });
  };
  const cancel = () => { setEd(null); edRef.current = null; };
  /** A reference to (r, c) of table `tid` (to r2, c2: a range) put into the formula being written. */
  const point = (tid: string, r: number, c: number, r2 = r, c2 = c) => {
    const e = edRef.current;
    if (!e || e.mode !== "formula") return false;
    const how = wantsRef(e.text);
    if (!how) return false;
    const own = table(e.t), to = table(tid);
    const a = refText({ t: to.id !== own.id ? to.name : undefined, r: Math.min(r, r2), c: Math.min(c, c2) });
    const ref = r === r2 && c === c2 ? a : a + ":" + refText({ r: Math.max(r, r2), c: Math.max(c, c2) });
    const base = how === "swap" ? dropLast(e.text) : e.text;
    const next = { ...e, text: base + ref };
    edRef.current = next;
    setEd(next);
    haptic.select();
    return true;
  };

  // ----- the selection -----
  const clear = () => {
    if (!sel) return;
    const b = box(sel), t = table(sel.t);
    const cells = [];
    for (let r = b.r1; r <= b.r2; r++) for (let c = b.c1; c <= b.c2; c++) if (t.cells[key(r, c)]?.v) cells.push({ r, c, raw: "" });
    if (cells.length) setCells(sel.t, cells);
  };
  const format = (patch: Partial<Cell>) => {
    if (!sel) return;
    const b = box(sel);
    const cells = [];
    for (let r = b.r1; r <= b.r2; r++) for (let c = b.c1; c <= b.c2; c++) cells.push({ r, c, patch });
    setCells(sel.t, cells);
    haptic.select();
  };
  /** The selection's format, the same for all of it or undefined. */
  const fmtNow = (): Fmt | undefined => {
    if (!sel) return undefined;
    const t = table(sel.t), b = box(sel);
    let f: Fmt | undefined;
    for (let r = b.r1; r <= b.r2; r++) for (let c = b.c1; c <= b.c2; c++) {
      const x = t.cells[key(r, c)]?.f ?? t.cols[c]?.f ?? "auto";
      if (f && f !== x) return undefined;
      f = x;
    }
    return f;
  };
  const copy = (cut = false): string => {
    if (!sel) return "";
    const t = table(sel.t), b = box(sel);
    const cells: (Cell | undefined)[][] = [];
    const lines: string[] = [];
    for (let r = b.r1; r <= b.r2; r++) {
      const row: (Cell | undefined)[] = [];
      const txt: string[] = [];
      for (let c = b.c1; c <= b.c2; c++) {
        row.push(t.cells[key(r, c)]);
        const v = calc.value(t.id, r, c);
        txt.push(v === null ? "" : typeof v === "object" ? v.err : String(v));
      }
      cells.push(row);
      lines.push(txt.join("\t"));
    }
    const text = lines.join("\n");
    clip = { text, cells, r: b.r1, c: b.c1 };
    if (cut) clear();
    return text;
  };
  /** A paste at the selection: our own cells with their formulas moved, anything else as typed text. */
  const paste = (text: string) => {
    if (!sel) return;
    const t = table(sel.t), b = box(sel);
    const mine = clip && clip.text.replace(/\r/g, "") === text.replace(/\r/g, "").replace(/\n$/, "") ? clip : null;
    const grid: { raw: string; cell?: Cell }[][] = mine
      ? mine.cells.map((row) => row.map((cell) => ({ raw: cell?.v ?? "", cell })))
      : text.replace(/\r/g, "").replace(/\n$/, "").split("\n").map((l) => l.split("\t").map((raw) => ({ raw })));
    const out: { r: number; c: number; raw: string; patch?: Partial<Cell> }[] = [];
    grid.forEach((row, i) => row.forEach((x, j) => {
      const r = b.r1 + i, c = b.c1 + j;
      if (r >= t.rows || c >= t.cols.length) return;
      const src = mine && x.raw.startsWith("=") ? "=" + shift(x.raw.slice(1), r - (mine.r + i), c - (mine.c + j)) : x.raw;
      out.push({ r, c, raw: src, patch: x.cell ? { f: x.cell.f, b: x.cell.b, al: x.cell.al, dp: x.cell.dp } : undefined });
    }));
    if (out.length) setCells(t.id, out);
    setSel({ ...sel, r: b.r1, c: b.c1, r2: Math.min(t.rows - 1, b.r1 + grid.length - 1), c2: Math.min(t.cols.length - 1, b.c1 + (grid[0]?.length ?? 1) - 1) });
  };
  /** The selection's first row (or column) carried down (or across) the rest of it, formulas moving as they go. */
  const fill = (to: Sel) => {
    if (!sel) return;
    const t = table(sel.t), from = box(sel), all = box(to);
    const out: { r: number; c: number; raw: string; patch?: Partial<Cell> }[] = [];
    const down = all.r2 > from.r2 || all.r1 < from.r1;
    for (let r = all.r1; r <= all.r2; r++) for (let c = all.c1; c <= all.c2; c++) {
      if (r >= from.r1 && r <= from.r2 && c >= from.c1 && c <= from.c2) continue;
      const sr = down ? from.r1 + (((r - from.r1) % (from.r2 - from.r1 + 1)) + (from.r2 - from.r1 + 1)) % (from.r2 - from.r1 + 1) : r;
      const sc = down ? c : from.c1 + (((c - from.c1) % (from.c2 - from.c1 + 1)) + (from.c2 - from.c1 + 1)) % (from.c2 - from.c1 + 1);
      const src = t.cells[key(sr, sc)];
      const v = src?.v ?? "";
      out.push({ r, c, raw: v.startsWith("=") ? "=" + shift(v.slice(1), r - sr, c - sc) : v, patch: src ? { f: src.f, b: src.b, al: src.al, dp: src.dp } : undefined });
    }
    if (out.length) setCells(t.id, out);
    setSel(to);
    haptic.complete();
  };

  // ----- the table's shape -----
  const rows = (where: "above" | "below" | "remove") => {
    if (!sel) return;
    const t = table(sel.t), b = box(sel);
    if (where === "remove") {
      const r1 = Math.max(b.r1, t.hr), r2 = Math.min(b.r2, t.rows - t.fr - 1);
      if (r2 < r1 || t.rows - t.hr - t.fr - (r2 - r1 + 1) < 1) return;
      change((v) => insertRows(v, t.id, r1, -(r2 - r1 + 1)));
      const r = Math.min(r1, t.rows - (r2 - r1 + 1) - 1);
      setSel({ t: t.id, r, c: b.c1, r2: r, c2: b.c1 });
      return;
    }
    // never above the header or below the footer: a new row is always a body row
    const at = where === "above" ? Math.max(b.r1, t.hr) : Math.min(b.r2 + 1, t.rows - t.fr);
    change((v) => insertRows(v, t.id, at));
    setSel({ t: t.id, r: at, c: b.c1, r2: at, c2: b.c1 });
    haptic.select();
  };
  const cols = (where: "left" | "right" | "remove") => {
    if (!sel) return;
    const t = table(sel.t), b = box(sel);
    if (where === "remove") {
      if (t.cols.length - (b.c2 - b.c1 + 1) < 1) return;
      change((v) => insertCols(v, t.id, b.c1, -(b.c2 - b.c1 + 1)));
      const c = Math.min(b.c1, t.cols.length - (b.c2 - b.c1 + 1) - 1);
      setSel({ t: t.id, r: b.r1, c, r2: b.r1, c2: c });
      return;
    }
    const at = where === "left" ? b.c1 : b.c2 + 1;
    change((v) => insertCols(v, t.id, at));
    setSel({ t: t.id, r: b.r1, c: at, r2: b.r1, c2: at });
    haptic.select();
  };
  /** A body row added at the table's foot, its formulas carried down from the row above (as Numbers does). */
  const addRow = (tid: string) => {
    const t = table(tid);
    const at = t.rows - t.fr, above = at - 1;
    change((v) => {
      let x = insertRows(v, tid, at);
      if (above >= t.hr) x = setTable(x, tid, (tt) => {
        const cells = { ...tt.cells };
        for (let c = 0; c < tt.cols.length; c++) {
          const src = tt.cells[key(above, c)];
          if (src?.v.startsWith("=")) cells[key(at, c)] = { ...src, v: "=" + shift(src.v.slice(1), 1, 0) };
        }
        return { ...tt, cells };
      });
      return x;
    });
    setSel({ t: tid, r: at, c: 0, r2: at, c2: 0 });
    haptic.select();
  };
  const sort = (dir: 1 | -1) => { if (sel) { change((v) => sortBody(v, sel.t, sel.c, dir)); haptic.select(); } };
  const group = (on: boolean) => { if (sel) { change((v) => (on ? groupBody(v, sel.t, sel.c) : setTable(v, sel.t, (t) => ({ ...t, cat: undefined })))); haptic.select(); } };
  const tableProps = (tid: string, patch: Partial<Table>) => {
    if (patch.name !== undefined) {
      const name = patch.name.trim();
      if (!name || ver.pages.some((p) => p.tables.some((t) => t.id !== tid && t.name.toLowerCase() === name.toLowerCase()))) return;
      change((v) => renameTable(v, tid, name));
      return;
    }
    change((v) => setTable(v, tid, (t) => ({ ...t, ...patch })));
  };

  // ----- versions -----
  const showVersion = (id: string) => { const b = seal(ref.current); if (b !== ref.current) put(b); vidRef.current = id; setVid(id); setEd(null); setSel(null); };
  const archive = (id: string) => { const b = archiveV(ref.current, id, who); put(b); if (vidRef.current === id) { vidRef.current = b.current; setVid(b.current); } haptic.select(); };
  const merge = (keep: string) => { put(mergeV(ref.current, keep, who)); vidRef.current = keep; setVid(keep); haptic.complete(); };
  const lock = (id: string, on: boolean) => { put(lockV(ref.current, id, on, who)); haptic.select(); };
  const leave = () => { const b = seal(ref.current); if (b !== ref.current) put(b); };

  return {
    book, ver, vid, page, pg, setPg: (i: number) => { setPg(i); setSel(null); setEd(null); }, tables, calc, table,
    sel, setSel, ed, setEd, edRef, begin, type, commit, cancel, point, note, say,
    clear, format, fmtNow, copy, paste, fill, rows, cols, addRow, sort, group, tableProps, change, setCells,
    undo: () => back(undo, redo), redo: () => back(redo, undo), canUndo: () => undo.current.length > 0, canRedo: () => redo.current.length > 0,
    showVersion, archive, merge, lock, leave,
  };
}
export type BookState = ReturnType<typeof useBook>;

/** AD figures a locked version holds at another value than AD has today. */
export function driftOf(st: BookState): Set<string> {
  const out = new Set<string>();
  const held = st.ver.locked?.vals;
  if (!held) return out;
  for (const [k, v] of Object.entries(held)) { const now = adValue(k); if (typeof now === "number" && Math.abs(now - v) > 0.5) out.add(k); }
  return out;
}
