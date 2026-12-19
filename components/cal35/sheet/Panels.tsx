"use client";
// What the sheet opens besides its grid, the same on the phone (in the keypad's bar) and on the desktop (a popover or
// the inspector): the versions, AD's figures, the functions, the table's tools.
import { useState } from "react";
import { haptic } from "@/lib/histok/haptic";
import { fmt } from "@/lib/cal35/engine";
import { WHY_ES } from "@/lib/cal35/chain";
import { adChoices, adValue, housesOn, modelName, show, totalOf, type Fmt, type Version } from "@/lib/cal35/sheet/book";
import { FUNCTIONS, colName } from "@/lib/cal35/sheet/formula";
import { box, type BookState } from "./state";

/** The versions of the book: delete (which archives), merge, lock, the chain. Nothing here deletes anything. */
export function Versions({ st, done }: { st: BookState; done?: () => void }) {
  const b = st.book;
  const [mode, setMode] = useState<null | "merge" | "log">(null);
  const [pick, setPick] = useState(b.current);
  const v = st.ver;
  const live = b.versions.filter((x) => !x.archived).sort((x, y) => x.t - y.t);
  const arch = b.versions.filter((x) => x.archived).sort((x, y) => x.t - y.t);
  const uses = (x: Version) => housesOn(b, x);
  const adNums = new Set(v.pages.flatMap((p) => p.tables.flatMap((t) => Object.values(t.cells).flatMap((c) => [...c.v.matchAll(/AD\(\s*"([^"]+)"/gi)].map((m) => m[1]))))).size;
  return (
    <div className="cal-bud">
      <div className="cal-sheet-title">
        <span className="cal-bud-name">Presupuesto · {modelName(b.model)} · {v.tag}</span>
        {mode && <button className="cal-bud-archt" onClick={() => setMode(null)}>Volver</button>}
      </div>
      {mode === "merge" ? (
        <div className="cal-bud-menu">
          {live.map((x) => (
            <button key={x.id} className={`cal-bud-pick${pick === x.id ? " on" : ""}`} onClick={() => { setPick(x.id); haptic.select(); }}>
              <b>{x.tag}{x.id === b.current ? " · predeterminada" : ""}</b>
              <small>{fmt(totalOf(b, x) ?? NaN, true)} por casa · {uses(x)} casas</small>
            </button>
          ))}
          <button className="cal-primary" onClick={() => { st.merge(pick); setMode(null); done?.(); }}>Usar {b.versions.find((x) => x.id === pick)?.tag}</button>
        </div>
      ) : mode === "log" ? (
        <div className="cal-log-list">
          {[...b.chain].reverse().map((e) => (
            <div key={e.seal} className="cal-entry">
              <div className="cal-entry-top"><b>{WHY_ES[e.why]}</b><span>{new Date(e.t).toLocaleString("es-CR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span></div>
              {e.v !== undefined && <div className="cal-entry-v">{fmt(e.v, true)}</div>}
              <div className="cal-entry-meta">{e.who} · {e.src}{e.ref ? ` · ${e.ref}` : ""}</div>
              {e.note && <div className="cal-entry-q">{e.note}</div>}
              <div className="cal-entry-seal">#{e.seal.slice(0, 8)} <To back /> #{e.prev === "genesis" ? "génesis" : e.prev.slice(0, 8)}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="cal-bud-menu">
          <button onClick={() => st.archive(v.id)} disabled={live.length < 2 || !!v.archived}>
            <b>Borrar {v.tag}</b>
            <small>{v.archived ? "Ya está archivada: sigue aquí." : live.length < 2 ? "Es la única a la vista: queda." : `Se archiva, no se borra${uses(v) ? `: ${uses(v)} casas la siguen usando` : ""}.`}</small>
          </button>
          <button onClick={() => setMode("merge")} disabled={live.length < 2}>
            <b>Unir versiones</b>
            <small>Elegís una: queda como la predeterminada, las demás se archivan.</small>
          </button>
          <button onClick={() => st.lock(v.id, !v.locked)}>
            <b>{v.locked ? `Desbloquear ${v.tag}` : `Bloquear ${v.tag}`}</b>
            <small>{v.locked ? `Bloqueada el ${new Date(v.locked.t).toLocaleDateString("es-CR", { day: "numeric", month: "short" })}: sus datos de AD vuelven a leer AD.` : `Sus ${adNums} ${adNums === 1 ? "dato" : "datos"} de AD quedan con su valor de hoy. En AD siguen cambiando, y las fórmulas que no son de AD siguen vivas.`}</small>
          </button>
          <button onClick={() => setMode("log")}>
            <b>Historial</b>
            <small>{b.chain.length} entradas en la cadena. Ninguna se borra.</small>
          </button>
          {arch.length > 0 && (
            <div className="cal-bud-arch">
              <span className="cal-bud-archt">Archivadas</span>
              {arch.map((x) => (
                <button key={x.id} className={`cal-chip arch${x.id === v.id ? " on" : ""}`} onClick={() => { st.showVersion(x.id); done?.(); }}>{x.tag} · {uses(x)} casas</button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** AD's figures for the book's model, each with its value today: a tap puts AD("…") in the formula. */
export function AdPicker({ model, pick }: { model: string; pick: (key: string) => void }) {
  const all = adChoices(model);
  const groups = [...new Set(all.map((x) => x.group))];
  const [g, setG] = useState(groups[0]);
  return (
    <div className="sh-pick">
      <div className="cal-sheet-title">Datos de AD · {modelName(model)}</div>
      <div className="sh-pick-tabs cal-strip">
        {groups.map((x) => <button key={x} className={`cal-chip${x === g ? " on" : ""}`} onClick={() => { setG(x); haptic.select(); }}>{x}</button>)}
      </div>
      <div className="sh-pick-list">
        {all.filter((x) => x.group === g).map((x) => {
          const v = adValue(x.key);
          return (
            <button key={x.key} onClick={() => pick(x.key)}>
              <span>{x.label}</span>
              <b>{typeof v === "number" ? show(v, x.key === "tc" ? "num" : x.key.startsWith("casas") ? "num" : "crc", x.key === "tc" ? 2 : undefined) : "—"}</b>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The functions, in Spanish (their English names work too): a tap writes the name and its bracket. */
export function FnList({ pick }: { pick: (name: string) => void }) {
  return (
    <div className="sh-pick">
      <div className="cal-sheet-title">Funciones</div>
      <div className="sh-pick-list fx">
        {FUNCTIONS.map((f) => (
          <button key={f.name} onClick={() => pick(f.name)}>
            <span><b>{f.name}</b>({f.args})</span>
            <small>{f.does}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

const FORMATS: { f: Fmt; label: string }[] = [
  { f: "auto", label: "Auto" }, { f: "num", label: "123" }, { f: "crc", label: "₡" }, { f: "usd", label: "$" }, { f: "pct", label: "%" }, { f: "text", label: "Texto" },
];

/** The table's tools: rows, columns, order, categories, and how the selection shows. */
export function Tools({ st, compact }: { st: BookState; compact?: boolean }) {
  const s = st.sel;
  const t = s ? st.table(s.t) : st.tables[0];
  const b = s ? box(s) : null;
  const f = st.fmtNow();
  const cell = s ? t.cells[`${s.r}:${s.c}`] : undefined;
  const dp = cell?.dp ?? t.cols[s?.c ?? 0]?.dp;
  return (
    <div className={`sh-tools${compact ? " compact" : ""}`}>
      <section>
        <h4>Celda{b ? ` · ${colName(b.c1)}${b.r1 + 1}${b.r2 !== b.r1 || b.c2 !== b.c1 ? `:${colName(b.c2)}${b.r2 + 1}` : ""}` : ""}</h4>
        <div className="sh-seg">
          {FORMATS.map((x) => (
            <button key={x.f} className={f === x.f ? "on" : ""} disabled={!s} onClick={() => st.format({ f: x.f })}>{x.label}</button>
          ))}
        </div>
        <div className="sh-seg">
          <button disabled={!s} onClick={() => st.format({ dp: Math.max(0, (dp ?? 2) - 1) })}>.0 −</button>
          <button disabled={!s} onClick={() => st.format({ dp: Math.min(6, (dp ?? 0) + 1) })}>.00 +</button>
          <button className={cell?.b ? "on" : ""} disabled={!s} onClick={() => st.format({ b: !cell?.b })}><b>N</b></button>
          <button className={cell?.al === "l" ? "on" : ""} disabled={!s} onClick={() => st.format({ al: cell?.al === "l" ? undefined : "l" })}>Izq.</button>
          <button className={cell?.al === "r" ? "on" : ""} disabled={!s} onClick={() => st.format({ al: cell?.al === "r" ? undefined : "r" })}>Der.</button>
        </div>
      </section>
      <section>
        <h4>Filas y columnas</h4>
        <div className="sh-seg">
          <button disabled={!s} onClick={() => st.rows("above")}>+ fila arriba</button>
          <button disabled={!s} onClick={() => st.rows("below")}>+ fila abajo</button>
          <button disabled={!s} onClick={() => st.rows("remove")}>− fila</button>
        </div>
        <div className="sh-seg">
          <button disabled={!s} onClick={() => st.cols("left")}>+ col. izq.</button>
          <button disabled={!s} onClick={() => st.cols("right")}>+ col. der.</button>
          <button disabled={!s} onClick={() => st.cols("remove")}>− columna</button>
        </div>
      </section>
      <section>
        <h4>Orden y categorías{s ? ` · columna ${colName(s.c)}` : ""}</h4>
        <div className="sh-seg">
          <button disabled={!s} onClick={() => st.sort(1)}>A <To /> Z</button>
          <button disabled={!s} onClick={() => st.sort(-1)}>Z <To /> A</button>
          <button className={t.cat !== undefined && t.cat === s?.c ? "on" : ""} disabled={!s} onClick={() => st.group(!(t.cat !== undefined && t.cat === s?.c))}>Agrupar</button>
        </div>
      </section>
      {!compact && (
        <section>
          <h4>Tabla · {t.name}</h4>
          <div className="sh-seg">
            <button className={t.stripes ? "on" : ""} onClick={() => st.tableProps(t.id, { stripes: !t.stripes })}>Filas alternas</button>
            <button onClick={() => st.tableProps(t.id, { hr: t.hr ? 0 : 1 })} className={t.hr ? "on" : ""}>Encabezado</button>
            <button onClick={() => st.tableProps(t.id, { fr: t.fr ? 0 : 1 })} className={t.fr ? "on" : ""}>Pie</button>
          </div>
        </section>
      )}
    </div>
  );
}

/** Numbers' instant calculations: what the selection adds up to, at the foot. */
export function Instant({ st }: { st: BookState }) {
  const s = st.sel;
  if (!s) return null;
  const b = box(s);
  if (b.r1 === b.r2 && b.c1 === b.c2) return null;
  const t = st.table(s.t);
  const nums: number[] = [];
  let f: Fmt = "auto";
  for (let r = b.r1; r <= b.r2; r++) for (let c = b.c1; c <= b.c2; c++) {
    const v = st.calc.value(t.id, r, c);
    if (typeof v === "number") { nums.push(v); f = (t.cells[`${r}:${c}`]?.f ?? t.cols[c]?.f ?? f) as Fmt; }
  }
  if (!nums.length) return null;
  const fm: Fmt = f === "text" ? "auto" : f;
  const sum = nums.reduce((a, x) => a + x, 0);
  const items: [string, string][] = [
    ["Suma", show(sum, fm === "pct" ? "auto" : fm)],
    ["Promedio", show(sum / nums.length, fm)],
    ["Mín", show(Math.min(...nums), fm)],
    ["Máx", show(Math.max(...nums), fm)],
    ["Cuenta", String(nums.length)],
  ];
  return (
    <div className="sh-instant">
      {items.map(([k, v]) => <span key={k}><small>{k}</small>{v}</span>)}
    </div>
  );
}

/** An arrow drawn, never the character: iOS turns ← and → into emoji. Square caps, mitred joins. */
function To({ back }: { back?: boolean }) {
  return (
    <svg className="sh-to" width="12" height="10" viewBox="0 0 12 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" aria-hidden style={back ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M1 5h9M6.5 1.5 10 5l-3.5 3.5" />
    </svg>
  );
}
