"use client";
/* eslint-disable react-hooks/refs -- the latest book, selection and edit are kept in refs for the handlers: keys come
   faster than renders, and each must read what the one before it wrote. */
// The sheet on the phone, inside Cal35's card: the tables, and at the card's foot, right on the keypad, the formula
// bar (Marcos, 19 Dec: "Fórmula bar lives above the numpad … formula or toolbars need to go with it. Clean. Be
// snappy."). It is part of the card, so it rides with the card's foot: down when the keys fold, up when they come
// back, and above the phone's own keyboard when a text cell is written (Cal35 folds the keys and lifts the card's
// foot by the keyboard's height on a spring, never a jump). Numbers and formulas come from the keypad: no keyboard.
import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { haptic } from "@/lib/histok/haptic";
import { input as parseInput, key, type Table } from "@/lib/cal35/sheet/book";
import { colName } from "@/lib/cal35/sheet/formula";
import { FormulaText, Grid, RH, layout } from "./Grid";
import { Instant } from "./Panels";
import { box, dropLast, modeFor, wantsRef, type BookState } from "./state";

/** Starts writing the selected cell; a text cell raises the phone's keyboard, inside the tap that asked for it. */
export function beginOnPhone(st: BookState, txt: RefObject<HTMLInputElement | null>) {
  const s = st.sel;
  if (!s) return;
  const t = st.table(s.t);
  const mode = modeFor(t, s.r, s.c);
  st.begin(undefined, mode, s, mode === "num"); // a number: the first key replaces it
  if (mode === "text") txt.current?.focus({ preventScroll: true });
}

export function HojaBody({ st, lite, drift, txt }: { st: BookState; lite: boolean; drift: Set<string>; txt: RefObject<HTMLInputElement | null> }) {
  const sc = useRef<HTMLDivElement>(null);
  const rh = RH.phone;
  // the cell picked or being written is always in sight: under the header row and right of the header column, above
  // the card's foot, as the card grows and shrinks with the keys and the keyboard
  const target = st.ed ? { t: st.ed.t, r: st.ed.r, c: st.ed.c } : st.sel ? { t: st.sel.t, r: st.sel.r2, c: st.sel.c2 } : null;
  const tk = target ? `${target.t}/${target.r}/${target.c}` : "";
  const reveal = useRef<() => void>(() => {});
  reveal.current = () => {
    const el = sc.current;
    if (!el || !target) return;
    const body = el.querySelector<HTMLElement>(`[data-table="${target.t}"] .sh-body`);
    if (!body) return;
    const t = st.table(target.t), g = layout(t, st.calc, rh);
    const b = body.getBoundingClientRect(), v = el.getBoundingClientRect();
    const top = b.top + g.tops[target.r], bottom = top + rh;
    const left = b.left + g.xs[target.c], right = left + t.cols[target.c].w;
    const headH = t.hr * rh, headW = g.xs[t.hc] ?? 0;
    const footH = lite ? t.fr * rh : 0;
    let dy = 0, dx = 0;
    if (bottom > v.bottom - footH - 8) dy = bottom - (v.bottom - footH - 8);
    else if (top < v.top + headH + 4 && target.r >= t.hr) dy = top - (v.top + headH + 4);
    if (right > v.right - 8) dx = right - (v.right - 8);
    else if (left < v.left + headW && target.c >= t.hc) dx = left - (v.left + headW);
    if (dy || dx) el.scrollBy({ top: dy, left: dx });
  };
  useLayoutEffect(() => { reveal.current(); }, [tk]);
  useLayoutEffect(() => {
    const el = sc.current;
    if (!el) return;
    const ro = new ResizeObserver(() => { if (st.edRef.current) reveal.current(); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [st.edRef]);
  const tables = st.tables;
  const main = tables.find((t) => t.main) ?? tables[0];
  return (
    <div ref={sc} className={`sh-scroll phone${lite ? " lite" : ""}`}>
      <div className="sh-page">
        {(lite ? [main] : tables).map((t: Table) => (
          <Grid key={t.id} st={st} t={t} form="phone" scroller={sc} name={!lite} editorIn="bar" drift={drift} begin={() => beginOnPhone(st, txt)} stickFoot={lite} />
        ))}
        {lite && (
          <button className="sh-addrow" onClick={() => st.addRow(main.id)}>+ Fila</button>
        )}
      </div>
    </div>
  );
}

/** The formula bar, at the card's foot. Writing: the cell's name, what is written (its references in their colours,
 *  a caret at the end), the functions and ✓. A range picked: what it adds up to. One cell: its name and what it
 *  holds. Nothing: the pages and the tools (the full sheet), or a hint (the streamlined one). */
export function FormulaBar({ st, lite, txt, openFx, openTools, onTyping, keys }: { st: BookState; lite: boolean; txt: RefObject<HTMLInputElement | null>; openFx: () => void; openTools: () => void; onTyping: (on: boolean) => void; keys?: ReactNode }) {
  const ed = st.ed, s = st.sel;
  const t = ed ? st.table(ed.t) : s ? st.table(s.t) : null;
  const name = ed ? `${colName(ed.c)}${ed.r + 1}` : s ? (() => { const b = box(s); return `${colName(b.c1)}${b.r1 + 1}${b.r2 !== b.r1 || b.c2 !== b.c1 ? `:${colName(b.c2)}${b.r2 + 1}` : ""}`; })() : "";
  const multi = !!s && !ed && (s.r !== s.r2 || s.c !== s.c2);
  const text = ed?.mode === "text";
  const stripRef = useRef<HTMLDivElement>(null);
  // what is written ends in sight: the strip follows the caret
  useLayoutEffect(() => { const el = stripRef.current; if (el) el.scrollLeft = el.scrollWidth; }, [ed?.text]);
  const raw = s && t ? t.cells[key(s.r, s.c)]?.v ?? "" : "";
  return (
    <div className={`sh-fbar${ed ? " editing" : ""}`}>
      {/* the text cell's field: always here, so a tap can raise the keyboard inside itself */}
      <input
        ref={txt}
        className={`sh-ftext${text ? " on" : ""}`}
        value={text ? ed!.text : ""}
        onChange={(e) => st.type(e.target.value)}
        onFocus={() => onTyping(true)}
        onBlur={() => { onTyping(false); if (st.edRef.current?.mode === "text") st.commit("stay"); }}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); st.commit("down"); txt.current?.blur(); } }}
        enterKeyHint="done"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-label={`Texto de ${name}`}
        tabIndex={text ? 0 : -1}
      />
      {ed ? (
        <>
          <span className="sh-fname">{name}</span>
          {!text && (
            <div ref={stripRef} className="sh-fline" onClick={() => haptic.select()}>
              {ed.fresh ? <><mark className="sh-fresh">{ed.text}</mark><i className="sh-caret" /></> : <FormulaText text={ed.text} caret />}
            </div>
          )}
          {text && <span className="sh-fspace" />}
          {ed.mode === "formula" && <button className="sh-fx" onClick={openFx} aria-label="Funciones">fx</button>}
          <button className="sh-ok" aria-label="Listo" onPointerDown={(e) => e.preventDefault()} onClick={() => { st.commit("stay"); txt.current?.blur(); haptic.complete(); }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" aria-hidden><path d="M5 12.5 10 17.5 19 7" /></svg>
          </button>
        </>
      ) : multi ? (
        <>
          <span className="sh-fname">{name}</span>
          <div className="sh-fline instant"><Instant st={st} /></div>
        </>
      ) : s && t ? (
        <>
          <span className="sh-fname">{name}</span>
          <button className="sh-fline peek" onClick={() => beginOnPhone(st, txt)}>
            {raw ? <FormulaText text={raw} /> : <i>{modeFor(t, s.r, s.c) === "text" ? "Tocá para escribir" : "Escribí con el teclado"}</i>}
          </button>
          {!lite && <button className="sh-tool" onClick={openTools} aria-label="Herramientas"><Sliders /></button>}
        </>
      ) : lite ? (
        <span className="sh-fhint">Tocá una celda. Las fórmulas, con el teclado.</span>
      ) : (
        <>
          <div className="sh-pages">
            {st.ver.pages.map((p, i) => (
              <button key={p.id} className={`cal-chip${i === st.pg ? " on" : ""}`} onClick={() => { st.setPg(i); haptic.select(); }}>{p.name}</button>
            ))}
          </div>
          <button className="sh-tool" onClick={openTools} aria-label="Herramientas"><Sliders /></button>
        </>
      )}
      {/* the keys folded away: the key that brings them back, at the bar's end */}
      {!ed && keys}
    </div>
  );
}

const Sliders = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" strokeLinejoin="miter" aria-hidden>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><rect x="13" y="4.5" width="4" height="5" /><rect x="7" y="14.5" width="4" height="5" />
  </svg>
);

const OPS: Record<string, string> = { "÷": "/", "×": "*", "−": "-", "+": "+", "^": "^" };

/** Cal35's keypad, when the sheet is open: digits write a number, operations a formula; = puts it in and moves
 *  down; ⌫ takes back a whole reference or function at once; ₡, $ and % set how the cells show. */
export function sheetKey(st: BookState, k: string, openAd: () => void): void {
  const ed = st.edRef.current;
  const s = st.sel;
  const text = ed?.text ?? "";
  const formula = ed?.mode === "formula";
  const write = (next: string) => (ed ? st.type(next) : st.begin(next));
  /** a formula from here on: a number being written becomes its first term */
  const asFormula = () => (formula ? text : ed && text ? "=" + text : "=");
  if (/^([0-9.]|000)$/.test(k)) {
    if (!ed && !s) return;
    if (k === "." && (text.match(/[\d.]*$/)?.[0] ?? "").includes(".")) return; // one point to a number
    if (!ed || ed.fresh) { st.begin(k === "." ? "0." : k === "000" ? "0" : k, undefined, s ?? undefined); return; }
    write(text + (k === "." && !/\d$/.test(text) ? "0." : k));
    return;
  }
  if (k in OPS) {
    if (!ed && !s) return;
    const base = asFormula();
    // an operation right after another takes its place
    const trimmed = /[+\-*/^×÷−]$/.test(base) && base.length > 1 ? base.slice(0, -1) : base;
    write(trimmed + (base === "=" && k !== "−" ? "" : OPS[k]));
    return;
  }
  if (k === "(" || k === ")") { if (s || ed) write(asFormula() + k); return; }
  if (k === "=") {
    if (ed) { st.commit("down"); haptic.complete(); return; }
    if (s) st.begin("=");
    return;
  }
  if (k === "⌫") {
    if (!ed) { st.clear(); return; }
    st.type(formula ? (text === "=" ? "" : dropLast(text)) : text.slice(0, -1));
    return;
  }
  if (k === "AC") { if (ed) st.cancel(); else st.setSel(null); return; }
  if (k === "±") {
    if (!ed) { if (s) st.begin("-"); return; }
    if (formula) { write(text + "-"); return; }
    st.type(text.startsWith("-") ? text.slice(1) : "-" + text);
    return;
  }
  if (k === "%") {
    if (ed) { write(text + "%"); return; }
    if (s) st.format({ f: st.fmtNow() === "pct" ? "auto" : "pct" });
    return;
  }
  if (k === "₡" || k === "$") {
    const f = k === "₡" ? "crc" : "usd";
    if (s) st.format({ f: st.fmtNow() === f ? "auto" : f });
    return;
  }
  const fn: Record<string, string> = { "√": "RAIZ(", "x²": "^2", "π": "PI", "1/x": "1/(", "⇄": 'AD("tc")' };
  if (k in fn) {
    if (!ed && !s) return;
    const base = asFormula();
    // a function goes where a value can; x² after a value
    if (k === "x²") { if (base !== "=") write(base + "^2"); return; }
    write(base + (wantsRef(base) === "swap" ? "*" : "") + fn[k]);
    return;
  }
  if (k === "search") { openAd(); return; }
}

/** AD's figure into the cell: in a formula where a value can go (taking a reference's place right after one), or as
 *  the cell's whole formula. */
export function putAd(st: BookState, adKey: string) {
  const ed = st.edRef.current;
  const ref = `AD("${adKey}")`;
  if (ed?.mode === "formula") {
    const how = wantsRef(ed.text);
    st.type(how === "swap" ? dropLast(ed.text) + ref : how === "add" ? ed.text + ref : ed.text + "+" + ref);
  } else if (ed && ed.text && parseInput(ed.text).k === "n") st.type("=" + ed.text + "*" + ref);
  else st.begin("=" + ref);
  haptic.select();
}
/** A function into the formula being written (or a new one). */
export function putFn(st: BookState, name: string) {
  const ed = st.edRef.current;
  if (ed?.mode === "formula") st.type(ed.text + (wantsRef(ed.text) === "swap" ? "*" : "") + name + "(");
  else st.begin("=" + name + "(");
  haptic.select();
}
