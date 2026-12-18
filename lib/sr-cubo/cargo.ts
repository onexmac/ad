// Sr. Cubo's truck: the cargo, a bed of places smaller than the warehouse, filled with the cubos the player loads and
// now and then a crate it comes with (Marcos, 18 Dec: "Cargo is smaller than warehouse. And sometimes it drops blocks
// so player is forced to figure that a certain cubo size is needed then").
//
// A cubo is any box Sr. Cubo can make, and Sr. Cubo himself, one by two, the smallest (Marcos, 18 Dec: "remember with
// the 1x2 cubos by default you cannot make a unsolvable cubo solution"); loaded, it may lie turned. So the truck can
// always be filled while its free places split into boxes of two or more, and that is kept: a crate only drops where what stays free still does ("All cargo should be able to fit
// cubos (so no single cube can make it impossible to create a cubo figure to fit"), and a cubo is laid where it leaves
// that so whenever it can. The model only: the truck's view is ./truck.ts.

// six places across, always (Marcos, 18 Dec: "Cargo has to be six slots wide. Always."), four deep
export const TRUCK = { cols: 6, rows: 4 };
export type Occ = boolean[][];                           // [row][col]: taken
export type Spot = { r: number; c: number; w: number; h: number };

export const emptyOcc = (): Occ => Array.from({ length: TRUCK.rows }, () => Array<boolean>(TRUCK.cols).fill(false));
const copy = (o: Occ) => o.map((row) => row.slice());
const key = (o: Occ) => o.map((row) => row.map((t) => (t ? 1 : 0)).join("")).join("/");

/** Is every place in s free (and in the truck)? */
function free(o: Occ, s: Spot) {
  if (s.r < 0 || s.c < 0 || s.r + s.h > TRUCK.rows || s.c + s.w > TRUCK.cols) return false;
  for (let r = s.r; r < s.r + s.h; r++) for (let c = s.c; c < s.c + s.w; c++) if (o[r][c]) return false;
  return true;
}
export function take(o: Occ, s: Spot) {
  for (let r = s.r; r < s.r + s.h; r++) for (let c = s.c; c < s.c + s.w; c++) o[r][c] = true;
}

/** Can the free places be split into boxes of two places or more? (The first free place, reading the bed row by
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
      if (w * h < 2) continue;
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

/** A crate, dropped on a free place where what stays free can still be filled; none if there is no such place. */
export function crate(o: Occ, rnd: () => number): Spot | null {
  const ok: Spot[] = [];
  for (let r = 0; r < TRUCK.rows; r++) for (let c = 0; c < TRUCK.cols; c++) {
    if (o[r][c]) continue;
    const s = { r, c, w: 1, h: 1 }, n = copy(o); take(n, s);
    if (fillable(n)) ok.push(s);
  }
  return ok.length ? ok[Math.floor(rnd() * ok.length)] : null;
}

export const fill = (o: Occ) => o.flat().filter(Boolean).length / (TRUCK.rows * TRUCK.cols);
