// A container from AD (Marcos, 18 Dec): a double tap on a number from AD opens what it comes from, its presupuesto,
// on the canvas like a snap. Its lines are Cal35 lines: they take formulas, other numbers from AD, results from the
// tape, and locks. An edit makes a new version, tagged by the day ("18 dic"; a second that day "1. 18 dic"); the
// first is "original", the system's own. Nothing is ever deleted: a delete archives a version, a merge keeps the one
// picked as the default and archives the rest, and a house sold on an older version keeps reading it.
// A lock on a version keeps the values inside it at their dated value; their sources go on changing in AD.
import { MODELS, PARTIDAS, lotsOf } from "./system";

export const modelName = (model: string) => MODELS.find((m) => m.id === model)?.name ?? model;

/** The system's own presupuesto for one house of a model: its budget over the partidas. */
export function originalLines(model: string): { id: string; name: string; v: number }[] {
  const m = MODELS.find((x) => x.id === model) ?? MODELS[0];
  return PARTIDAS.map((p) => ({ id: p.id, name: p.name, v: Math.round((m.budget * p.share) / 1000) * 1000 }));
}

const day = (t: number) => new Date(t).toLocaleDateString("es-CR", { day: "numeric", month: "short" }).replace(".", "").toLowerCase();

/** The tag a version made at `t` gets: the day, numbered from the second one that day. */
export function tagFor(made: number[], t = Date.now()): string {
  const k = made.filter((x) => x && new Date(x).toDateString() === new Date(t).toDateString()).length;
  return k ? `${k}. ${day(t)}` : day(t);
}

/** How many houses read a version: those sold while it was the newest (before the first edit: the original). */
export function houses(model: string, made: number[], t: number): number {
  const order = [...made].sort((a, b) => a - b);
  const i = order.indexOf(t);
  if (i < 0) return 0;
  const to = order[i + 1] ?? Infinity, now = Date.now();
  return lotsOf(model).filter((l) => l.delivered <= now && l.delivered >= t && l.delivered < to).length;
}
