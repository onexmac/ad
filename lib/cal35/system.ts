// A stand-in for Adelante's system (AD: the numbers come from the company, Marcos, 18 Dec), shaped like its ERP: projects, house models, lots, cost lines
// (partidas), the budget per lot and line, and the movements posted against them. Every figure here is invented
// (seeded, so it is the same on every visit) and marked DEMO in the app. When the dev stack serves the real thing,
// only this file changes: Cal35 asks it the same questions (`query`, `children`, `live`) and gets the same shape back.
import { append, type Chain } from "./chain";

export type Measure = "real" | "presupuesto";
export type Query = {
  measure: Measure;
  project?: string;
  model?: string;
  from?: number; // lots delivered from (ms)
  to?: number; // … to (ms)
  lot?: string;
  partida?: string;
  mov?: string; // a single movement
};

export type Capture = {
  id: string;
  q: Query;
  label: string;
  v: number; // the value it was captured with, or last refreshed to
  version: number; // how many movements stood behind it
  frozen: boolean;
  drift?: { v: number; version: number; at: number }; // a frozen capture that the system has moved past
  carried?: boolean; // a copy brought into a snap from outside it
  chain: Chain;
};

export const PROJECTS = [
  { id: "castilla", name: "Valle Castilla" },
  { id: "barani", name: "Valle Barani" },
  { id: "ilios", name: "Valle Ilios" },
];
// Burgos is Adelante's; the other two names are invented for the demo.
export const MODELS = [
  { id: "burgos", name: "Burgos", budget: 38_400_000 },
  { id: "soria", name: "Soria", budget: 31_900_000 },
  { id: "leon", name: "León", budget: 46_200_000 },
];
export const PARTIDAS = [
  { id: "cim", name: "Cimentación", share: 0.14 },
  { id: "est", name: "Estructura", share: 0.17 },
  { id: "lad", name: "Paredes de ladrillo", share: 0.16 },
  { id: "tec", name: "Techo", share: 0.11 },
  { id: "ele", name: "Instalación eléctrica", share: 0.08 },
  { id: "mec", name: "Instalación mecánica", share: 0.09 },
  { id: "aca", name: "Acabados", share: 0.15 },
  { id: "mob", name: "Mano de obra", share: 0.1 },
];

type Lot = { id: string; n: number; project: string; model: string; delivered: number };
type Mov = { id: string; lot: string; partida: string; t: number; v: number; late?: boolean };
type Db = { lots: Lot[]; budget: Map<string, number>; movs: Mov[]; anchor: number };

const DAY = 86_400_000;
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const STORE = "cal35.system";
let db: Db | null = null;

function build(anchor: number, late: Mov[]): Db {
  const r = rng(35);
  const lots: Lot[] = [];
  const budget = new Map<string, number>();
  const movs: Mov[] = [];
  let mid = 41_200;
  PROJECTS.forEach((p, pi) => {
    const count = [14, 9, 8][pi];
    for (let i = 0; i < count; i++) {
      const model = p.id === "castilla" ? (i % 3 === 2 ? "soria" : "burgos") : MODELS[(i + pi) % 3].id;
      const n = 10 + i * 3 + pi;
      // delivered across the last 200 days, a couple still in the works ahead of the anchor
      const delivered = anchor - Math.floor(r() * 200) * DAY + (i % 7 === 6 ? 25 * DAY : 0);
      const lot: Lot = { id: `${p.id}-${n}`, n, project: p.id, model, delivered };
      lots.push(lot);
      const m = MODELS.find((x) => x.id === model)!;
      for (const pa of PARTIDAS) {
        const b = Math.round((m.budget * pa.share) / 1000) * 1000;
        budget.set(`${lot.id}/${pa.id}`, b);
        // the real cost lands within a few percent of budget, in two to four movements before delivery
        const real = b * (0.93 + r() * 0.15);
        const k = 2 + Math.floor(r() * 3);
        let left = real;
        for (let j = 0; j < k; j++) {
          const v = j === k - 1 ? left : Math.round((real / k) * (0.7 + r() * 0.6));
          left -= v;
          movs.push({ id: `AD-MOV-${mid++}`, lot: lot.id, partida: pa.id, t: delivered - (k - j) * 9 * DAY - Math.floor(r() * 6) * DAY, v: Math.round(v) });
        }
      }
    }
  });
  return { lots, budget, movs: [...movs, ...late], anchor };
}

function load(): Db {
  if (db) return db;
  let anchor = Date.now();
  let late: Mov[] = [];
  try {
    const s = JSON.parse(localStorage.getItem(STORE) || "null");
    if (s && s.anchor) { anchor = s.anchor; late = s.late || []; }
  } catch {}
  db = build(anchor, late);
  save();
  return db;
}
function save() {
  try { localStorage.setItem(STORE, JSON.stringify({ anchor: db!.anchor, late: db!.movs.filter((m) => m.late) })); } catch {}
}

const lotsIn = (q: Query) =>
  load().lots.filter(
    (l) =>
      (!q.project || l.project === q.project) &&
      (!q.model || l.model === q.model) &&
      (!q.lot || l.id === q.lot) &&
      (q.from === undefined || l.delivered >= q.from) &&
      (q.to === undefined || l.delivered <= q.to),
  );

/** The houses of one model, with when each was sold and delivered: what reads a presupuesto version. */
export const lotsOf = (model: string) => load().lots.filter((l) => l.model === model);

/** The house model a number belongs to: its own, its lot's, or the first of its lots'. */
export function modelOf(q: Query): string {
  if (q.model) return q.model;
  const d = load();
  if (q.mov) { const m = d.movs.find((x) => x.id === q.mov); const l = m && d.lots.find((x) => x.id === m.lot); if (l) return l.model; }
  return lotsIn(q)[0]?.model ?? MODELS[0].id;
}

/** The value the system gives for a query now, and how many records stand behind it. */
export function live(q: Query): { v: number; version: number } {
  const d = load();
  if (q.mov) { const m = d.movs.find((x) => x.id === q.mov); return { v: m ? m.v : NaN, version: m ? 1 : 0 }; }
  const lots = new Set(lotsIn(q).map((l) => l.id));
  if (q.measure === "presupuesto") {
    let v = 0, n = 0;
    for (const l of lots) for (const pa of PARTIDAS) if (!q.partida || q.partida === pa.id) { v += d.budget.get(`${l}/${pa.id}`) || 0; n++; }
    return { v, version: n };
  }
  let v = 0, n = 0;
  for (const m of d.movs) if (lots.has(m.lot) && (!q.partida || m.partida === q.partida)) { v += m.v; n++; }
  return { v, version: n };
}

const dayFmt = (t: number) => new Date(t).toLocaleDateString("es-CR", { day: "numeric", month: "short", year: "numeric" });
const MEASURE = { real: "Costo real", presupuesto: "Presupuesto" };

/** The query as it ran, in words, with its real dates. */
export function describe(q: Query): string {
  const d = load();
  if (q.mov) { const m = d.movs.find((x) => x.id === q.mov); return m ? `${q.mov} · ${dayFmt(m.t)}` : q.mov; }
  return [
    MEASURE[q.measure],
    q.model ? `modelo ${MODELS.find((m) => m.id === q.model)?.name}` : "todos los modelos",
    q.project ? PROJECTS.find((p) => p.id === q.project)?.name : "todos los proyectos",
    q.lot ? `lote ${q.lot.split("-")[1]}` : null,
    q.partida ? PARTIDAS.find((p) => p.id === q.partida)?.name : null,
    q.from !== undefined && q.to !== undefined ? `entregadas ${dayFmt(q.from)} – ${dayFmt(q.to)}` : null,
  ].filter(Boolean).join(" · ");
}

export function shortLabel(q: Query): string {
  const d = load();
  if (q.mov) return q.mov;
  if (q.partida) return PARTIDAS.find((p) => p.id === q.partida)!.name;
  if (q.lot) return `Lote ${q.lot.split("-")[1]}`;
  void d;
  return `${MEASURE[q.measure]} · ${q.model ? MODELS.find((m) => m.id === q.model)?.name : "Todos"}${q.project ? " · " + PROJECTS.find((p) => p.id === q.project)?.name.replace("Valle ", "") : ""}`;
}

/** What a number is made of, one level down: lots, then cost lines, then movements. Empty at a movement. */
export function children(q: Query): Query[] {
  if (q.mov) return [];
  if (q.partida && q.lot) {
    if (q.measure === "presupuesto") return [];
    return load().movs.filter((m) => m.lot === q.lot && m.partida === q.partida).map((m) => ({ ...q, mov: m.id }));
  }
  if (q.lot) return PARTIDAS.map((p) => ({ ...q, partida: p.id }));
  return lotsIn(q).map((l) => ({ ...q, lot: l.id }));
}

/** A new capture, with the system's own entry for the record and the capture on top of it. */
export function capture(q: Query, who: string, id: string): Capture {
  const { v, version } = live(q);
  let chain: Chain = append([], { t: Date.now(), who: "AD · sincronización", v, why: "posted", src: "AD", q: describe(q), ref: recordId(q, version) });
  chain = append(chain, { t: Date.now(), who, v, why: "captured", src: "AD", q: describe(q), ref: recordId(q, version) });
  return { id, q, label: shortLabel(q), v, version, frozen: false, chain };
}

export const recordId = (q: Query, version: number) => q.mov || `AD-Q-${Math.abs(hashQ(q)).toString(36).toUpperCase()}.${version}`;
const hashQ = (q: Query) => JSON.stringify(q).split("").reduce((h, c) => (Math.imul(31, h) + c.charCodeAt(0)) | 0, 7);

/** Bench tool (eva01): post a late movement in the system (an adjustment on a lot delivered in the window). */
export function postLate(q?: Query): Mov | null {
  const d = load();
  const pool = q ? lotsIn({ ...q, measure: "real" }) : d.lots;
  if (!pool.length) return null;
  const lot = pool[Math.floor(Math.random() * pool.length)];
  const pa = PARTIDAS[Math.floor(Math.random() * PARTIDAS.length)];
  const m: Mov = { id: `AD-MOV-${50_000 + d.movs.filter((x) => x.late).length}`, lot: lot.id, partida: pa.id, t: Date.now(), v: Math.round(150_000 + Math.random() * 900_000), late: true };
  d.movs.push(m);
  save();
  return m;
}

export const lateCount = () => load().movs.filter((m) => m.late).length;

// ----- smart search: a sentence → a query, shown back as chips before anything is captured -----

export type Parsed = { project?: string; model?: string; months: number; kind: "conciliacion" | Measure; lot?: string };

export function parse(text: string): Parsed {
  const s = text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const p: Parsed = { months: 3, kind: "conciliacion" };
  for (const x of PROJECTS) if (s.includes(x.id)) p.project = x.id;
  for (const x of MODELS) if (s.includes(x.id)) p.model = x.id;
  const m = s.match(/(\d+|un|uno|dos|tres|cuatro|seis|doce|one|two|three|four|six|twelve)\s*(mes|meses|month|months)/);
  const words: Record<string, number> = { un: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, seis: 6, doce: 12, one: 1, two: 2, three: 3, four: 4, six: 6, twelve: 12 };
  if (m) p.months = Number(m[1]) || words[m[1]] || 3;
  else if (/ultimo mes|last month|past month/.test(s)) p.months = 1;
  else if (/ano|year/.test(s)) p.months = 12;
  if (/concilia|reconcil/.test(s)) p.kind = "conciliacion";
  else if (/presupuest|budget/.test(s)) p.kind = "presupuesto";
  else if (/real|actual|cost|gasto/.test(s)) p.kind = "real";
  const lot = s.match(/lote\s*(\d+)|lot\s*(\d+)/);
  if (lot && p.project) p.lot = `${p.project}-${lot[1] || lot[2]}`;
  return p;
}

/** The window a parsed search covers, fixed to real dates now, so a frozen number never slides with the calendar. */
export function period(months: number, now = Date.now()) {
  const from = new Date(now);
  from.setMonth(from.getMonth() - months);
  from.setHours(0, 0, 0, 0);
  return { from: from.getTime(), to: now };
}

export function queriesFor(p: Parsed): Query[] {
  const { from, to } = period(p.months);
  const base = { project: p.project, model: p.model, from, to, lot: p.lot };
  return p.kind === "conciliacion"
    ? [{ ...base, measure: "presupuesto" }, { ...base, measure: "real" }]
    : [{ ...base, measure: p.kind }];
}

export const projectName = (id?: string) => (id ? PROJECTS.find((p) => p.id === id)!.name : "Todos los proyectos");
export const modelName = (id?: string) => (id ? MODELS.find((m) => m.id === id)!.name : "Todos los modelos");
export const dayLabel = dayFmt;
