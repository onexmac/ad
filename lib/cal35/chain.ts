// The babychain, as Cal35 carries it.
//
// The chain itself belongs to Adelante's system, built on the dev stack: a number that comes from there arrives
// with its entries, and Cal35 keeps them attached and never rewrites them. Whatever Cal35 creates (a number typed
// by hand, a result, an edit, a snap, a fork, a refresh on open) gets entries of the same shape, so the two read as
// one chain. Each entry is sealed: a short hash of its own fields and the previous entry's seal, so a changed or
// missing entry shows. Until the dev stack can take them, Cal35's own entries live on the device.

export type Why =
  | "posted" // the system recorded it (a movement in AD, the company's system)
  | "captured" // brought onto the canvas from the system
  | "typed" // entered by hand
  | "edited" // changed by hand
  | "calculated" // a result, from its inputs
  | "recalculated" // a result whose inputs changed
  | "frozen"
  | "unfrozen"
  | "refreshed" // checked against the system when opened, and it had moved
  | "carried" // a number from outside a snap, brought in as a frozen copy
  | "snapped"
  | "forked"
  | "labelled"
  | "checkpoint" // older entries folded into one, on the device (the full chain lives in the system)
  | "versioned" // a container (a presupuesto) changed by hand: a new version, the old one kept
  | "archived" // a version taken out of sight: kept, and still read by whatever used it
  | "merged" // versions brought into one: the chosen one stays, the rest archived
  | "defaulted"; // the version new work reads from

export type Entry = {
  seq: number;
  t: number; // when, ms
  who: string;
  v?: number;
  why: Why;
  src?: string; // AD, H4, B0 … or Cal35
  q?: string; // the query exactly as it ran, with real dates
  ref?: string; // the system's own id for the record
  from?: { node: string; seal: string }[]; // the entries this one was built from
  note?: string;
  n?: number; // a checkpoint: how many entries it folds
  root?: string; // a checkpoint: one seal over all the seals it folds
  prev: string;
  seal: string;
};

export type Chain = Entry[];

/** A short seal (cyrb53, 13 hex): enough to show a change, cheap enough to run on every entry. */
export function hash(s: string): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(13, "0");
}

const body = (e: Omit<Entry, "seal">) => JSON.stringify([e.seq, e.t, e.who, e.v, e.why, e.src, e.q, e.ref, e.from, e.note, e.prev]);

export function append(chain: Chain, e: Omit<Entry, "seq" | "prev" | "seal">): Chain {
  const last = chain[chain.length - 1];
  const draft = { ...e, seq: last ? last.seq + 1 : 0, prev: last ? last.seal : "genesis" };
  return compact([...chain, { ...draft, seal: hash(body(draft)) }]);
}

// A number edited forever must not grow forever. Past KEEP + FOLD entries, the oldest fold into one checkpoint
// that stands in for the last of them: it carries that entry's seal (so the next entry still links to it), its
// value and time, how many it folds and one root seal over all of theirs. The device keeps the recent history
// whole; the full chain is the system's to keep.
const KEEP = 24, FOLD = 16;
export function compact(chain: Chain): Chain {
  if (chain.length <= KEEP + FOLD) return chain;
  const cut = chain.length - KEEP;
  const old = chain.slice(0, cut);
  const lastOld = old[old.length - 1];
  const prior = old[0].why === "checkpoint" ? old[0] : undefined;
  const cp: Entry = {
    seq: lastOld.seq, t: lastOld.t, who: lastOld.who, v: lastOld.v, why: "checkpoint", src: "Cal35",
    n: old.reduce((a, e) => a + (e.why === "checkpoint" ? e.n ?? 1 : 1), 0),
    root: hash(old.map((e) => e.root ?? e.seal).join("")),
    prev: prior ? prior.prev : old[0].prev, seal: lastOld.seal,
  };
  return [cp, ...chain.slice(cut)];
}

/** Every seal checks out and each links to the one before it. A checkpoint is taken as the anchor it stands for. */
export function verify(chain: Chain): boolean {
  return chain.every((e, i) => (e.why === "checkpoint" ? i === 0 : e.prev === (i ? chain[i - 1].seal : "genesis") && e.seal === hash(body(e))));
}

export const head = (chain: Chain | undefined) => (chain && chain.length ? chain[chain.length - 1] : undefined);

export const WHY_ES: Record<Why, string> = {
  posted: "Registrado en el sistema",
  captured: "Capturado",
  typed: "Escrito a mano",
  edited: "Editado",
  calculated: "Calculado",
  recalculated: "Recalculado",
  frozen: "Congelado",
  unfrozen: "Descongelado",
  refreshed: "Actualizado al abrir",
  carried: "Traído al snap",
  snapped: "Snap",
  forked: "Fork",
  labelled: "Etiqueta",
  checkpoint: "Historia anterior, resumida",
  versioned: "Nueva versión",
  archived: "Archivada",
  merged: "Unidas",
  defaulted: "Predeterminada",
};

// ----- on the device: packed -----
// A chain is stored without what can be worked out again: no keys, no seq, no prev, no seals but the head's.
// Each entry is a tuple [Δt, who, v, why, src, q, ref, from, note] (who and src 0 when the same as the entry
// before, trailing blanks cut). Loading recomputes every seal down the chain and checks the last against the
// stored head: one changed entry anywhere and the head won't match, so the chain reads as broken, as it should.
// A checkpoint is stored whole, being the anchor nothing before it can rebuild.
const WHYS = Object.keys(WHY_ES) as Why[];
type Packed = (string | number | null | (string | number | null)[] | { cp: (string | number | null)[] })[];

export function pack(chain: Chain): Packed {
  if (!chain.length) return [];
  const out: Packed = [chain[chain.length - 1].seal];
  chain.forEach((e, i) => {
    const p = chain[i - 1];
    if (e.why === "checkpoint") { out.push({ cp: [e.seq, e.t, e.who, e.v ?? null, e.n ?? 1, e.root ?? "", e.prev, e.seal] }); return; }
    const row: (string | number | null | object)[] = [p ? e.t - p.t : e.t, p && p.who === e.who ? 0 : e.who, e.v ?? null, WHYS.indexOf(e.why), p && p.src === e.src ? 0 : e.src ?? null, e.q ?? null, e.ref ?? null, e.from ? e.from.map((f) => `${f.node}:${f.seal}`) : null, e.note ?? null];
    while (row.length && row[row.length - 1] === null) row.pop();
    out.push(row as (string | number | null)[]);
  });
  return out;
}

export function unpack(p: Packed | Chain | undefined): Chain {
  if (!p || !p.length) return [];
  if (typeof p[0] !== "string") return p as Chain; // the old format: entries as they were
  const headSeal = p[0] as string;
  const chain: Chain = [];
  for (let i = 1; i < p.length; i++) {
    const r = p[i];
    const prev = chain[chain.length - 1];
    if (r && typeof r === "object" && !Array.isArray(r)) {
      const [seq, t, who, v, n, root, pv, seal] = (r as { cp: unknown[] }).cp as [number, number, string, number | null, number, string, string, string];
      chain.push({ seq, t, who, v: v ?? undefined, why: "checkpoint", src: "Cal35", n, root, prev: pv, seal });
      continue;
    }
    const [dt, who, v, why, src, q, ref, from, note] = r as [number, string | 0, number | null, number, string | 0 | null, string?, string?, string[]?, string?];
    const e: Omit<Entry, "seal"> = {
      seq: prev ? prev.seq + 1 : 0,
      t: prev ? prev.t + dt : dt,
      who: who === 0 ? prev!.who : who,
      v: v ?? undefined,
      why: WHYS[why],
      src: src === 0 ? prev!.src : src ?? undefined,
      q: q ?? undefined,
      ref: ref ?? undefined,
      from: from ? from.map((f) => { const k = f.lastIndexOf(":"); return { node: f.slice(0, k), seal: f.slice(k + 1) }; }) : undefined,
      note: note ?? undefined,
      prev: prev ? prev.seal : "genesis",
    };
    chain.push({ ...e, seal: hash(body(e)) });
  }
  // the stored head: if the rebuilt chain doesn't end on it, something in it changed; keep the stored seal so it shows
  const last = chain[chain.length - 1];
  if (last && last.seal !== headSeal) chain[chain.length - 1] = { ...last, seal: headSeal };
  return chain;
}
