"use client";
// A table on the sheet: its cells in rows (header rows and the header column stay in sight as it scrolls), the
// selection, the references of the formula being written in their colours, the cell being written (desktop: in
// place; phone: in the bar above the keypad). One listener per table reads which cell a pointer is on from the
// table's geometry, so a table of a thousand rows holds no thousand handlers, and only the rows near the screen
// are mounted.
import { memo, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { haptic } from "@/lib/histok/haptic";
import { adKeysIn, adLabel, fmtOf, key, setTable, show, type Calc, type Table } from "@/lib/cal35/sheet/book";
import { colName, isErr, refsIn, type Val } from "@/lib/cal35/sheet/formula";
import { box, type BookState, type Sel } from "./state";

export type Form = "desk" | "phone";
export const RH: Record<Form, number> = { desk: 30, phone: 40 };
const REF_TONES = 5; // --ref1 … --ref5 in the stylesheet

/** Where each row starts, with the categories' group rows counted in, and those group rows themselves. */
export function layout(t: Table, calc: Calc, rh: number) {
  const tops: number[] = [];
  const groups: { y: number; label: string; r1: number; r2: number }[] = [];
  let y = 0;
  let last: string | undefined;
  for (let r = 0; r < t.rows; r++) {
    const body = r >= t.hr && r < t.rows - t.fr;
    if (t.cat !== undefined && body) {
      const g = String(calc.value(t.id, r, t.cat) ?? "");
      if (g !== last) { groups.push({ y, label: g || "Sin categoría", r1: r, r2: r }); y += rh; last = g; }
      else groups[groups.length - 1].r2 = r;
    }
    tops.push(y);
    y += rh;
  }
  const xs: number[] = [];
  let x = 0;
  for (const c of t.cols) { xs.push(x); x += c.w; }
  return { tops, groups, h: y, xs, w: x };
}
/** The cell's value as it shows: formatted, an error in its own colour, AD's figures marked. */
function cellFace(t: Table, calc: Calc, r: number, c: number) {
  const cell = t.cells[key(r, c)];
  const v: Val = calc.value(t.id, r, c);
  const f = fmtOf(t, r, c);
  const text = show(v, f, cell?.dp);
  const num = typeof v === "number";
  const ad = !!cell?.v && adKeysIn(cell.v).length > 0;
  // bold, italic, underline, struck, wrapped, and the fill and text tones: classes, the colours are the sheet's tokens
  const look = `${cell?.b ? " b" : ""}${cell?.i ? " i" : ""}${cell?.u ? " u" : ""}${cell?.s ? " s" : ""}${cell?.wrap ? " wrap" : ""}${cell?.fill ? ` fill-${cell.fill}` : ""}${cell?.ink ? ` ink-${cell.ink}` : ""}`;
  return { text, num, err: isErr(v), ad, look, al: cell?.al };
}

type RowProps = { t: Table; calc: Calc; r: number; rh: number; kind: "head" | "body" | "foot"; stripe: boolean; held: boolean; drift: Set<string> };
const Row = memo(function Row({ t, calc, r, rh, kind, stripe, held, drift }: RowProps) {
  return (
    <div className={`sh-row ${kind}${stripe ? " stripe" : ""}`} style={{ height: rh }} data-r={r}>
      {t.cols.map((col, c) => {
        const face = cellFace(t, calc, r, c);
        const hc = c < t.hc;
        const moved = face.ad && held && adKeysIn(t.cells[key(r, c)]?.v ?? "").some((k) => drift.has(k));
        return (
          <div
            key={c}
            className={`sh-cell${hc ? " hc" : ""}${face.num ? " num" : ""}${face.err ? " err" : ""}${face.look}${face.al ? ` al-${face.al}` : ""}${c === t.hc - 1 ? " hc-end" : ""}`}
            style={{ width: col.w }}
          >
            <span>{face.text}</span>
            {face.ad && <i className={`sh-ad${moved ? " moved" : held ? " held" : ""}`} />}
          </div>
        );
      })}
    </div>
  );
});

/** A category's row (Numbers' categories): its name, how many rows, and the sum of each column of amounts. */
function GroupRow({ t, calc, g, rh }: { t: Table; calc: Calc; g: { label: string; r1: number; r2: number }; rh: number }) {
  return (
    <div className="sh-row group" style={{ height: rh }}>
      {t.cols.map((col, c) => {
        const f = col.f ?? "auto";
        let text = "";
        if (c === 0) text = g.label;
        else if (c < t.hc) text = "";
        else if (f === "crc" || f === "usd" || f === "num") {
          let sum = 0, any = false;
          for (let r = g.r1; r <= g.r2; r++) { const v = calc.value(t.id, r, c); if (typeof v === "number") { sum += v; any = true; } }
          if (any) text = show(sum, f, col.dp);
        }
        return (
          <div key={c} className={`sh-cell${c < t.hc ? " hc" : ""}${c === t.hc - 1 ? " hc-end" : ""}${c > 0 && text ? " num" : ""}`} style={{ width: col.w }}>
            <span>{text}</span>
            {c === 0 && <b>{g.r2 - g.r1 + 1}</b>}
          </div>
        );
      })}
    </div>
  );
}

export type GridProps = {
  st: BookState;
  t: Table;
  form: Form;
  /** the table's own scroller (streamlined views): header and footer stick to it, rows are windowed against it */
  scroller?: React.RefObject<HTMLDivElement | null>;
  tabs?: boolean; // column letters and row numbers when it's the selected table (desktop, full)
  name?: boolean; // its name above it
  fillKnob?: boolean;
  onEditorKeys?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  editorIn?: "cell" | "bar"; // desktop writes in the cell; the phone in the bar above the keypad
  style?: React.CSSProperties;
  head?: ReactNode; // what sits on the table's name row (desktop: a handle to move it)
  onNameDown?: (e: React.PointerEvent) => void;
  drift: Set<string>;
  /** the footer row holds to the scroller's foot (one table on its own) */
  stickFoot?: boolean;
  /** starts writing the selected cell (the phone raises its own keyboard here, inside the tap, for a text cell) */
  begin?: () => void;
};

export function Grid({ st, t, form, scroller, tabs, name, fillKnob, onEditorKeys, editorIn = "cell", style, head, onNameDown, drift, stickFoot, begin = () => st.begin() }: GridProps) {
  const rh = RH[form];
  const geo = useMemo(() => layout(t, st.calc, rh), [t, st.calc, rh]);
  const body = useRef<HTMLDivElement>(null);
  const active = st.sel?.t === t.id;
  const held = !!st.ver.locked;

  // ----- rows near the screen only (in bands, so a scroll re-renders once per band, not every frame) -----
  const [win, setWin] = useState({ a: 0, b: 80 });
  useLayoutEffect(() => {
    const sc = scroller?.current;
    if (!sc || t.rows < 60) return;
    const band = 12;
    const on = () => {
      const y = sc.scrollTop - (body.current?.offsetTop ?? 0);
      const a = Math.max(0, Math.floor(y / rh / band) * band - band);
      const b = a + Math.ceil(sc.clientHeight / rh) + band * 3;
      setWin((w) => (w.a === a && w.b === b ? w : { a, b }));
    };
    on();
    sc.addEventListener("scroll", on, { passive: true });
    return () => sc.removeEventListener("scroll", on);
  }, [scroller, t.rows, rh]);
  const shown = (r: number) => r < t.hr || r >= t.rows - t.fr || t.rows < 60 || (r >= win.a && r <= win.b);

  // ----- pointer: which cell is under it, as the screen shows it (the header row and column hold while the rest
  // slides under them, so the geometry alone would name the cell beneath) -----
  const at = (e: { clientX: number; clientY: number }) => {
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
    const cell = el?.closest<HTMLElement>(".sh-cell");
    const row = cell?.parentElement;
    if (!cell || !row?.dataset.r || !body.current?.contains(row)) return null;
    return { r: +row.dataset.r, c: [...row.children].indexOf(cell) };
  };
  const drag = useRef<{ id: number; r: number; c: number; formula: boolean; fill?: boolean; moved: boolean } | null>(null);
  const [fillTo, setFillTo] = useState<Sel | null>(null);

  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return; // a finger picks on the click (a touch that stops a scroll picks nothing)
    const p = at(e);
    if (!p) return;
    e.preventDefault();
    const ed = st.edRef.current;
    if (ed && ed.mode === "formula" && st.point(t.id, p.r, p.c)) {
      drag.current = { id: e.pointerId, ...p, formula: true, moved: false };
      body.current!.setPointerCapture(e.pointerId);
      return;
    }
    if (ed) st.commit("stay");
    if (e.shiftKey && st.sel && st.sel.t === t.id) st.setSel({ ...st.sel, r2: p.r, c2: p.c });
    else st.setSel({ t: t.id, r: p.r, c: p.c, r2: p.r, c2: p.c });
    drag.current = { id: e.pointerId, ...p, formula: false, moved: false };
    body.current!.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const p = at(e);
    if (!p) return;
    if (d.fill) {
      const s = st.sel!, b = box(s);
      // a fill runs one way: down/up or across, whichever the pointer went further
      const dr = p.r > b.r2 ? p.r - b.r2 : p.r < b.r1 ? p.r - b.r1 : 0, dc = p.c > b.c2 ? p.c - b.c2 : p.c < b.c1 ? p.c - b.c1 : 0;
      const body0 = t.hr, foot = t.rows - t.fr - 1;
      if (Math.abs(dr) >= Math.abs(dc)) setFillTo({ ...s, r: dr < 0 ? Math.max(body0, b.r1 + dr) : b.r1, c: b.c1, r2: dr > 0 ? Math.min(foot, b.r2 + dr) : b.r2, c2: b.c2 });
      else setFillTo({ ...s, r: b.r1, c: dc < 0 ? Math.max(0, b.c1 + dc) : b.c1, r2: b.r2, c2: dc > 0 ? b.c2 + dc : b.c2 });
      return;
    }
    if (p.r === d.r && p.c === d.c && !d.moved) return;
    d.moved = true;
    if (d.formula) st.point(t.id, d.r, d.c, p.r, p.c);
    else if (st.sel) st.setSel({ ...st.sel, r2: p.r, c2: p.c });
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.fill && fillTo) st.fill(fillTo);
    setFillTo(null);
  };
  const onDouble = (e: React.MouseEvent) => {
    const p = at(e);
    if (!p || st.edRef.current) return;
    st.begin(undefined, undefined, { t: t.id, r: p.r, c: p.c, r2: p.r, c2: p.c });
  };
  // a finger: a tap picks a cell; a tap on the picked one writes in it; while a formula is written, a tap is a reference
  const lastTouch = useRef(false);
  const onClick = (e: React.MouseEvent) => {
    if (!lastTouch.current) return;
    const p = at(e);
    if (!p) return;
    const ed = st.edRef.current;
    if (ed && ed.mode === "formula" && st.point(t.id, p.r, p.c)) return;
    if (ed) st.commit("stay");
    const s = st.sel;
    if (!ed && s && s.t === t.id && s.r === p.r && s.c === p.c && s.r2 === p.r && s.c2 === p.c) { begin(); return; }
    st.setSel({ t: t.id, r: p.r, c: p.c, r2: p.r, c2: p.c });
    haptic.select();
  };

  // ----- the knob: a fill (desktop) or the selection's reach (phone) -----
  const knob = useRef<{ id: number; r0: number; c0: number } | null>(null);
  const knobDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!st.sel) return;
    if (form === "desk") {
      drag.current = { id: e.pointerId, r: st.sel.r2, c: st.sel.c2, formula: false, fill: true, moved: false };
      body.current!.setPointerCapture(e.pointerId);
      return;
    }
    knob.current = { id: e.pointerId, r0: st.sel.r2, c0: st.sel.c2 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    haptic.drag();
  };
  const knobMove = (e: React.PointerEvent) => {
    if (!knob.current || knob.current.id !== e.pointerId || !st.sel) return;
    const p = at(e);
    if (!p) return;
    const ed = st.edRef.current;
    if (ed?.mode === "formula") {
      const anchor = refsIn(ed.text.slice(1)).at(-1)?.a;
      if (anchor) st.point(t.id, anchor.r, anchor.c, p.r, p.c);
      return;
    }
    if (p.r !== st.sel.r2 || p.c !== st.sel.c2) { st.setSel({ ...st.sel, r2: p.r, c2: p.c }); haptic.select(); }
  };
  const knobUp = () => { knob.current = null; };

  // ----- overlays -----
  const rect = (r1: number, c1: number, r2: number, c2: number) => ({ left: geo.xs[c1], top: geo.tops[r1], width: geo.xs[c2] + t.cols[c2].w - geo.xs[c1], height: geo.tops[r2] + rh - geo.tops[r1] });
  const s = active && st.sel ? box(st.sel) : null;
  const ed = st.ed && st.ed.t === t.id ? st.ed : null;
  const refs = st.ed?.mode === "formula" ? refsIn(st.ed.text.slice(1)) : [];
  const own = st.table(st.ed?.t ?? t.id);
  const mine = refs.map((x, i) => ({ ...x, tone: (i % REF_TONES) + 1 })).filter((x) => (x.a.t ? x.a.t.toLowerCase() === t.name.toLowerCase() : own.id === t.id));
  const lastRef = mine.at(-1);

  // rows in flow (so the header row and column can stick), the rows out of reach stood in for by one spacer each run
  const rowsOut: ReactNode[] = [];
  let yAt = 0;
  const gap = (y: number, k: string) => { if (y > yAt) rowsOut.push(<div key={k} className="sh-gap" style={{ height: y - yAt }} />); yAt = y; };
  for (let r = 0; r < t.rows; r++) {
    const g = geo.groups.find((x) => x.r1 === r);
    if (g && shown(r)) {
      gap(g.y, `gg${r}`);
      rowsOut.push(<GroupRow key={`g${r}`} t={t} calc={st.calc} g={g} rh={rh} />);
      yAt += rh;
    }
    if (!shown(r)) continue;
    gap(geo.tops[r], `gap${r}`);
    const kind = r < t.hr ? "head" : r >= t.rows - t.fr ? "foot" : "body";
    rowsOut.push(<Row key={r} t={t} calc={st.calc} r={r} rh={rh} kind={kind} stripe={!!t.stripes && kind === "body" && (r - t.hr) % 2 === 1} held={held} drift={drift} />);
    yAt += rh;
  }
  gap(geo.h, "end");

  return (
    <div className={`sh-table ${form}${active ? " on" : ""}${stickFoot ? " stick" : ""}${tabs ? " tabs" : ""}`} style={style} data-table={t.id}>
      {name && t.named !== false && (
        <div className="sh-tname" onPointerDown={onNameDown}>
          <span>{t.name}</span>
          {head}
        </div>
      )}
      <div
        ref={body}
        className="sh-body"
        style={{ width: geo.w, minHeight: geo.h }}
        onPointerDown={(e) => { lastTouch.current = e.pointerType !== "mouse"; onDown(e); }}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onClick={onClick}
        onDoubleClick={onDouble}
      >
        {rowsOut}
        {tabs && active && (
          <>
            <div className="sh-letters" style={{ width: geo.w }}>
              {t.cols.map((c, i) => (
                <ColTab key={i} i={i} w={c.w} on={!!s && i >= s.c1 && i <= s.c2} pick={(shiftKey) => st.setSel(shiftKey && st.sel ? { ...st.sel, r: 0, r2: t.rows - 1, c2: i } : { t: t.id, r: 0, c: i, r2: t.rows - 1, c2: i })} resize={(w) => st.change((v) => setTable(v, t.id, (x) => ({ ...x, cols: x.cols.map((cc, j) => (j === i ? { ...cc, w } : cc)) })))} />
              ))}
            </div>
            <div className="sh-numbers" style={{ height: geo.h }}>
              {geo.tops.map((y, r) => (
                <button key={r} style={{ top: y, height: rh }} className={s && r >= s.r1 && r <= s.r2 ? "on" : ""} onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); st.setSel(e.shiftKey && st.sel ? { ...st.sel, c: 0, c2: t.cols.length - 1, r2: r } : { t: t.id, r, c: 0, r2: r, c2: t.cols.length - 1 }); }}>
                  {r + 1}
                </button>
              ))}
            </div>
          </>
        )}
        {mine.map((x, i) => {
          const b = x.b ?? x.a;
          const r1 = Math.min(x.a.r, b.r), r2 = Math.max(x.a.r, b.r), c1 = Math.min(x.a.c, b.c), c2 = Math.max(x.a.c, b.c);
          if (r2 >= t.rows || c2 >= t.cols.length) return null;
          return <div key={`ref${i}`} className={`sh-ref t${x.tone}`} style={rect(r1, c1, r2, c2)} />;
        })}
        {s && !ed && <div className={`sh-sel${s.r1 !== s.r2 || s.c1 !== s.c2 ? " range" : ""}${s.r1 < t.hr || s.c1 < t.hc ? " top" : ""}`} style={rect(s.r1, s.c1, s.r2, s.c2)} />}
        {fillTo && <div className="sh-fillto" style={rect(box(fillTo).r1, box(fillTo).c1, box(fillTo).r2, box(fillTo).c2)} />}
        {s && !ed && fillKnob && form === "desk" && (
          <i className="sh-fill" style={{ left: geo.xs[s.c2] + t.cols[s.c2].w, top: geo.tops[s.r2] + rh }} onPointerDown={knobDown} />
        )}
        {form === "phone" && s && !st.ed && (
          <i className="sh-knob" style={{ left: geo.xs[s.c2] + t.cols[s.c2].w, top: geo.tops[s.r2] + rh }} onPointerDown={knobDown} onPointerMove={knobMove} onPointerUp={knobUp} onPointerCancel={knobUp} />
        )}
        {form === "phone" && lastRef && st.ed && (() => {
          const b = lastRef.b ?? lastRef.a;
          return <i className={`sh-knob t${lastRef.tone}`} style={{ left: geo.xs[Math.max(lastRef.a.c, b.c)] + t.cols[Math.max(lastRef.a.c, b.c)].w, top: geo.tops[Math.max(lastRef.a.r, b.r)] + rh }} onPointerDown={knobDown} onPointerMove={knobMove} onPointerUp={knobUp} onPointerCancel={knobUp} />;
        })()}
        {ed && editorIn === "cell" && <CellEditor st={st} t={t} rect={rect(ed.r, ed.c, ed.r, ed.c)} onKeys={onEditorKeys} />}
        {ed && editorIn === "bar" && (
          // the phone writes in the bar above the keypad; the cell shows the same text as it goes
          <div className={`sh-sel editing${ed.mode === "num" ? " num" : ""}`} style={rect(ed.r, ed.c, ed.r, ed.c)}><span><FormulaText text={ed.text} /></span></div>
        )}
      </div>
    </div>
  );
}

/** A column's letter: a click picks the column, its right edge resizes it (the width goes in once, on release). */
function ColTab({ i, w, on, pick, resize }: { i: number; w: number; on: boolean; pick: (shift: boolean) => void; resize: (w: number) => void }) {
  const [live, setLive] = useState<number | null>(null);
  const g = useRef<{ x: number; w: number } | null>(null);
  return (
    <div className={`sh-letter${on ? " on" : ""}`} style={{ width: live ?? w }} onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); pick(e.shiftKey); }}>
      {colName(i)}
      <i
        className="sh-resize"
        onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); g.current = { x: e.clientX, w }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { if (g.current) setLive(Math.max(48, Math.round(g.current.w + e.clientX - g.current.x))); }}
        onPointerUp={() => { if (g.current && live !== null && live !== w) resize(live); g.current = null; setLive(null); }}
      />
    </div>
  );
}

/** The formula as text with its references in their colours, for the bar and for the desktop editor's mirror. */
export function FormulaText({ text, caret, raw }: { text: string; caret?: boolean; raw?: boolean }) {
  if (!text.startsWith("=")) return <>{text}{caret && <i className="sh-caret" />}</>;
  const body = text.slice(1);
  const refs = refsIn(body);
  const out: ReactNode[] = ["="];
  let pos = 0;
  refs.forEach((x, i) => {
    if (x.at > pos) out.push(<Plain key={`p${i}`} s={body.slice(pos, x.at)} raw={raw} />);
    out.push(<span key={`r${i}`} className={`sh-tok t${(i % REF_TONES) + 1}`}>{body.slice(x.at, x.at + x.len)}</span>);
    pos = x.at + x.len;
  });
  if (pos < body.length) out.push(<Plain key="end" s={body.slice(pos)} raw={raw} />);
  return <>{out}{caret && <i className="sh-caret" />}</>;
}
/** Plain formula text, with AD("…") shown as the chip it is. */
function Plain({ s, raw }: { s: string; raw?: boolean }) {
  if (raw) return <>{s}</>; // the desktop editor's mirror: the input's own characters, only coloured
  const parts = s.split(/(AD\(\s*"[^"]*"\s*\))/i);
  return <>{parts.map((p, i) => (i % 2 ? <span key={i} className="sh-tok ad">{adShort(p.match(/"([^"]*)"/)?.[1] ?? "")}</span> : signs(p)))}</>;
}
const adShort = (k: string) => `AD · ${adLabel(k)}`;
/** The operations as the keypad shows them (× ÷ −), outside quoted text. */
const signs = (s: string) => s.split(/("[^"]*")/).map((x, i) => (i % 2 ? x : x.replace(/\*/g, "×").replace(/\//g, "÷").replace(/-/g, "−"))).join("");

/** Desktop: the cell being written, in place. The text is a native input (no zoom on a desktop); behind it a mirror
 *  draws the same text with its references coloured, so the input's own text is transparent and only its caret shows. */
function CellEditor({ st, t, rect, onKeys }: { st: BookState; t: Table; rect: { left: number; top: number; width: number; height: number }; onKeys?: (e: React.KeyboardEvent<HTMLInputElement>) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(rect.width);
  const ed = st.ed!;
  useLayoutEffect(() => { const i = input.current; if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, [ed.r, ed.c, ed.t]);
  useLayoutEffect(() => { if (mirror.current) setW(Math.max(rect.width, mirror.current.scrollWidth + 20)); }, [ed.text, rect.width]);
  // a reference put in by a click lands at the end: the caret goes with it
  useLayoutEffect(() => { const i = input.current; if (i && document.activeElement !== i) i.focus(); if (i) i.setSelectionRange(i.value.length, i.value.length); }, [ed.text.length]);
  const num = ed.mode !== "text" && !ed.text.startsWith("=") && /^[\s\d.,₡$%−-]*$/.test(ed.text);
  return (
    <div className={`sh-editor${num ? " num" : ""}${ed.mode === "formula" ? " formula" : ""}`} style={{ left: rect.left, top: rect.top, minWidth: rect.width, width: w, height: rect.height }}>
      <div ref={mirror} className="sh-mirror" aria-hidden><FormulaText text={ed.text} raw /></div>
      <input
        ref={input}
        value={ed.text}
        spellCheck={false}
        autoComplete="off"
        aria-label={`Celda ${colName(ed.c)}${ed.r + 1} de ${t.name}`}
        onChange={(e) => st.type(e.target.value)}
        onKeyDown={onKeys}
        onPointerDown={(e) => e.stopPropagation()}
      />
    </div>
  );
}
