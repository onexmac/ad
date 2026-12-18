// The babychain, as Cal35 carries it.
//
// The chain itself belongs to Adelante's system, built on the dev stack: a number that comes from there arrives
// with its entries, and Cal35 keeps them attached and never rewrites them. Whatever Cal35 creates (a number typed
// by hand, a result, an edit, a snap, a fork, a refresh on open) gets entries of the same shape, so the two read as
// one chain. Each entry is sealed: a short hash of its own fields and the previous entry's seal, so a changed or
// missing entry shows. Until the dev stack can take them, Cal35's own entries live on the device.

export type Why =
  | "posted" // the system recorded it (a movement in BC)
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
  | "labelled";

export type Entry = {
  seq: number;
  t: number; // when, ms
  who: string;
  v?: number;
  why: Why;
  src?: string; // BC, H4, B0 … or Cal35
  q?: string; // the query exactly as it ran, with real dates
  ref?: string; // the system's own id for the record
  from?: { node: string; seal: string }[]; // the entries this one was built from
  note?: string;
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
  const prev = chain.length ? chain[chain.length - 1].seal : "genesis";
  const draft = { ...e, seq: chain.length, prev };
  return [...chain, { ...draft, seal: hash(body(draft)) }];
}

/** Every seal checks out and each links to the one before it. */
export function verify(chain: Chain): boolean {
  return chain.every((e, i) => e.prev === (i ? chain[i - 1].seal : "genesis") && e.seal === hash(body(e)));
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
};
