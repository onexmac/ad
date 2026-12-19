"use client";
/* eslint-disable react-hooks/refs -- the latest book, selection and edit are kept in refs for the handlers: keys come
   faster than renders, and each must read what the one before it wrote. */
// The sheet on a desktop (Marcos, 19 Dec: "an excel like app, more like apple numbers … a full blown version and a
// streamline version, both for desktop and for mobile"). Numbers' way: tables placed on a page, not one endless
// grid; a cell is written in place, a formula picks its references with a click or a drag; the pages at the foot
// with what the selection adds up to. Full: every table on the page, free to place (on the grid, never overlapping),
// the column letters and row numbers, the fill knob, the inspector. Streamlined: the presupuesto's own table and
// the few tools it needs.
import { useEffect, useMemo, useRef, useState } from "react";
import { animate, motion, useMotionValue } from "motion/react";
import { Vvt } from "@/components/vvv/Vvv";
import { haptic } from "@/lib/histok/haptic";
import { springs } from "@/lib/histok/springs";
import * as sys from "@/lib/cal35/system";
import { adKeysIn, adLabel, adValue, key, modelName, presupuesto, seal, show, type Book, type Table } from "@/lib/cal35/sheet/book";
import { colName } from "@/lib/cal35/sheet/formula";
import { FormulaText, Grid, RH, layout } from "./Grid";
import { AdPicker, FnList, Instant, Tools, Versions } from "./Panels";
import { putAd, putFn } from "./Phone";
import { box, driftOf, useBook, type BookState } from "./state";

const PAD = 56; // the page's margin around its tables
const NAME = 50; // a table's name above it, and the room its column letters take when it is picked
const GRID = 8;

export function Desk({ lite = false, lab = "desk", bench = true }: { lite?: boolean; lab?: string; bench?: boolean }) {
  const STORE = `cal35.hoja.${lab}`;
  const [book, setBook] = useState<Book>(() => {
    try { const b = JSON.parse(localStorage.getItem(STORE) || "null") as Book | null; if (b?.versions?.length) return seal(b); } catch {}
    return presupuesto("burgos");
  });
  // saved when the hand is still: one write after the edits stop, never one per key
  useEffect(() => {
    const t = window.setTimeout(() => { try { localStorage.setItem(STORE, JSON.stringify(book)); } catch {} }, 500);
    return () => clearTimeout(t);
  }, [book, STORE]);
  const [who, setWho] = useState("Marcos");
  const [epoch, setEpoch] = useState(0);
  const st = useBook(book, setBook, who, { onlyMain: lite, epoch });
  const drift = useMemo(() => driftOf(st), [st.ver, epoch]); // eslint-disable-line react-hooks/exhaustive-deps
  const [inspector, setInspector] = useState(!lite);
  const [pop, setPop] = useState<null | "versions" | "fx" | "ad">(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!st.note) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a note from the book shows for a moment
    setToast(st.note.text);
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [st.note]);
  const say = (s: string) => { setToast(s); window.setTimeout(() => setToast((x) => (x === s ? null : x)), 2600); };

  // ----- the keyboard, when no cell is being written -----
  const stRef = useRef(st);
  stRef.current = st;
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const st = stRef.current;
      if ((e.target as HTMLElement)?.closest?.("input, textarea")) return;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) st.redo(); else st.undo(); return; }
      if (mod && e.key.toLowerCase() === "y") { e.preventDefault(); st.redo(); return; }
      const s = st.sel;
      if (!s) return;
      if (mod && e.key.toLowerCase() === "b") { e.preventDefault(); st.format({ b: !st.table(s.t).cells[key(s.r, s.c)]?.b }); return; }
      if (mod || e.altKey) return;
      const t = st.table(s.t);
      const mv: Record<string, [number, number]> = { ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowRight: [0, 1], ArrowLeft: [0, -1], Tab: [0, e.shiftKey ? -1 : 1] };
      if (e.key in mv) {
        e.preventDefault();
        const [dr, dc] = mv[e.key];
        const clampR = (r: number) => Math.max(0, Math.min(t.rows - 1, r)), clampC = (c: number) => Math.max(0, Math.min(t.cols.length - 1, c));
        if (e.shiftKey && e.key !== "Tab") st.setSel({ ...s, r2: clampR(s.r2 + dr), c2: clampC(s.c2 + dc) });
        else { const r = clampR(s.r + dr), c = clampC(s.c + dc); st.setSel({ t: s.t, r, c, r2: r, c2: c }); }
        return;
      }
      if (e.key === "Enter" || e.key === "F2") { e.preventDefault(); st.begin(); return; }
      if (e.key === "Backspace" || e.key === "Delete") { e.preventDefault(); st.clear(); return; }
      if (e.key === "Escape") { st.setSel(null); return; }
      if (e.key.length === 1) { e.preventDefault(); st.begin(e.key); }
    };
    const copy = (e: ClipboardEvent) => {
      const st = stRef.current;
      if (st.edRef.current || !st.sel || (e.target as HTMLElement)?.closest?.("input")) return;
      e.preventDefault();
      e.clipboardData?.setData("text/plain", st.copy(e.type === "cut"));
    };
    const paste = (e: ClipboardEvent) => {
      const st = stRef.current;
      if (st.edRef.current || !st.sel || (e.target as HTMLElement)?.closest?.("input")) return;
      e.preventDefault();
      st.paste(e.clipboardData?.getData("text/plain") ?? "");
    };
    document.addEventListener("keydown", down);
    document.addEventListener("copy", copy);
    document.addEventListener("cut", copy);
    document.addEventListener("paste", paste);
    return () => { document.removeEventListener("keydown", down); document.removeEventListener("copy", copy); document.removeEventListener("cut", copy); document.removeEventListener("paste", paste); };
  }, []);
  const editorKeys = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") { e.preventDefault(); st.commit(e.shiftKey ? "up" : "down"); }
    else if (e.key === "Tab") { e.preventDefault(); st.commit(e.shiftKey ? "left" : "right"); }
    else if (e.key === "Escape") { e.preventDefault(); st.cancel(); }
  };

  // ----- tables on the page: placed by their name, on the grid, never over another -----
  const rh = RH.desk;
  const geo = (t: Table) => { const g = layout(t, st.calc, rh); return { w: g.w, h: g.h + NAME }; };
  const [moving, setMoving] = useState<{ id: string; x: number; y: number } | null>(null);
  const placeOf = (t: Table) => (moving?.id === t.id ? moving : { x: t.x, y: t.y });
  const nameDown = (t: Table) => (e: React.PointerEvent) => {
    if (lite || e.button !== 0) return;
    e.preventDefault();
    const x0 = e.clientX, y0 = e.clientY, start = { x: t.x, y: t.y };
    let at = start;
    const move = (ev: PointerEvent) => { at = { x: Math.max(0, start.x + ev.clientX - x0), y: Math.max(0, start.y + ev.clientY - y0) }; setMoving({ id: t.id, ...at }); };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setMoving(null);
      const x = Math.round(at.x / GRID) * GRID;
      let y = Math.round(at.y / GRID) * GRID;
      const me = geo(t);
      // the nearest free place: below whatever it lands on
      for (let guard = 0; guard < 20; guard++) {
        const hit = st.tables.find((o) => o.id !== t.id && x < o.x + geo(o).w + 24 && x + me.w + 24 > o.x && y < o.y + geo(o).h + 24 && y + me.h + 24 > o.y);
        if (!hit) break;
        y = Math.ceil((hit.y + geo(hit).h + 24) / GRID) * GRID;
      }
      if (x !== t.x || y !== t.y) { st.tableProps(t.id, { x, y }); haptic.select(); }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  // a table placed by the book (y 0) keeps clear of the one above it
  const placed = useMemo(() => {
    const out = new Map<string, { x: number; y: number }>();
    let bottom = 0;
    for (const t of st.tables) {
      const p = placeOf(t);
      const y = t.y || p.y ? p.y : bottom;
      out.set(t.id, { x: p.x, y });
      bottom = Math.max(bottom, y + geo(t).h + 40);
    }
    return out;
  }, [st.tables, moving, st.calc]); // eslint-disable-line react-hooks/exhaustive-deps
  const extent = st.tables.reduce((m, t) => { const p = placed.get(t.id)!, g = geo(t); return { w: Math.max(m.w, p.x + g.w), h: Math.max(m.h, p.y + g.h) }; }, { w: 0, h: 0 });

  // ----- the inspector pushes the page aside on a spring -----
  const inspW = useMotionValue(inspector ? 300 : 0);
  useEffect(() => { const c = animate(inspW, inspector ? 300 : 0, springs.snappy); return () => c.stop(); }, [inspector, inspW]);

  const s = st.sel;
  const selT = s ? st.table(s.t) : null;
  const raw = s && selT ? selT.cells[key(s.r, s.c)]?.v ?? "" : "";
  const live = book.versions.filter((v) => !v.archived || v.id === st.vid).sort((a, b) => a.t - b.t);
  const fmtOn = st.fmtNow();

  return (
    <Vvt radius={28} gutter={6} className="cal-frame sh-desk-frame">
      <div className={`sh-desk${lite ? " lite" : ""}`}>
        <header className="sh-dhead">
          <div className="sh-dtitle">
            <small>Presupuesto</small>
            <b>{modelName(book.model)}</b>
          </div>
          <span className="sh-adchip">AD</span>
          <b className="cal-demo">DEMO</b>
          <b className="cal-eva">{lite ? "ligera" : "completa"}</b>
          {bench && (
            <div className="sh-dbench">
              <button onClick={() => { const m = sys.postLate({ measure: "real", model: book.model }); setEpoch((x) => x + 1); if (m) say(`AD: ${m.id} por ${show(m.v, "crc")}.`); }}>+ movimiento AD</button>
              <button onClick={() => setWho((w) => (w === "Marcos" ? "Daniela" : "Marcos"))}>Quién: {who}</button>
              <button onClick={() => { try { localStorage.removeItem(STORE); localStorage.removeItem("cal35.system"); } catch {} location.reload(); }}>Reiniciar</button>
            </div>
          )}
          <button className={`sh-dicon${pop === "versions" ? " on" : ""}`} aria-label="Versiones" onClick={() => { st.leave(); setPop(pop === "versions" ? null : "versions"); }}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden><rect x="3" y="9" width="2.4" height="2.4" /><rect x="8.8" y="9" width="2.4" height="2.4" /><rect x="14.6" y="9" width="2.4" height="2.4" /></svg>
          </button>
        </header>
        {/* the versions run to the frame's edges on a row of their own (CLAUDE.md, Strips) */}
        <div className="sh-dtags">
          {live.map((v) => (
            <button key={v.id} className={`cal-chip${v.id === st.vid ? " on" : ""}${v.id === book.current ? " def" : ""}${v.sealed ? "" : " draft"}${v.archived ? " arch" : ""}`} onClick={() => v.id !== st.vid && st.showVersion(v.id)}>
              {v.locked && <Lock />}{v.tag}
            </button>
          ))}
        </div>
        <div className="sh-dtools">
          <button aria-label="Deshacer" disabled={!st.canUndo()} onClick={st.undo}><Undo /></button>
          <button aria-label="Rehacer" disabled={!st.canRedo()} onClick={st.redo}><Undo flip /></button>
          <i />
          {(["crc", "usd", "pct", "num"] as const).map((f) => (
            <button key={f} className={fmtOn === f ? "on" : ""} disabled={!s} onClick={() => st.format({ f: fmtOn === f ? "auto" : f })}>{f === "crc" ? "₡" : f === "usd" ? "$" : f === "pct" ? "%" : "123"}</button>
          ))}
          <i />
          <button className={pop === "fx" ? "on" : ""} onClick={() => setPop(pop === "fx" ? null : "fx")}>fx</button>
          <button className={`ad${pop === "ad" ? " on" : ""}`} onClick={() => setPop(pop === "ad" ? null : "ad")}>AD</button>
          <i />
          {lite ? (
            <button onClick={() => st.addRow(st.tables[0].id)}>+ Fila</button>
          ) : (
            <>
              <button disabled={!s} onClick={() => st.rows("below")}>+ Fila</button>
              <button disabled={!s} onClick={() => st.cols("right")}>+ Columna</button>
              <button disabled={!s} onClick={() => st.sort(1)}>Ordenar</button>
              <button disabled={!s} className={selT?.cat !== undefined && selT?.cat === s?.c ? "on" : ""} onClick={() => st.group(!(selT?.cat !== undefined && selT?.cat === s?.c))}>Agrupar</button>
              <span className="sh-dgrow" />
              <button className={inspector ? "on" : ""} onClick={() => setInspector((x) => !x)}>Formato</button>
            </>
          )}
        </div>
        <div className="sh-dmain">
          <div ref={canvas} className="sh-dcanvas" onPointerDown={(e) => { if (e.target === e.currentTarget && !st.edRef.current) st.setSel(null); }}>
            <div className="sh-dpage" style={lite ? undefined : { width: extent.w + PAD * 2, height: extent.h + PAD * 2 + 120 }}>
              {st.tables.map((t) => {
                const p = placed.get(t.id)!;
                return (
                  <Grid
                    key={t.id}
                    st={st}
                    t={t}
                    form="desk"
                    tabs
                    name
                    fillKnob
                    drift={drift}
                    onEditorKeys={editorKeys}
                    onNameDown={nameDown(t)}
                    scroller={lite ? canvas : undefined}
                    stickFoot={lite}
                    style={lite ? undefined : { position: "absolute", left: PAD + p.x, top: PAD + p.y, zIndex: moving?.id === t.id ? 5 : undefined }}
                  />
                );
              })}
              {lite && <button className="sh-addrow" onClick={() => st.addRow(st.tables[0].id)}>+ Fila</button>}
            </div>
          </div>
          {!lite && (
            <motion.aside className="sh-insp" style={{ width: inspW }}>
              <div className="sh-insp-in">
                <Tools st={st} />
                <Origin st={st} />
              </div>
            </motion.aside>
          )}
          {pop && (
            <div className="sh-pop">
              {pop === "versions" ? <Versions st={st} done={() => setPop(null)} /> : pop === "fx" ? <FnList pick={(n) => putFn(st, n)} /> : <AdPicker model={book.model} pick={(k) => putAd(st, k)} />}
              <button className="cal-close" onClick={() => setPop(null)}>Cerrar</button>
            </div>
          )}
        </div>
        <footer className="sh-dfoot">
          {!lite && (
            <div className="sh-dpages">
              {st.ver.pages.map((p, i) => (
                <button key={p.id} className={`cal-chip${i === st.pg ? " on" : ""}`} onClick={() => st.setPg(i)}>{p.name}</button>
              ))}
            </div>
          )}
          <div className="sh-dcell">
            {s && selT ? (
              <>
                <b>{(() => { const b = box(s); return `${colName(b.c1)}${b.r1 + 1}${b.r2 !== b.r1 || b.c2 !== b.c1 ? `:${colName(b.c2)}${b.r2 + 1}` : ""}`; })()}</b>
                <span>{st.ed ? <FormulaText text={st.ed.text} /> : raw ? <FormulaText text={raw} /> : <i>vacía</i>}</span>
              </>
            ) : (
              <i>Escribí en una celda, o hacé doble clic. Una fórmula empieza con =; sus referencias, con un clic.</i>
            )}
          </div>
          <Instant st={st} />
        </footer>
        {toast && <div className="cal-toast">{toast}</div>}
      </div>
    </Vvt>
  );
}

/** Where the selected cell's AD figures come from, and what a lock holds them at. */
function Origin({ st }: { st: BookState }) {
  const s = st.sel;
  if (!s) return null;
  const t = st.table(s.t);
  const keys = adKeysIn(t.cells[key(s.r, s.c)]?.v ?? "");
  if (!keys.length) return null;
  const held = st.ver.locked?.vals;
  return (
    <section className="sh-origin">
      <h4>Origen</h4>
      {keys.map((k) => {
        const now = adValue(k);
        const h = held?.[k];
        return (
          <div key={k}>
            <b>{adLabel(k)}</b>
            <span>AD hoy: {typeof now === "number" ? show(now, k === "tc" ? "num" : "crc", k === "tc" ? 2 : undefined) : "—"}</span>
            {h !== undefined && <span className={typeof now === "number" && Math.abs(now - h) > 0.5 ? "moved" : ""}>Bloqueado en: {show(h, k === "tc" ? "num" : "crc", k === "tc" ? 2 : undefined)}</span>}
          </div>
        );
      })}
    </section>
  );
}

const Lock = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" strokeLinejoin="miter" aria-hidden><rect x="5.5" y="10.5" width="13" height="9" rx="2" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>;
const Undo = ({ flip }: { flip?: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" strokeLinejoin="miter" aria-hidden style={flip ? { transform: "scaleX(-1)" } : undefined}>
    <path d="M9 8H15a5 5 0 0 1 0 10h-4" /><path d="M12 4.5 8.5 8 12 11.5" />
  </svg>
);
