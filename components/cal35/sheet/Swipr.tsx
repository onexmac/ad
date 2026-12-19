"use client";
/* eslint-disable react-hooks/refs -- a dragged tile keeps where it is going in a ref: the finger moves faster than renders. */
// The swipr: the keyboard under the hoja is a strip of keyboards and menus a sideways swipe apart (Marcos, 19 Dec:
// "the magic comes from the swipe keyboard, all the menus are there … like Apple homescreen you can rearrange their
// order or hide some. The whole Apple numbers sidebar … should exist as a swipe option on the keyboard swiper").
// Numbers and Fórmulas are keypads (Cal35's keys); Texto, Celda, Tabla, Filas y columnas, Datos de AD and Versiones
// are Numbers' format sidebar laid as pages, each one panel of rows (a switch, a stepper, a check), the way Apple lays
// it. A page that needs words (a cell's text, a table's name) raises the phone's keyboard under itself: the swipr
// stacks on it, folded to the row being written (the double stack), and the card above makes room.
// Long-press the dots (or a page's title), or ⋮ → Editar teclados: the pages as tiles, dragged into a new order,
// a check to show or hide each, like the home screen's pages. Números and Texto stay: every cell needs one of them.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type PointerEvent as RPE } from "react";
import { animate, motion, useIsPresent, useMotionValue } from "motion/react";
import { haptic } from "@/lib/histok/haptic";
import { springs } from "@/lib/histok/springs";
import { fmt } from "@/lib/cal35/engine";
import { WHY_ES } from "@/lib/cal35/chain";
import { adChoices, adValue, key, modelName, show, totalOf, type Cell, type Fmt, type Table, type Tone } from "@/lib/cal35/sheet/book";
import { colName } from "@/lib/cal35/sheet/formula";
import { putAd } from "./Phone";
import { box, type BookState } from "./state";

export type PageId = "num" | "fx" | "txt" | "cel" | "tab" | "fil" | "ad" | "ver";
export const PAGE_IDS: PageId[] = ["num", "fx", "txt", "cel", "tab", "fil", "ad", "ver"];
export const PAGE_NAMES: Record<PageId, string> = {
  num: "Números",
  fx: "Fórmulas",
  txt: "Texto",
  cel: "Celda",
  tab: "Tabla",
  fil: "Filas y columnas",
  ad: "Datos de AD",
  ver: "Versiones",
};
const FIXED: PageId[] = ["num", "txt"];
export type SwLayout = { order: PageId[]; hidden: PageId[] };
// the streamlined hoja starts with the keyboards only; every page is a check away in either
const DEFAULT: Record<"full" | "lite", SwLayout> = {
  full: { order: PAGE_IDS, hidden: [] },
  lite: { order: PAGE_IDS, hidden: ["cel", "tab", "fil", "ver"] },
};

/** The pages' order and which are hidden, kept per form (full, lite) on the phone. */
export function useSwipr(form: "full" | "lite") {
  const store = `cal35.swipr.${form}`;
  const [layout, setLayout] = useState<SwLayout>(DEFAULT[form]);
  useEffect(() => {
    let next = DEFAULT[form];
    try {
      const x = JSON.parse(localStorage.getItem(store) ?? "null") as SwLayout | null;
      if (x && Array.isArray(x.order)) {
        const order = [...x.order.filter((id) => PAGE_IDS.includes(id)), ...PAGE_IDS.filter((id) => !x.order.includes(id))];
        next = { order, hidden: (x.hidden ?? []).filter((id) => PAGE_IDS.includes(id) && !FIXED.includes(id)) };
      }
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- what the phone kept, read once it is there
    setLayout(next);
  }, [store, form]);
  const set = (l: SwLayout) => {
    setLayout(l);
    try { localStorage.setItem(store, JSON.stringify(l)); } catch {}
  };
  const visible = layout.order.filter((id) => !layout.hidden.includes(id));
  return { layout, set, visible };
}

// ----- the dots: where you are; a long press edits the pages -----

/** A press held still (480 ms) acts; the click that ends it does nothing. */
function useHold(act: () => void) {
  const t = useRef(0);
  const at = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);
  const stop = () => { clearTimeout(t.current); at.current = null; };
  return {
    fired,
    on: {
      onPointerDown: (e: RPE) => {
        fired.current = false;
        at.current = { x: e.clientX, y: e.clientY };
        clearTimeout(t.current);
        t.current = window.setTimeout(() => { at.current = null; fired.current = true; haptic.drag(); act(); }, 480);
      },
      onPointerMove: (e: RPE) => { const a = at.current; if (a && Math.hypot(e.clientX - a.x, e.clientY - a.y) > 8) stop(); },
      onPointerUp: stop,
      onPointerCancel: stop,
      onClickCapture: (e: React.MouseEvent) => { if (fired.current) { e.stopPropagation(); e.preventDefault(); fired.current = false; } },
    },
  };
}

export function Dots({ ids, at, go, edit }: { ids: PageId[]; at: number; go: (i: number) => void; edit: () => void }) {
  const hold = useHold(edit);
  return (
    <div className="sw-dots" role="tablist" aria-label="Teclados: mantené para editar" {...hold.on}>
      {ids.map((id, i) => (
        <button key={id} role="tab" aria-selected={i === at} aria-label={PAGE_NAMES[id]} onClick={() => { if (i !== at) { haptic.select(); go(i); } }}>
          {/* the page you are on is the long one, as on Cal35's keypad */}
          <motion.i initial={false} animate={{ width: i === at ? 16 : 5, opacity: i === at ? 1 : 0.45 }} transition={springs.snappy} />
        </button>
      ))}
    </div>
  );
}

function Head({ id, extra, edit, children }: { id: PageId; extra?: ReactNode; edit: () => void; children?: ReactNode }) {
  const hold = useHold(edit);
  return (
    <header className="sw-head" {...hold.on}>
      <b>{PAGE_NAMES[id]}</b>
      {extra && <span>{extra}</span>}
      {children}
    </header>
  );
}

// ----- Apple's controls, in the keypad's dark -----

const keepFocus = { onPointerDown: (e: RPE) => e.preventDefault(), onMouseDown: (e: React.MouseEvent) => e.preventDefault() }; // a tap here leaves the phone's keyboard up

function Row({ label, sub, value, onClick, check, danger, disabled, keep, children }: { label: ReactNode; sub?: ReactNode; value?: ReactNode; onClick?: () => void; check?: boolean; danger?: boolean; disabled?: boolean; keep?: boolean; children?: ReactNode }) {
  const cls = `sw-row${danger ? " danger" : ""}${keep ? " sw-keep" : ""}${disabled ? " off" : ""}`;
  const inner = (
    <>
      <span className="sw-label">{label}{sub && <small>{sub}</small>}</span>
      {value !== undefined && <span className="sw-value">{value}</span>}
      {children}
      {check !== undefined && <span className={`sw-check${check ? " on" : ""}`}>{check && <IcCheck />}</span>}
    </>
  );
  return onClick ? (
    <button className={cls} disabled={disabled} onClick={() => { haptic.select(); onClick(); }}>{inner}</button>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

function Switch({ on, set, label, disabled }: { on: boolean; set: (on: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={`sw-switch${on ? " on" : ""}`} {...keepFocus} onClick={() => { haptic.select(); set(!on); }}>
      <motion.i initial={false} animate={{ x: on ? 20 : 0 }} transition={springs.snappy} />
    </button>
  );
}

function Stepper({ label, dec, inc, canDec = true, canInc = true }: { label: string; dec: () => void; inc: () => void; canDec?: boolean; canInc?: boolean }) {
  return (
    <span className="sw-step">
      <button aria-label={`Menos: ${label}`} disabled={!canDec} {...keepFocus} onClick={() => { haptic.select(); dec(); }}><IcMinus /></button>
      <i />
      <button aria-label={`Más: ${label}`} disabled={!canInc} {...keepFocus} onClick={() => { haptic.select(); inc(); }}><IcPlus /></button>
    </span>
  );
}

type SegItem = { id: string; face: ReactNode; label: string };
/** Toggles side by side (bold, italic …): each its own. */
function Seg({ items, on, tap, label, disabled }: { items: SegItem[]; on: (id: string) => boolean; tap: (id: string) => void; label: string; disabled?: boolean }) {
  return (
    <div className="sw-seg" role="group" aria-label={label}>
      {items.map((x) => (
        <button key={x.id} className={on(x.id) ? "on" : ""} aria-pressed={on(x.id)} aria-label={x.label} disabled={disabled} {...keepFocus} onClick={() => { haptic.select(); tap(x.id); }}>{x.face}</button>
      ))}
    </div>
  );
}
/** One of several (the alignment): Apple's segmented control, its thumb sliding to the one picked on a spring. */
function Pick({ items, value, set, label, disabled }: { items: SegItem[]; value?: string; set: (id: string) => void; label: string; disabled?: boolean }) {
  const i = items.findIndex((x) => x.id === value);
  return (
    <div className="sw-seg one" role="radiogroup" aria-label={label}>
      <motion.i className="sw-thumb" style={{ width: `${100 / items.length}%` }} initial={false} animate={{ x: `${Math.max(0, i) * 100}%`, opacity: i < 0 ? 0 : 1 }} transition={springs.snappy} />
      {items.map((x) => (
        <button key={x.id} role="radio" aria-checked={x.id === value} aria-label={x.label} disabled={disabled} {...keepFocus} onClick={() => { haptic.select(); set(x.id); }}>{x.face}</button>
      ))}
    </div>
  );
}

const TONES: Tone[] = ["green", "amber", "blue", "red", "slate"];
const TONE_ES: Record<Tone, string> = { green: "Verde", amber: "Ámbar", blue: "Azul", red: "Rojo", slate: "Pizarra" };
function Swatches({ kind, value, set, disabled }: { kind: "fill" | "ink"; value?: Tone; set: (t: Tone | undefined) => void; disabled?: boolean }) {
  return (
    <div className="sw-swatches" role="radiogroup" aria-label={kind === "fill" ? "Relleno" : "Color del texto"}>
      {[undefined, ...TONES].map((t) => (
        <button key={t ?? "none"} role="radio" aria-checked={value === t} aria-label={t ? TONE_ES[t] : "Sin color"} disabled={disabled} className={`sw-sw ${kind}-${t ?? "none"}${value === t ? " on" : ""}`} {...keepFocus} onClick={() => { haptic.select(); set(t); }} />
      ))}
    </div>
  );
}

// ----- the pages -----

/** The cell (or range) picked: its table, its first cell's look, its name. */
function picked(st: BookState) {
  const s = st.sel;
  if (!s) return null;
  const t = st.table(s.t);
  const b = box(s);
  const cell: Cell = t.cells[key(b.r1, b.c1)] ?? { v: "" };
  const one = b.r2 === b.r1 && b.c2 === b.c1;
  return { s, t, b, cell, name: `${colName(b.c1)}${b.r1 + 1}${one ? "" : `:${colName(b.c2)}${b.r2 + 1}`}` };
}

export function SwPage({ id, st, model, edit, write }: { id: PageId; st: BookState; model: string; edit: () => void; write: () => void }) {
  if (id === "txt") return <TextPage st={st} edit={edit} write={write} />;
  if (id === "cel") return <CellPage st={st} edit={edit} />;
  if (id === "tab") return <TablePage st={st} edit={edit} />;
  if (id === "fil") return <RowsPage st={st} edit={edit} />;
  if (id === "ad") return <AdPage st={st} model={model} edit={edit} />;
  if (id === "ver") return <VersionsPage st={st} edit={edit} />;
  return null;
}

const STYLE: SegItem[] = [
  { id: "b", face: <b className="sw-glyph">B</b>, label: "Negrita" },
  { id: "i", face: <i className="sw-glyph">I</i>, label: "Cursiva" },
  { id: "u", face: <u className="sw-glyph">U</u>, label: "Subrayado" },
  { id: "s", face: <s className="sw-glyph">S</s>, label: "Tachado" },
];
const ALIGN: SegItem[] = [
  { id: "l", face: <IcAlign a="l" />, label: "A la izquierda" },
  { id: "c", face: <IcAlign a="c" />, label: "Al centro" },
  { id: "r", face: <IcAlign a="r" />, label: "A la derecha" },
];

/** Texto: the phone's keyboard for the cell, and how its text looks. Written, only the style row stays, over the keyboard. */
function TextPage({ st, edit, write }: { st: BookState; edit: () => void; write: () => void }) {
  const x = picked(st);
  const c = x?.cell;
  const num = !!x && typeof st.calc.value(x.t.id, x.b.r1, x.b.c1) === "number";
  return (
    <div className="sw-page">
      <Head id="txt" extra={x?.name} edit={edit} />
      <div className="sw-panel">
        <div className="sw-row sw-keep sw-tools">
          <Seg label="Estilo" items={STYLE} disabled={!x} on={(k) => !!c?.[k as "b"]} tap={(k) => st.format({ [k]: !c?.[k as "b"] })} />
          <Pick label="Alineación" items={ALIGN} disabled={!x} value={x ? c?.al ?? (num ? "r" : "l") : undefined} set={(a) => st.format({ al: a as Cell["al"] })} />
        </div>
        <button className="sw-row sw-type" disabled={!x} onClick={write}>
          <IcKeyboard />
          <span className="sw-label">Escribir con el teclado</span>
        </button>
        <Row label="Ajustar el texto a la celda" disabled={!x}><Switch label="Ajustar el texto" disabled={!x} on={!!c?.wrap} set={(on) => st.format({ wrap: on })} /></Row>
        <h5 className="sw-sec">Color del texto</h5>
        <div className="sw-row"><Swatches kind="ink" disabled={!x} value={c?.ink} set={(t) => st.format({ ink: t })} /></div>
      </div>
    </div>
  );
}

const FORMATS: { f: Fmt; label: string; ex?: number }[] = [
  { f: "auto", label: "Automático" },
  { f: "num", label: "Número", ex: 1234.5 },
  { f: "crc", label: "Colones", ex: 1234500 },
  { f: "usd", label: "Dólares", ex: 1234.5 },
  { f: "pct", label: "Porcentaje", ex: 0.125 },
  { f: "text", label: "Texto" },
];

/** Celda: how its value shows (Numbers' Format), its decimals and its fill. */
function CellPage({ st, edit }: { st: BookState; edit: () => void }) {
  const x = picked(st);
  const now = x ? st.fmtNow() : undefined;
  const dp = x ? x.cell.dp ?? x.t.cols[x.b.c1]?.dp : undefined;
  const counts = now && now !== "auto" && now !== "text";
  return (
    <div className="sw-page">
      <Head id="cel" extra={x?.name} edit={edit} />
      <div className="sw-panel">
        <h5 className="sw-sec">Formato</h5>
        {FORMATS.map((f) => (
          <Row key={f.f} label={f.label} value={f.ex !== undefined ? show(f.ex, f.f, f.f === "pct" ? 1 : undefined) : undefined} check={now === f.f} disabled={!x} onClick={() => st.format({ f: f.f })} />
        ))}
        <Row label="Decimales" value={counts ? dp ?? "Auto" : "—"} disabled={!counts}>
          <Stepper label="decimales" canDec={!!counts && (dp ?? 2) > 0} canInc={!!counts && (dp ?? 0) < 6} dec={() => st.format({ dp: Math.max(0, (dp ?? 2) - 1) })} inc={() => st.format({ dp: Math.min(6, (dp ?? 0) + 1) })} />
        </Row>
        <h5 className="sw-sec">Relleno</h5>
        <div className="sw-row"><Swatches kind="fill" disabled={!x} value={x?.cell.fill} set={(t) => st.format({ fill: t })} /></div>
        <Row label="Borrar el contenido" danger disabled={!x} onClick={() => st.clear()} />
      </div>
    </div>
  );
}

/** Tabla: its name (the phone's keyboard, the double stack), its header and footer rows, how it shows, a column's width. */
function TablePage({ st, edit }: { st: BookState; edit: () => void }) {
  const x = picked(st);
  const t: Table = x?.t ?? st.tables.find((y) => y.main) ?? st.tables[0];
  const c = x ? x.b.c1 : null;
  const set = (patch: Partial<Table>) => st.tableProps(t.id, patch);
  const name = useRef<HTMLInputElement>(null);
  return (
    <div className="sw-page">
      <Head id="tab" extra={t.name} edit={edit} />
      <div className="sw-panel">
        <label className="sw-row sw-keep">
          <span className="sw-label">Nombre</span>
          <input
            ref={name}
            key={`${t.id}:${t.name}`}
            className="sw-input"
            defaultValue={t.name}
            enterKeyHint="done"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); name.current?.blur(); } }}
            onBlur={(e) => { if (e.target.value.trim() !== t.name) set({ name: e.target.value }); }}
          />
        </label>
        <h5 className="sw-sec">Encabezados y pie</h5>
        <Row label="Filas de encabezado" value={t.hr}>
          <Stepper label="filas de encabezado" canDec={t.hr > 0} canInc={t.hr < Math.min(5, t.rows - t.fr - 1)} dec={() => set({ hr: t.hr - 1 })} inc={() => set({ hr: t.hr + 1 })} />
        </Row>
        <Row label="Columnas de encabezado" value={t.hc}>
          <Stepper label="columnas de encabezado" canDec={t.hc > 0} canInc={t.hc < Math.min(3, t.cols.length - 1)} dec={() => set({ hc: t.hc - 1 })} inc={() => set({ hc: t.hc + 1 })} />
        </Row>
        <Row label="Filas de pie" value={t.fr}>
          <Stepper label="filas de pie" canDec={t.fr > 0} canInc={t.fr < Math.min(3, t.rows - t.hr - 1)} dec={() => set({ fr: t.fr - 1 })} inc={() => set({ fr: t.fr + 1 })} />
        </Row>
        <h5 className="sw-sec">Cómo se ve</h5>
        <Row label="Nombre de la tabla"><Switch label="Nombre de la tabla" on={t.named !== false} set={(on) => set({ named: on })} /></Row>
        <Row label="Filas alternas"><Switch label="Filas alternas" on={!!t.stripes} set={(on) => set({ stripes: on })} /></Row>
        <Row label={c === null ? "Ancho de columna" : `Ancho de la columna ${colName(c)}`} value={c === null ? "—" : `${t.cols[c].w} px`} disabled={c === null}>
          <Stepper
            label="ancho de columna"
            canDec={c !== null && t.cols[c].w > 48}
            canInc={c !== null && t.cols[c].w < 320}
            dec={() => c !== null && set({ cols: t.cols.map((k, i) => (i === c ? { ...k, w: Math.max(48, k.w - 12) } : k)) })}
            inc={() => c !== null && set({ cols: t.cols.map((k, i) => (i === c ? { ...k, w: Math.min(320, k.w + 12) } : k)) })}
          />
        </Row>
      </div>
    </div>
  );
}

/** Filas y columnas: add, remove, sort, and group by a column (Numbers' categories). */
function RowsPage({ st, edit }: { st: BookState; edit: () => void }) {
  const x = picked(st);
  const grouped = !!x && x.t.cat !== undefined && x.t.cat === x.b.c1;
  return (
    <div className="sw-page">
      <Head id="fil" extra={x?.name} edit={edit} />
      <div className="sw-panel">
        <h5 className="sw-sec">Filas</h5>
        <Row label="Agregar arriba" disabled={!x} onClick={() => st.rows("above")} />
        <Row label="Agregar abajo" disabled={!x} onClick={() => st.rows("below")} />
        <Row label="Quitar la fila" danger disabled={!x} onClick={() => st.rows("remove")} />
        <h5 className="sw-sec">Columnas</h5>
        <Row label="Agregar a la izquierda" disabled={!x} onClick={() => st.cols("left")} />
        <Row label="Agregar a la derecha" disabled={!x} onClick={() => st.cols("right")} />
        <Row label="Quitar la columna" danger disabled={!x} onClick={() => st.cols("remove")} />
        <h5 className="sw-sec">Orden</h5>
        <Row label="De menor a mayor" value="A a Z" disabled={!x} onClick={() => st.sort(1)} />
        <Row label="De mayor a menor" value="Z a A" disabled={!x} onClick={() => st.sort(-1)} />
        <Row label="Agrupar por esta columna" disabled={!x}><Switch label="Agrupar por esta columna" disabled={!x} on={grouped} set={(on) => st.group(on)} /></Row>
      </div>
    </div>
  );
}

/** Datos de AD: the company's figures for this model, live: a tap puts one where the formula wants a value. */
function AdPage({ st, model, edit }: { st: BookState; model: string; edit: () => void }) {
  const all = adChoices(model);
  const groups = [...new Set(all.map((x) => x.group))];
  const [g, setG] = useState(groups[0]);
  return (
    <div className="sw-page">
      <Head id="ad" extra={modelName(model)} edit={edit} />
      <div className="sw-panel">
        {/* the groups: a strip that runs to the panel's edges (CLAUDE.md, Strips) */}
        <div className="sw-chips">
          {groups.map((x) => (
            <button key={x} className={x === g ? "on" : ""} onClick={() => { setG(x); haptic.select(); }}>{x}</button>
          ))}
        </div>
        {all.filter((x) => x.group === g).map((x) => {
          const v = adValue(x.key);
          return (
            <Row
              key={x.key}
              label={x.label}
              value={typeof v === "number" ? show(v, x.key === "tc" || x.key.startsWith("casas") ? "num" : "crc", x.key === "tc" ? 2 : undefined) : "—"}
              disabled={!st.sel && !st.ed}
              onClick={() => putAd(st, x.key)}
            />
          );
        })}
      </div>
    </div>
  );
}

/** Versiones: the ones in sight (a tap shows one), what this one can do, the archived, and the chain. Nothing deletes. */
function VersionsPage({ st, edit }: { st: BookState; edit: () => void }) {
  const b = st.book, v = st.ver;
  const live = b.versions.filter((x) => !x.archived).sort((p, q) => p.t - q.t);
  const arch = b.versions.filter((x) => x.archived).sort((p, q) => p.t - q.t);
  const day = (t: number) => new Date(t).toLocaleString("es-CR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <div className="sw-page">
      <Head id="ver" extra={`${modelName(b.model)} · ${v.tag}`} edit={edit} />
      <div className="sw-panel">
        <h5 className="sw-sec">A la vista</h5>
        {live.map((x) => (
          <Row
            key={x.id}
            label={<>{x.locked && <IcLock />}{x.tag}</>}
            sub={`${x.id === b.current ? "Predeterminada · " : ""}${x.who}`}
            value={fmt(totalOf(b, x) ?? NaN, true)}
            check={x.id === st.vid}
            onClick={() => x.id !== st.vid && st.showVersion(x.id)}
          />
        ))}
        <h5 className="sw-sec">Esta versión · {v.tag}</h5>
        <Row label="Bloquear sus datos de AD" sub={v.locked ? `Desde el ${day(v.locked.t)}` : "Quedan con su valor de hoy"}>
          <Switch label="Bloquear sus datos de AD" on={!!v.locked} set={(on) => st.lock(v.id, on)} />
        </Row>
        <Row label="Dejarla como predeterminada" sub="Las demás se archivan" disabled={live.length < 2 || !!v.archived} onClick={() => st.merge(v.id)} />
        <Row label="Borrar" sub="Se archiva: nada se borra" danger disabled={live.length < 2 || !!v.archived} onClick={() => st.archive(v.id)} />
        {arch.length > 0 && <h5 className="sw-sec">Archivadas</h5>}
        {arch.map((x) => (
          <Row key={x.id} label={x.tag} sub={x.archived?.why === "merged" ? "Unida" : "Archivada"} check={x.id === st.vid} onClick={() => x.id !== st.vid && st.showVersion(x.id)} />
        ))}
        <h5 className="sw-sec">Historial · {b.chain.length}</h5>
        {[...b.chain].reverse().slice(0, 12).map((e) => (
          <Row key={e.seal} label={WHY_ES[e.why]} sub={`${e.who} · ${day(e.t)}${e.note ? ` · ${e.note}` : ""}`} value={e.v !== undefined ? fmt(e.v, true) : undefined} />
        ))}
      </div>
    </div>
  );
}

// ----- editing the pages: tiles, dragged into order, checked to show -----

const COLS = 3, GAP = 8, TILE_H = 58;

export function SwEdit({ layout, set, done }: { layout: SwLayout; set: (l: SwLayout) => void; done: () => void }) {
  const grid = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [order, setOrder] = useState(layout.order);
  const live = useRef(order);
  live.current = order;
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const tw = (w - GAP * (COLS - 1)) / COLS;
  const rows = Math.ceil(order.length / COLS);
  const slot = (i: number) => ({ x: (i % COLS) * (tw + GAP), y: Math.floor(i / COLS) * (TILE_H + GAP) });
  const toggle = (id: PageId) => {
    if (FIXED.includes(id)) return;
    set({ order: live.current, hidden: layout.hidden.includes(id) ? layout.hidden.filter((x) => x !== id) : [...layout.hidden, id] });
  };
  // the tile under the finger takes the place it is over; the others make room on their springs
  const over = (id: PageId, cx: number, cy: number) => {
    const col = Math.max(0, Math.min(COLS - 1, Math.floor(cx / (tw + GAP))));
    const row = Math.max(0, Math.min(rows - 1, Math.floor(cy / (TILE_H + GAP))));
    const to = Math.min(live.current.length - 1, row * COLS + col);
    const from = live.current.indexOf(id);
    if (to === from) return;
    const next = live.current.filter((x) => x !== id);
    next.splice(to, 0, id);
    live.current = next;
    setOrder(next);
    haptic.select();
  };
  return (
    <div className="sw-page sw-edit">
      <header className="sw-head">
        <b>Teclados</b>
        <span>Arrastrá para ordenar</span>
        <button className="sw-done" onClick={() => { set({ order: live.current, hidden: layout.hidden }); haptic.complete(); done(); }}>Listo</button>
      </header>
      <div className="sw-panel still">
        <div ref={grid} className="sw-tiles" style={{ height: rows * TILE_H + (rows - 1) * GAP }}>
          {w > 0 && order.map((id, i) => (
            <Tile key={id} id={id} i={i} at={slot(i)} w={tw} hidden={layout.hidden.includes(id)} fixed={FIXED.includes(id)} toggle={() => toggle(id)} over={over} drop={() => set({ order: live.current, hidden: layout.hidden })} />
          ))}
        </div>
      </div>
    </div>
  );
}

function Tile({ id, i, at, w, hidden, fixed, toggle, over, drop }: { id: PageId; i: number; at: { x: number; y: number }; w: number; hidden: boolean; fixed: boolean; toggle: () => void; over: (id: PageId, cx: number, cy: number) => void; drop: () => void }) {
  const x = useMotionValue(at.x), y = useMotionValue(at.y);
  const g = useRef<{ id: number; px: number; py: number; x0: number; y0: number; moved: boolean } | null>(null);
  const place = useRef(at);
  place.current = at;
  const [lifted, setLifted] = useState(false);
  useEffect(() => {
    if (g.current?.moved) return; // the finger has it
    const a = animate(x, at.x, springs.snappy), b = animate(y, at.y, springs.snappy);
    return () => { a.stop(); b.stop(); };
  }, [at.x, at.y, x, y]);
  const end = () => {
    const s = g.current;
    g.current = null;
    if (!s?.moved) return;
    setLifted(false);
    animate(x, place.current.x, springs.snappy);
    animate(y, place.current.y, springs.snappy);
    drop();
  };
  return (
    <motion.div
      className={`sw-tile${hidden ? " off" : ""}${lifted ? " lifted" : ""}`}
      style={{ x, y, width: w, height: TILE_H, zIndex: lifted ? 3 : 1 }}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest(".sw-tcheck")) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        g.current = { id: e.pointerId, px: e.clientX, py: e.clientY, x0: x.get(), y0: y.get(), moved: false };
      }}
      onPointerMove={(e) => {
        const s = g.current;
        if (!s || s.id !== e.pointerId) return;
        const dx = e.clientX - s.px, dy = e.clientY - s.py;
        if (!s.moved && Math.hypot(dx, dy) < 6) return;
        if (!s.moved) { s.moved = true; setLifted(true); haptic.drag(); }
        x.set(s.x0 + dx);
        y.set(s.y0 + dy);
        over(id, s.x0 + dx + w / 2, s.y0 + dy + TILE_H / 2);
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      {/* the wobble is the inner element's: the outer one's transform is its place */}
      <div className="sw-tin" style={{ animationDelay: `${-(i % 4) * 0.07}s` }}>
        <span className="sw-ticon"><PageIcon id={id} /></span>
        <span className="sw-tname">{PAGE_NAMES[id]}</span>
        <button className={`sw-tcheck${hidden ? "" : " on"}${fixed ? " fixed" : ""}`} aria-label={fixed ? `${PAGE_NAMES[id]}: siempre a la vista` : hidden ? `Mostrar ${PAGE_NAMES[id]}` : `Ocultar ${PAGE_NAMES[id]}`} aria-pressed={!hidden} disabled={fixed} onClick={() => { haptic.select(); toggle(); }}>
          {!hidden && <IcCheck />}
        </button>
      </div>
    </motion.div>
  );
}

// ----- ⋮: what the chrome held -----

export type MoreItem = { label: string; value?: ReactNode; check?: boolean; act: () => void; danger?: boolean };
/** Apple's menu, from the ⋮ key in the card's lower left corner: it grows from the key on a spring. */
export function MoreMenu({ sections, bench, close, bottom, max }: { sections: MoreItem[][]; bench?: ReactNode; close: () => void; bottom: number; max: number }) {
  // leaving, it lets go at once: the tap after a choice lands on what is under it, not on a menu on its way out
  const present = useIsPresent();
  return (
    <>
      {present && <div className="sw-scrim" onPointerDown={close} />}
      <motion.div
        className="sw-menu"
        role="menu"
        style={{ bottom, maxHeight: max, transformOrigin: "18px 100%", pointerEvents: present ? "auto" : "none" }}
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.5, transition: springs.snappy }}
        transition={springs.popping}
      >
        {sections.filter((s) => s.length).map((sec, i) => (
          <div key={i} className="sw-msec">
            {sec.map((it) => (
              <button key={it.label} role="menuitem" className={`sw-mi${it.danger ? " danger" : ""}`} onClick={() => { close(); it.act(); }}>
                <span>{it.label}</span>
                {it.value !== undefined && <em>{it.value}</em>}
                {it.check !== undefined && <span className="sw-mcheck">{it.check && <IcCheck />}</span>}
              </button>
            ))}
          </div>
        ))}
        {bench && <div className="sw-msec bench">{bench}</div>}
      </motion.div>
    </>
  );
}

// ----- icons: square caps, mitred joins -----

const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "square" as const, strokeLinejoin: "miter" as const };
const IcCheck = () => (<svg width="14" height="14" viewBox="0 0 24 24" {...S} strokeWidth={2.6} aria-hidden><path d="M5 12.5 10 17.5 19 7" /></svg>);
const IcMinus = () => (<svg width="14" height="14" viewBox="0 0 24 24" {...S} strokeWidth={2.2} aria-hidden><path d="M5 12h14" /></svg>);
const IcPlus = () => (<svg width="14" height="14" viewBox="0 0 24 24" {...S} strokeWidth={2.2} aria-hidden><path d="M5 12h14M12 5v14" /></svg>);
const IcLock = () => (<svg className="sw-lock" width="12" height="12" viewBox="0 0 24 24" {...S} strokeWidth={2.2} aria-hidden><rect x="5" y="11" width="14" height="10" /><path d="M8 11V7.5a4 4 0 0 1 8 0V11" /></svg>);
const IcKeyboard = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" {...S} strokeWidth={1.6} aria-hidden><rect x="2.5" y="6" width="19" height="12" /><path d="M6 10h1M9.5 10h1M13 10h1M16.5 10h1M6 13.5h1M17 13.5h1M9 14h6" /></svg>
);
function IcAlign({ a }: { a: "l" | "c" | "r" }) {
  const lines = [16, 10, 16, 8];
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" {...S} strokeWidth={1.8} aria-hidden>
      {lines.map((len, i) => {
        const x0 = a === "l" ? 2 : a === "r" ? 18 - len : 10 - len / 2;
        return <path key={i} d={`M${x0} ${4 + i * 4}h${len}`} />;
      })}
    </svg>
  );
}
function PageIcon({ id }: { id: PageId }) {
  if (id === "num") return <svg width="22" height="22" viewBox="0 0 22 22" fill="currentColor" aria-hidden>{[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={2 + c * 7} y={2 + r * 7} width="4.5" height="4.5" />))}</svg>;
  if (id === "fx") return <span className="sw-tglyph fx">fx</span>;
  if (id === "txt") return <span className="sw-tglyph">Aa</span>;
  if (id === "ad") return <span className="sw-tglyph ad">AD</span>;
  if (id === "cel") return <svg width="22" height="22" viewBox="0 0 22 22" {...S} strokeWidth={1.6} aria-hidden><rect x="2.5" y="5.5" width="17" height="11" /><path d="M2.5 11h17M11 5.5v11" /><rect x="11" y="11" width="8.5" height="5.5" fill="currentColor" stroke="none" /></svg>;
  if (id === "tab") return <svg width="22" height="22" viewBox="0 0 22 22" {...S} strokeWidth={1.6} aria-hidden><rect x="2.5" y="3.5" width="17" height="15" /><path d="M2.5 8.5h17M2.5 13.5h17M8 3.5v15" /></svg>;
  if (id === "fil") return <svg width="22" height="22" viewBox="0 0 22 22" {...S} strokeWidth={1.6} aria-hidden><path d="M2.5 5.5h11M2.5 11h11M2.5 16.5h11M17.5 8v6M14.5 11h6" /></svg>;
  return <svg width="22" height="22" viewBox="0 0 22 22" {...S} strokeWidth={1.6} aria-hidden><rect x="6.5" y="2.5" width="13" height="11" /><path d="M4.5 5.5v10h12M2.5 8.5v10h12" /></svg>;
}
