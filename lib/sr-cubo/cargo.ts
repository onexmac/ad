// Sr. Cubo's truck: the cargo, a bed of places smaller than the warehouse, filled with the cubos the player loads and
// now and then a crate it comes with (Marcos, 18 Dec: "Cargo is smaller than warehouse. And sometimes it drops blocks
// so player is forced to figure that a certain cubo size is needed then").
//
// A cubo is a box Sr. Cubo makes, two places by two at the least (Marcos, 18 Dec: "Player cannot cargo single cubos.
// 2x2 is the smaller possible match"); loaded, it may lie turned. So the truck can be filled while its free places
// split into boxes two by two or bigger, and that is kept: crates drop two at a time, side by side, and only where
// what stays free still splits so ("Packages should drop minimum in two into the cargo or the odd [hole] likely won't
// be matched"; "All cargo should be able to fit cubos"), and a cubo is laid where it leaves that so whenever it can.
// The model only: the truck's view is ./truck.ts.

// six places across, always (Marcos, 18 Dec: "Cargo has to be six slots wide. Always."), four deep
export const TRUCK = { cols: 6, rows: 4 };
export type Occ = boolean[][];                           // [row][col]: taken
export type Spot = { r: number; c: number; w: number; h: number };

export const emptyOcc = (): Occ => Array.from({ length: TRUCK.rows }, () => Array<boolean>(TRUCK.cols).fill(false));
export const copy = (o: Occ) => o.map((row) => row.slice());
const key = (o: Occ) => o.map((row) => row.map((t) => (t ? 1 : 0)).join("")).join("/");

/** Is every place in s free (and in the truck)? */
export function free(o: Occ, s: Spot) {
  if (s.r < 0 || s.c < 0 || s.r + s.h > TRUCK.rows || s.c + s.w > TRUCK.cols) return false;
  for (let r = s.r; r < s.r + s.h; r++) for (let c = s.c; c < s.c + s.w; c++) if (o[r][c]) return false;
  return true;
}
export function take(o: Occ, s: Spot, v = true) {
  for (let r = s.r; r < s.r + s.h; r++) for (let c = s.c; c < s.c + s.w; c++) o[r][c] = v;
}

/** Can the free places be split into boxes two places by two or bigger? (The first free place, reading the bed row by
 *  row, is the top left of the box that covers it; try each box from there.) */
const memo = new Map<string, boolean>();
export function fillable(o: Occ): boolean {
  const k = key(o);
  const known = memo.get(k);
  if (known !== undefined) return known;
  let r0 = -1, c0 = -1;
  find: for (let r = 0; r < TRUCK.rows; r++) for (let c = 0; c < TRUCK.cols; c++) if (!o[r][c]) { r0 = r; c0 = c; break find; }
  let ok = r0 < 0;
  for (let h = 1; !ok && r0 + h <= TRUCK.rows; h++) {
    for (let w = 1; !ok && c0 + w <= TRUCK.cols; w++) {
      const s = { r: r0, c: c0, w, h };
      if (!free(o, s)) break;
      if (w < 2 || h < 2) continue;
      const n = copy(o); take(n, s);
      ok = fillable(n);
    }
  }
  memo.set(k, ok);
  return ok;
}

/** Every place a w × h cubo can go, as it is and turned. */
export function spots(o: Occ, w: number, h: number): Spot[] {
  const out: Spot[] = [];
  for (const [a, b] of w === h ? [[w, h]] : [[w, h], [h, w]]) {
    for (let r = 0; r + b <= TRUCK.rows; r++) for (let c = 0; c + a <= TRUCK.cols; c++) {
      const s = { r, c, w: a, h: b };
      if (free(o, s)) out.push(s);
    }
  }
  return out;
}
export const fits = (o: Occ, w: number, h: number) => spots(o, w, h).length > 0;

/** Where to lay a cubo: a place that leaves the rest fillable if there is one, then the lowest, then the furthest
 *  left (the truck fills from its floor and its back). */
export function best(o: Occ, w: number, h: number): Spot | null {
  let pick: Spot | null = null, score = -Infinity;
  for (const s of spots(o, w, h)) {
    const n = copy(o); take(n, s);
    const v = (fillable(n) ? 1000 : 0) + (s.r + s.h) * 10 - s.c;
    if (v > score) { score = v; pick = s; }
  }
  return pick;
}

/** Two crates, dropped side by side (across or down) on free places where what stays free can still be filled; none
 *  if there is no such place. */
export function crates(o: Occ, rnd: () => number): Spot[] {
  const ok: Spot[][] = [];
  for (const s of spots(o, 2, 1)) {
    const n = copy(o); take(n, s);
    if (fillable(n)) ok.push(s.w === 2
      ? [{ r: s.r, c: s.c, w: 1, h: 1 }, { r: s.r, c: s.c + 1, w: 1, h: 1 }]
      : [{ r: s.r, c: s.c, w: 1, h: 1 }, { r: s.r + 1, c: s.c, w: 1, h: 1 }]);
  }
  return ok.length ? ok[Math.floor(rnd() * ok.length)] : [];
}

export const fill = (o: Occ) => o.flat().filter(Boolean).length / (TRUCK.rows * TRUCK.cols);

// ---- the levels' trucks (Marcos, 19 Dec): a stencil truck shows boxes of a colour and a size drawn in its bed ("hue
// overlays in the cargo itself (there it actually has to match in size)"); a cubo of that colour and that size, as it
// is or turned, goes into one, and nowhere else does a cubo go over one. The truck ships once every stencil is filled.
export type Stencil = Spot & { kind: string; done: boolean };
/** The places as they stand with the open stencils kept: where a cubo that isn't for one may go. */
export function kept(o: Occ, st: Stencil[]): Occ {
  const n = copy(o);
  for (const s of st) if (!s.done) take(n, s);
  return n;
}
/** n stencils, each two or three places a side (three by three now and then), apart, in the colours given, with the
 *  rest of the bed still fillable around them; fewer if the bed can't hold n. */
export function stencils(n: number, kinds: string[], rnd: () => number): Stencil[] {
  for (let tries = 0; tries < 300; tries++) {
    const out: Stencil[] = [], o = emptyOcc();
    for (let k = 0; k < n; k++) {
      const big = rnd() < 0.15, w = big ? 3 : 2 + (rnd() < 0.4 ? 1 : 0), h = big ? 3 : w === 3 ? 2 : 2 + (rnd() < 0.3 ? 1 : 0);
      const at = spots(o, w, h).filter((s) => s.w === w);
      if (!at.length) break;
      const s = at[Math.floor(rnd() * at.length)];
      take(o, s); out.push({ ...s, kind: kinds[k % kinds.length], done: false });
    }
    if (out.length === n && fillable(o)) return out;
    if (tries > 200 && n > 1) n--;
  }
  return [];
}
