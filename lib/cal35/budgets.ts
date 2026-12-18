// A presupuesto as a Babychain container (Marcos, 18 Dec): a double tap on a number from AD opens the presupuesto
// it comes from, with all its lines. An edit makes a new version; the one before stays. Versions are tagged by the
// day they were made ("18 dic"; a second that day "1. 18 dic"), and the first is "original", the system's own.
// Nothing is ever deleted: a delete archives a version, and a merge keeps the chosen one as the default and archives
// the rest. A house sold on an older version keeps reading it, archived or not. Every step is an entry on the
// presupuesto's chain, sealed onto the one before (lib/cal35/chain.ts), so the history only grows.
//
// Demo: the versions live on the device. In the app they are the system's, on the dev stack's Babychain; Cal35 only
// carries the metadata (which version, its seal) with every number it reads from one.
import { append, type Chain } from "./chain";
import { MODELS, PARTIDAS, lotsOf } from "./system";

export type Version = {
  id: string;
  t: number; // made
  tag: string; // "original", "18 dic", "1. 18 dic"
  lines: Record<string, number>; // partida id → colones
  by: string;
  from?: string; // the version it was edited from
  archived?: { t: number; why: "archived" | "merged" };
};
export type Budget = { model: string; versions: Version[]; current: string; chain: Chain };

const STORE = "cal35.budgets";
let all: Record<string, Budget> | null = null;

const day = (t: number) => new Date(t).toLocaleDateString("es-CR", { day: "numeric", month: "short" }).replace(".", "").toLowerCase();
const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

function load(): Record<string, Budget> {
  if (all) return all;
  try { all = JSON.parse(localStorage.getItem(STORE) || "null") || {}; } catch { all = {}; }
  return all!;
}
function save() {
  try { localStorage.setItem(STORE, JSON.stringify(all)); } catch {}
}

/** The system's own presupuesto for a house model: its budget spread over the partidas. */
function original(model: string): Record<string, number> {
  const m = MODELS.find((x) => x.id === model) ?? MODELS[0];
  return Object.fromEntries(PARTIDAS.map((p) => [p.id, Math.round((m.budget * p.share) / 1000) * 1000]));
}
export const PARTIDA_IDS = PARTIDAS.map((p) => p.id);
export const total = (v: Version) => Object.values(v.lines).reduce((a, b) => a + b, 0);
export const modelName = (model: string) => MODELS.find((m) => m.id === model)?.name ?? model;

export function budget(model: string): Budget {
  const b = load();
  if (!b[model]) {
    const lines = original(model);
    const v: Version = { id: `${model}.0`, t: 0, tag: "original", lines, by: "AD · sincronización" };
    const tot = total(v);
    b[model] = { model, versions: [v], current: v.id, chain: append([], { t: Date.now(), who: v.by, v: tot, why: "posted", src: "AD", q: `Presupuesto · modelo ${modelName(model)}`, ref: `AD-PRE-${model.toUpperCase()}.0` }) };
    save();
  }
  return b[model];
}

/** A new version from an edit: tagged by today ("18 dic", then "1. 18 dic"…), and the default from now on. */
export function addVersion(model: string, from: string, lines: Record<string, number>, who: string): Budget {
  const b = budget(model), now = Date.now();
  const k = b.versions.filter((v) => v.t && sameDay(v.t, now)).length;
  const tag = k ? `${k}. ${day(now)}` : day(now);
  const v: Version = { id: `${model}.${b.versions.length}`, t: now, tag, lines, by: who, from };
  const base = b.versions.find((x) => x.id === from);
  const changed = base ? PARTIDAS.filter((p) => base.lines[p.id] !== lines[p.id]).map((p) => p.name) : [];
  let chain = append(b.chain, { t: now, who, v: total(v), why: "versioned", src: "Cal35", ref: `AD-PRE-${model.toUpperCase()}.${b.versions.length}`, note: `${tag}, de ${base?.tag ?? "?"}${changed.length ? ": " + changed.join(", ") : ""}` });
  chain = append(chain, { t: now, who, why: "defaulted", src: "Cal35", note: tag });
  all![model] = { ...b, versions: [...b.versions, v], current: v.id, chain };
  save();
  return all![model];
}

/** "Delete": the version leaves the tags but stays, sealed, for whatever still reads it. The last one in sight stays. */
export function archive(model: string, id: string, who: string): Budget {
  const b = budget(model), now = Date.now();
  const live = b.versions.filter((v) => !v.archived);
  if (live.length < 2 || !live.some((v) => v.id === id)) return b;
  const versions = b.versions.map((v) => (v.id === id ? { ...v, archived: { t: now, why: "archived" as const } } : v));
  const gone = b.versions.find((v) => v.id === id)!;
  let chain = append(b.chain, { t: now, who, why: "archived", src: "Cal35", note: `${gone.tag}: archivada, no borrada${uses(b, id) ? ` · la siguen usando ${uses(b, id)} casas` : ""}` });
  let current = b.current;
  if (current === id) {
    current = [...versions].reverse().find((v) => !v.archived)!.id;
    chain = append(chain, { t: now, who, why: "defaulted", src: "Cal35", note: versions.find((v) => v.id === current)!.tag });
  }
  all![model] = { ...b, versions, current, chain };
  save();
  return all![model];
}

/** Merge: the chosen version becomes the default, and every other one in sight is archived with it named. */
export function merge(model: string, keep: string, who: string): Budget {
  const b = budget(model), now = Date.now();
  const kept = b.versions.find((v) => v.id === keep)!;
  const others = b.versions.filter((v) => !v.archived && v.id !== keep);
  const versions = b.versions.map((v) => (others.includes(v) ? { ...v, archived: { t: now, why: "merged" as const } } : v));
  let chain = append(b.chain, { t: now, who, v: total(kept), why: "merged", src: "Cal35", note: `${others.map((v) => v.tag).join(", ") || "nada"} → ${kept.tag}` });
  chain = append(chain, { t: now, who, why: "defaulted", src: "Cal35", note: kept.tag });
  all![model] = { ...b, versions, current: keep, chain };
  save();
  return all![model];
}

/** How many houses read a version: those sold while it was the newest (sold before the first edit: the original). */
export function uses(b: Budget, id: string): number {
  const order = [...b.versions].sort((x, y) => x.t - y.t);
  const i = order.findIndex((v) => v.id === id);
  if (i < 0) return 0;
  const from = order[i].t, to = order[i + 1]?.t ?? Infinity, now = Date.now();
  return lotsOf(b.model).filter((l) => l.delivered <= now && l.delivered >= from && l.delivered < to).length;
}
